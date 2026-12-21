import { useEffect, useRef, useState } from 'react';
import config from './config.js';

export function useNavigation() {
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState('');
  const [compact, setCompact] = useState(false);
  const header = useRef(null);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    const controller = new AbortController();
    const options = { signal: controller.signal };
    function track() {
      const current = sections.findLast(s => s.getBoundingClientRect().top <= 125);
      const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      setActive(bottom ? 'contact' : current?.id ?? '');
      setCompact(scrollY > 60);
    }
    function dismiss(event) {
      if (header.current && !header.current.contains(event.target)) setMenu(false);
    }
    document.addEventListener('pointerdown', dismiss, options);
    document.addEventListener('focusin', dismiss, options);
    window.addEventListener('scroll', track, { ...options, passive: true });
    window.addEventListener('resize', track, options);
    track();
    return () => controller.abort();
  }, []);
  return { header, menu, setMenu, active, compact };
}

export function useLead(calculation) {
  const dialog = useRef(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [channel, setChannel] = useState('phone');
  const pending = useRef(null);
  const last = useRef(null);
  const { quote, attached, setAttached } = calculation;
  useEffect(() => () => pending.current?.abort(), []);

  function openLead(include = false) {
    if (include) setAttached(true);
    if (status === 'success') setStatus('idle');
    setError('');
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
    dialog.current.querySelector('h2').focus({ preventScroll: true });
  }

  function editQuote() {
    dialog.current.close();
    const section = document.getElementById('calculator');
    section.querySelector('h2').focus({ preventScroll: true });
    section.scrollIntoView();
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    for (const key of ['name','contact','message']) payload[key] = payload[key].trim();
    const digits = payload.contact.replace(/\D/g, '');
    if (payload.name.length < 2) {
      form.elements.name.focus();
      setError('Укажите имя из двух или более букв.');
      return;
    }
    const valid = channel === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.contact)
      : /^[+\d().\s-]+$/.test(payload.contact) && digits.length >= 10 && digits.length <= 15;
    if (!valid) {
      form.querySelector('[name=contact]:enabled').focus();
      setError(channel === 'email' ? 'Проверьте адрес электронной почты.' : 'Укажите телефон с кодом города или оператора.');
      return;
    }
    payload.quote = attached && quote ? {
      entity: quote.entity, regime: quote.regime, turnover: quote.turnover,
      employees: quote.employees, operations: quote.operations,
    } : null;
    payload.consentVersion = config.consentVersion;
    const signature = JSON.stringify(payload);
    if (last.current?.signature !== signature) last.current = { signature, id: crypto.randomUUID() };
    payload.id = last.current.id;
    const request = new AbortController();
    pending.current = request;
    setError('');
    setStatus('sending');
    try {
      const response = await fetch(config.leadEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: AbortSignal.any([request.signal, AbortSignal.timeout(12000)]),
      });
      if (!response.ok || !(await response.json()).ok) throw new Error('Rejected');
      form.reset();
      last.current = null;
      setStatus('success');
      setChannel('phone');
      setAttached(false);
    } catch {
      if (!request.signal.aborted) {
        setStatus('idle');
        setError('Заявку не удалось отправить. Попробуйте ещё раз или позвоните нам.');
      }
    } finally { pending.current = null; }
  }
  return { dialog, openLead, editQuote, submit, channel, setChannel, status, error, setError };
}
