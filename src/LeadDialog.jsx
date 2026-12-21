import { Link } from 'react-router';
import { DOCUMENT_PATHS } from './document-paths.js';
import { office } from './contact.js';

const staticPage = typeof BILLPROF_STATIC !== 'undefined' && BILLPROF_STATIC;

export function LeadDialog({ lead, calculation }) {
  const { dialog, editQuote, channel, setChannel, submit, error, setError, status } = lead;
  const { title, details, attached, quote, setAttached, custom } = calculation;
  const withQuote = attached && quote;
  const sent = status === 'success';
  const email = channel === 'email';
  const subject = withQuote && custom ? 'Запросить стоимость' : 'Обсудить сопровождение';
  const close = () => dialog.current.close();
  const mailto = 'mailto:' + office.email + '?subject=' + encodeURIComponent(subject) +
    '&body=' + encodeURIComponent('Здравствуйте! Хочу обсудить бухгалтерское сопровождение.' + (withQuote ? '\n' + title + '\n' + details : ''));
  return <dialog id="lead" ref={dialog} aria-labelledby="lead-title"
    onClick={e => { if (e.target === e.currentTarget && e.currentTarget.dataset.backdrop === 'true') close(); }}
    onPointerDown={e => { e.currentTarget.dataset.backdrop = String(e.target === e.currentTarget); }}>
    <div className="dialog-body">
      <button className="icon-button" type="button" onClick={close} aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
      <h2 id="lead-title" tabIndex={-1}>{sent ? 'Заявка сохранена' : subject}</h2>
      {sent ? <div className="success" role="status">
        <p>Заявка принята. Мы свяжемся с вами по указанному контакту.</p>
        <button className="btn btn-yellow btn-full" type="button" onClick={close}>Готово</button>
      </div> : <>
        <p className="dialog-intro">Уточним объём работы, согласуем стоимость и расскажем, как передать нам бухгалтерию.</p>
        {withQuote && <div className="quote-context" id="quote-context">
          <div><strong id="quote-context-text">{title}</strong><p>{details}</p></div>
          <button type="button" className="inline-btn" id="edit-quote" onClick={editQuote}>Изменить</button>
          <button type="button" className="icon-button" id="remove-quote" aria-label="Убрать расчёт" onClick={() => {setAttached(false); dialog.current.querySelector('h2').focus();}}><svg aria-hidden="true"><use href="#i-close"/></svg></button>
        </div>}
        {staticPage ? <div className="direct-links">
          <a className="btn btn-yellow" href={mailto}>{withQuote ? 'Написать с расчётом' : 'Написать на почту'}</a>
          <a className="btn btn-outline" href={office.phoneLink}>Позвонить {office.phone}</a>
        </div> : <form id="lead-form" onSubmit={submit} onInput={() => setError('')}>
          <fieldset disabled={status === 'sending'} className="lead-fields">
            <label className="field">Ваше имя<input name="name" autoComplete="name" placeholder="Александр" required minLength="2" maxLength="100" /></label>
            <fieldset>
              <legend>Как удобнее связаться?</legend>
              <div className="segments">
                {['phone', 'email'].map(key => <label key={key}><input type="radio" name="channel" value={key} checked={channel === key} onChange={() => setChannel(key)} /><span>{key === 'phone' ? 'Звонок' : 'Почта'}</span></label>)}
              </div>
            </fieldset>
            {['tel','email'].map(type => <label key={type} className="field" hidden={(type === 'email') !== email}>
              {type === 'email' ? 'Электронная почта' : 'Номер телефона'}
              <input type={type} name={(type === 'email') === email ? 'contact' : undefined} autoComplete={type} disabled={(type === 'email') !== email} spellCheck="false" placeholder={type === 'email' ? 'name@example.ru' : '+7 (___) ___-__-__'} required maxLength="160"/>
            </label>)}
            <label className="field">Комментарий <span className="optional">Необязательно</span><textarea name="message" rows="2" maxLength="1200" placeholder="Например, нужно принять учёт у другого бухгалтера"/></label>
            <div className="consent">
              <input id="lead-consent" name="consent" type="checkbox" required aria-labelledby="consent-text" />
              <span id="consent-text">
                <label htmlFor="lead-consent">Даю согласие на </label>
                <Link id="consent-doc" to={DOCUMENT_PATHS.consent} target="_blank" rel="noopener"
                  title="Текст согласия откроется в новой вкладке">обработку моих данных</Link>
                <label htmlFor="lead-consent"> для ответа на заявку.</label>
              </span>
            </div>
          </fieldset>
          {error && <p className="form-status" role="alert">{error}</p>}
          <button className="btn btn-yellow btn-full" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Отправляем' : 'Отправить заявку'}</button>
        </form>}
      </>}
    </div>
  </dialog>;
}
