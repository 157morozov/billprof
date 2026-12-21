import { useEffect, useRef, useState } from 'react';
import { calculateQuote, isAvailableRegime, operationBands, regimes, statisticsReportRate } from './pricing.js';
import { template } from './content.js';
import { siteBase } from './site-base.js';

const defaults = { entity: 'ip', turnover: 'zero', regime: 'usn', operations: '10', employees: 0 };
const storageKey = 'billprof:quote:' + siteBase;
const money = new Intl.NumberFormat('ru-RU');
const plural = new Intl.PluralRules('ru');
const regimeName = key => regimes.find(([id]) => id === key)?.[1];

function serialize({ entity, turnover, regime, operations, employees }) {
  return [entity, turnover, regime, ...(turnover === 'active' ? [operations, employees] : [])].join('.');
}

function restore() {
  let value = new URLSearchParams(location.search).get('calc');
  try { value ??= sessionStorage.getItem(storageKey); } catch { /* Private browsing */ }
  if (!value) return defaults;
  const [entity, turnover, regime, operations = '10', count = '0'] = value.split('.');
  const data = { entity, turnover, regime, operations, employees: Number(count) };
  return serialize(data) === value && calculateQuote(data) ? data : defaults;
}

function describe(quote) {
  const { entity, regime, turnover, employees, operations } = quote;
  const business = entity === 'ip' ? 'ИП' : 'ООО';
  const tax = regime === 'unknown' ? 'режим не выбран' : regimeName(regime);
  if (turnover === 'zero') return [business + ' без оборотов', tax].join(', ');
  const band = operationBands.find(b => b.key === operations);
  const volume = band ? (band.min ? 'от ' + band.min + ' до ' + band.max : 'до 10') : 'свыше 100';
  const noun = {one: 'сотрудник', few: 'сотрудника', many: 'сотрудников'}[plural.select(employees)];
  return [business + ' с оборотами', tax, volume + ' операций в месяц',
    employees ? employees + ' ' + noun : 'без сотрудников'].join(', ');
}

export function useCalculation() {
  const [fields, setFields] = useState(defaults);
  const [warning, setWarning] = useState('');
  const [attached, setAttached] = useState(false);
  useEffect(() => {
    const saved = restore();
    if (saved !== defaults) { setFields(saved); setAttached(true); }
  }, []);
  const quote = calculateQuote(fields);
  const custom = quote?.estimateMax === null;
  const title = template ? '@@startingPrice@@' : !quote ? 'Проверьте данные' : custom ? 'Индивидуальный расчёт'
    : money.format(quote.estimateMax) + (quote.period === 'month' ? ' ₽ в месяц' : ' ₽ за квартал');
  const details = quote ? describe(quote) : '';
  const token = quote ? serialize(quote) : null;

  useEffect(() => {
    if (!token || fields === defaults) return;
    try { sessionStorage.setItem(storageKey, token); } catch { /* Sharing still works */ }
    const url = new URL(location.href);
    if (url.searchParams.has('calc') && url.searchParams.get('calc') !== token) {
      url.searchParams.set('calc', token);
      history.replaceState(history.state, '', url);
    }
  }, [token, fields]);

  function update(patch) {
    const next = { ...fields, ...patch };
    if (!isAvailableRegime(next.entity, next.turnover, next.regime)) {
      setWarning('Для выбранных условий нет тарифа «' + regimeName(next.regime) + '». Уточните режим или запросите индивидуальный расчёт.');
      next.regime = 'unknown';
    } else if (patch.regime || patch.entity || patch.turnover) {
      setWarning('');
    }
    setFields(next);
    setAttached(true);
  }
  return { fields, update, quote, title, details, token, custom, warning, attached, setAttached };
}

function Share({ token, title, details }) {
  const [notice, setNotice] = useState('');
  const [fallback, setFallback] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(timer);
  }, [notice]);

  async function copy(linkOnly) {
    const url = new URL(siteBase, location.origin);
    url.searchParams.set('calc', token);
    url.hash = 'calculator';
    const text = linkOnly ? url.href : ['Расчёт БИЛЛПРОФ', title, details, url.href].join('\n');
    setFallback('');
    if (linkOnly && navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Расчёт БИЛЛПРОФ', url: url.href }); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(text);
      setNotice(linkOnly ? 'Ссылка скопирована' : 'Расчёт скопирован');
    } catch {
      setFallback(text);
    }
  }
  return <div className="share">
    <button type="button" onClick={() => copy(false)}><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg>Скопировать расчёт</button>
    <button type="button" onClick={() => copy(true)}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/></svg>Поделиться</button>
    <span role="status">{notice}</span>
    {fallback && <label>Скопируйте вручную<textarea readOnly value={fallback} onFocus={e => e.target.select()} /></label>}
  </div>;
}

export function Calculator({ calculation, openLead }) {
  const { fields, update, quote, custom, title, details, token, warning } = calculation;
  const { entity, turnover, regime, employees, operations } = fields;
  const help = useRef(null);
  const change = e => update({ [e.target.name]: e.target.value });
  const action = custom ? 'Запросить стоимость' : 'Обсудить сопровождение';
  const ask = () => openLead(true);
  return (
    <section className="calculator" id="calculator" aria-labelledby="calculator-title">
      <div className="wrap calculator-inner">
        <h2 className="section-head" id="calculator-title" tabIndex={-1}>Сколько стоит сопровождение?</h2>
        <div className="calculator-grid">
          <form id="quote-form" aria-label="Параметры расчёта" onSubmit={e => e.preventDefault()}>
            <fieldset>
              <legend>Форма бизнеса</legend>
              <div className="segments">
                {['ip','llc'].map(key => <label key={key}><input type="radio" id={'quote-' + key} name="entity" value={key} checked={entity === key} onChange={change}/><span>{key === 'ip' ? 'ИП' : 'ООО'}</span></label>)}
              </div>
            </fieldset>
            <div className="field-row">
              <label className="field">Обороты
                <select id="quote-turnover" name="turnover" value={turnover} onChange={change}>
                  <option value="active">С оборотами</option><option value="zero">Без оборотов</option>
                </select>
              </label>
              <label className="field">Налоговый режим
                <select id="quote-regime" name="regime" value={regime} onChange={change}>
                  {regimes.filter(([key]) => isAvailableRegime(entity, turnover, key)).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
            {warning && <p className="regime-warning" role="status">{warning}</p>}
            {turnover === 'active' && <>
              <div className="field-row" id="quote-volume-fields">
                <label className="field">Операций в месяц
                  <select id="quote-operations" name="operations" value={operations} onChange={change}>
                    {operationBands.map(({ key, min, max }) => <option key={key} value={key}>{min ? min + '-' + max : 'До ' + max}</option>)}
                    <option value="custom">Свыше 100</option>
                  </select>
                </label>
                <div className="field">
                  <label htmlFor="quote-employees">Сотрудников</label>
                  <div className="stepper">
                    <button type="button" aria-label="Уменьшить число сотрудников" disabled={!employees || employees <= 0} onClick={() => update({ employees: Math.max(0, employees - 1) })}>−</button>
                    <input id="quote-employees" name="employees" type="number" inputMode="numeric" min="0" max="1000000" step="1" value={employees} aria-invalid={!quote} onChange={e => update({ employees: e.target.value === '' ? '' : e.target.valueAsNumber })} />
                    <button type="button" aria-label="Увеличить число сотрудников" onClick={() => update({ employees: Math.max(0, Number(employees)) + 1 })}>+</button>
                  </div>
                </div>
              </div>
              {!quote && <p className="form-status" role="alert">Укажите целое число сотрудников от 0 до 1 000 000.</p>}
              <details className="operations-help" ref={help} onKeyDown={e => { if (e.key === 'Escape') help.current.open = false; }}>
                <summary><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v1"/></svg>Что считать операцией?</summary>
                <p>Ориентируйтесь на платежи по банковской выписке и первичные документы за обычный месяц, например акты и накладные. При подключении уточним, как учитывать связанные документы и платежи.</p>
              </details>
            </>}
          </form>
          <div className="quote-card">
            <div className="quote">
              <div aria-live="polite" aria-atomic="true">
                <output key={title} className={custom || !quote ? 'special' : ''} id="quote-total" htmlFor="quote-ip quote-llc quote-turnover quote-regime quote-operations quote-employees">{title}</output>
              </div>
              <button className="btn btn-dark compact-ask" type="button" disabled={!quote} onClick={ask}>{custom ? 'Запросить' : 'Обсудить'}</button>
            </div>
            <div className="quote-body">
              <p className="quote-details">{details}</p>
              {custom ? <p>Уточним объём работы и подготовим персональное предложение.</p> :
              <div className="quote-services">
                <ul>{['Ведение учёта', 'Подготовка отчётности', 'Расчёт налогов', 'Ответы на требования'].map(item => <li key={item}><svg aria-hidden="true"><use href="#i-check"/></svg>{item}</li>)}</ul>
              </div>}
              <button className="btn btn-dark" id="send-quote" type="button" disabled={!quote} onClick={ask}>{action}</button>
              {quote && <Share key={token} token={token} title={title} details={details}/>}
            </div>
          </div>
        </div>
        <div className="calculator-notes">
          <p>Каждый отчёт в Росстат оплачивается отдельно и стоит {statisticsReportRate} ₽.</p>
          <p>Состав услуг согласуем при подключении. Импорт и экспорт, маркетплейсы, обособленные подразделения и совмещение налоговых режимов обсуждаем индивидуально.</p>
        </div>
      </div>
    </section>
  );
}
