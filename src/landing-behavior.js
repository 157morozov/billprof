import config from './config.js';
import { calculateQuote, isAvailableRegime } from './pricing.js';

export function initializeLanding(root) {
  const controller = new AbortController();
  const { signal } = controller;
  const quoteForm = root.querySelector('#quote-form');
  const total = root.querySelector('#quote-total');
  const quoteNote = root.querySelector('#quote-note');
  const leadForm = root.querySelector('#lead-form');
  const leadStatus = root.querySelector('#lead-status');
  const leadSuccess = root.querySelector('#lead-success');
  const submitButton = leadForm.querySelector('button[type=submit]');
  if (typeof BILLPROF_STATIC !== 'undefined' && BILLPROF_STATIC) {
    for (const field of leadForm.querySelectorAll('input, textarea, button[type=submit]')) {
      field.disabled = true;
    }
    leadStatus.textContent = 'В демонстрационной версии приём заявок отключён.';
    leadStatus.hidden = false;
  }
  const { entity, turnover, regime, operations, employees } = quoteForm.elements;
  const volumeFields = root.querySelector('#quote-volume-fields');
  const sendQuote = root.querySelector('#send-quote');
  const formatter = new Intl.NumberFormat('ru-RU');

  let activeDialog;
  let returnFocus;
  let lastQuote;
  let leadQuote;
  let request;

  function openDialog(id) {
    if (!activeDialog) returnFocus = document.activeElement;
    activeDialog?.close();
    const target = root.querySelector('#' + id);
    activeDialog = target;
    target.showModal();
    const title = target.querySelector('h2');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    target.scrollTop = 0;
  }

  for (const dialog of root.querySelectorAll('dialog')) {
    dialog.addEventListener('close', () => {
      if (activeDialog !== dialog || dialog.open) return;
      activeDialog = null;
      returnFocus?.focus({ preventScroll: true });
    });
    let beganOnBackdrop = false;
    dialog.addEventListener('pointerdown', (event) => { beganOnBackdrop = event.target === dialog; });
    dialog.addEventListener('click', (event) => {
      if (beganOnBackdrop && event.target === dialog) dialog.close();
    });
  }

  function calculate() {
    const active = turnover.value === 'active';
    volumeFields.hidden = !active;
    operations.disabled = !active;
    employees.disabled = !active;

    if (!isAvailableRegime(entity.value, turnover.value, regime.value)) regime.value = 'usn';
    for (const option of regime.options) {
      const available = isAvailableRegime(entity.value, turnover.value, option.value);
      option.hidden = !available;
      option.disabled = !available;
    }

    const quote = calculateQuote({
      entity: entity.value,
      turnover: turnover.value,
      regime: regime.value,
      operations: operations.value,
      employees: employees.valueAsNumber,
    });
    sendQuote.disabled = !quote;
    if (!quote) {
      total.value = '—';
      quoteNote.textContent = 'Укажите целое число сотрудников от 0.';
      lastQuote = null;
      return;
    }

    if (quote.estimate === null) {
      total.value = 'Договорная';
      quoteNote.textContent = 'Стоимость согласуем индивидуально.';
    } else {
      const low = formatter.format(quote.estimate);
      const amount = quote.estimate === quote.estimateMax ? low : low + '–' + formatter.format(quote.estimateMax);
      const period = quote.period === 'month' ? 'мес.' : 'квартал';
      total.value = amount + ' ₽ / ' + period;
      quoteNote.textContent = quote.operationRate
        ? formatter.format(quote.operationRate) + ' ₽ за операцию в выбранном диапазоне.'
        : '';
    }
    lastQuote = { ...quote, description: total.value };
  }

  function attachQuote(quote) {
    leadQuote = quote;
    root.querySelector('#quote-context').hidden = !quote;
    root.querySelector('#quote-context-text').textContent = quote?.description ?? '';
  }

  function showLead({ newRequest = false } = {}) {
    if (newRequest && !leadSuccess.hidden) {
      leadSuccess.hidden = true;
      leadForm.hidden = false;
      attachQuote(null);
    }
    openDialog('lead');
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-open], [data-close], [data-max]');
    if (!button) return;
    if (button.hasAttribute('data-close')) button.closest('dialog').close();
    if (button.hasAttribute('data-max')) openDialog('max');
    if (button.dataset.open === 'lead') showLead({ newRequest: true });
  }, { signal });

  quoteForm.addEventListener('input', calculate);
  quoteForm.addEventListener('submit', (event) => event.preventDefault());
  sendQuote.addEventListener('click', () => {
    if (!leadSuccess.hidden) {
      leadSuccess.hidden = true;
      leadForm.hidden = false;
    }
    attachQuote(lastQuote);
    showLead();
  });
  root.querySelector('#edit-quote').addEventListener('click', () => {
    const calculator = root.querySelector('#calculator');
    const heading = calculator.querySelector('h2');
    heading.tabIndex = -1;
    returnFocus = heading;
    attachQuote(null);
    activeDialog.close();
    calculator.scrollIntoView({ block: 'start' });
  });
  root.querySelector('#remove-quote').addEventListener('click', () => {
    attachQuote(null);
    leadForm.elements.name.focus();
  });

  function isContact(value) {
    const digits = value.replace(/\D/g, '');
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      || (/^[+\d().\s-]+$/.test(value) && digits.length >= 10 && digits.length <= 15);
  }

  leadForm.elements.contact.addEventListener('input', (event) => event.target.setCustomValidity(''));
  leadForm.elements.name.addEventListener('input', (event) => event.target.setCustomValidity(''));
  leadForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;
    const payload = Object.fromEntries(new FormData(leadForm));
    for (const field of ['name', 'contact', 'message']) payload[field] = payload[field].trim();
    if (payload.name.length < 2) {
      leadForm.elements.name.setCustomValidity('Укажите имя (минимум 2 символа).');
      leadForm.elements.name.reportValidity();
      return;
    }
    if (!isContact(payload.contact)) {
      leadForm.elements.contact.setCustomValidity('Укажите телефон или адрес электронной почты.');
      leadForm.elements.contact.reportValidity();
      return;
    }

    payload.quote = leadQuote || null;
    payload.consentVersion = config.consentVersion;
    const signature = JSON.stringify(payload);
    if (request?.signature !== signature) request = { signature, id: crypto.randomUUID() };
    payload.id = request.id;
    leadStatus.hidden = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Отправляем…';

    try {
      const response = await fetch(config.leadEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
      });
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      if (result.ok !== true) throw new Error('invalid response');
      leadForm.reset();
      attachQuote(null);
      request = undefined;
      leadForm.hidden = true;
      leadSuccess.hidden = false;
      if (activeDialog?.id === 'lead') leadSuccess.querySelector('button').focus();
    } catch (error) {
      if (signal.aborted) return;
      leadStatus.textContent = error.message === '503'
        ? 'Приём заявок пока недоступен. Попробуйте позже.'
        : 'Не удалось отправить заявку. Попробуйте ещё раз.';
      leadStatus.hidden = false;
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Отправить заявку';
    }
  });

  const liability = root.querySelector('#faq-liability');
  function revealLiability() {
    if (location.hash === '#' + liability.id) liability.open = true;
  }
  window.addEventListener('hashchange', revealLiability, { signal });
  revealLiability();

  root.querySelector('#year').textContent = new Date().getFullYear();
  calculate();

  return () => controller.abort();
}
