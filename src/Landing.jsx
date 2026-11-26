import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { DOCUMENT_PATHS } from './document-paths.js';
import { assetUrl } from './site-base.js';
import { initializeLanding } from './landing-behavior.js';
import config from './config.js';

function safeMaxUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'max.ru' && url.pathname !== '/' ? url.href : '';
  } catch {
    return '';
  }
}

const maxUrl = safeMaxUrl(config.maxUrl);

export function Landing() {
  const root = useRef(null);
  useLayoutEffect(() => initializeLanding(root.current), []);

  return (
    <div ref={root}>
      <svg className="symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <symbol id="i-calc" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7m-7 4h1m5 0h1m-7 4h1m5 0h1m-7 3h1m5 0h1"/></symbol>
        <symbol id="i-ledger" viewBox="0 0 24 24"><rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m3-9h6m-6 4h6m-6 4h4"/></symbol>
        <symbol id="i-file" viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zm0 0v6h6M8 14l2.5 2.5L16 11"/></symbol>
        <symbol id="i-chat" viewBox="0 0 24 24"><path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.8L4 20l.9-4.1a8.5 8.5 0 1 1 15.6-4.4Z"/><path d="M8.5 10.5h7m-7 3h4"/></symbol>
        <symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
        <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></symbol>
      </svg>

      <header className="masthead" id="top">
        <div className="wrap masthead-inner">
          <a className="brand" href="#top"><img src={assetUrl('brand-black.svg')} width="309" height="63" alt="Биллпроф" /></a>
          <nav aria-label="Разделы сайта">
            <a href="#services">Услуги</a><a href="#calculator">Стоимость</a><a href="#faq">Вопросы</a><a href="#contact">Контакты</a>
          </nav>
          <button className="btn btn-outline head-cta" type="button" data-open="lead">Оставить заявку</button>
        </div>
      </header>

      <main>
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="kicker"><span></span> Бухгалтерия для ИП и ООО</p>
            <h1 id="hero-title">Вы отвечаете за бизнес. Мы — за налоги, отчёты и <mark>спокойный сон</mark></h1>
            <p className="hero-desc">Берём на себя бухгалтерский и налоговый учёт и общение с контролирующими органами.</p>
            <div className="actions">
              <a className="btn btn-yellow" href="#calculator"><svg aria-hidden="true"><use href="#i-calc"/></svg>Узнать стоимость</a>
              <button className="text-button" type="button" data-open="lead">Оставить заявку</button>
            </div>
          </div>
          <div className="hero-visual">
            <img src={assetUrl('hero.jpg')} width="1024" height="1024" fetchPriority="high" alt="" />
          </div>
        </section>

        <section className="services wrap" id="services" aria-labelledby="services-title">
          <div className="section-head">
            <div><p className="kicker"><span></span> Услуги</p><h2 id="services-title">Что берём на себя</h2></div>
            <p>От первичных документов до ответов на требования. Объём работ согласуем при подключении.</p>
          </div>
          <div className="service-grid">
            <article className="service"><span className="icon-tile"><svg aria-hidden="true"><use href="#i-ledger"/></svg></span><h3>Ведение учёта</h3><p>Разбираем первичные документы, отражаем операции и следим, чтобы данные сходились.</p></article>
            <article className="service"><span className="icon-tile"><svg aria-hidden="true"><use href="#i-file"/></svg></span><h3>Отчётность</h3><p>Готовим и сдаём декларации и расчёты, проверяем, что отчётность приняли.</p></article>
            <article className="service"><span className="icon-tile"><svg aria-hidden="true"><use href="#i-calc"/></svg></span><h3>Налоги и взносы</h3><p>Считаем обязательные платежи и заранее сообщаем, сколько и когда перечислить.</p></article>
            <article className="service"><span className="icon-tile"><svg aria-hidden="true"><use href="#i-chat"/></svg></span><h3>Ответы на требования</h3><p>Разбираем запросы налоговой и других органов, готовим пояснения и документы.</p></article>
          </div>
          <aside className="responsibility" aria-labelledby="responsibility-title">
            <span className="icon-tile"><svg aria-hidden="true"><use href="#i-check"/></svg></span>
            <div><h3 id="responsibility-title">Отвечаем за свои ошибки по договору</h3><p>Если из-за нашей ошибки начислят штрафы или пени, компенсируем их в порядке и пределах, предусмотренных договором.</p></div>
            <a href="#faq-liability">Как это работает</a>
          </aside>
        </section>

        <section className="process" id="process" aria-labelledby="process-title">
          <div className="wrap process-inner">
            <div className="process-intro">
              <p className="kicker"><span></span> Как работаем</p>
              <h2 id="process-title">Как передать<br />нам бухгалтерию</h2>
              <p>Подключим учёт с нуля или примем его у вашего бухгалтера.</p>
              <button className="btn btn-yellow" type="button" data-open="lead">Подать заявку на сопровождение</button>
            </div>
            <ol className="steps">
              <li><span aria-hidden="true">01</span><div><h3>Знакомимся с бизнесом</h3><p>Уточняем налоговый режим, сколько у вас сотрудников и операций в месяц.</p></div></li>
              <li><span aria-hidden="true">02</span><div><h3>Согласуем стоимость и объём работ</h3><p>Фиксируем, кто за что отвечает и как будем обмениваться документами.</p></div></li>
              <li><span aria-hidden="true">03</span><div><h3>Принимаем учёт</h3><p>Проверяем данные и сообщаем, какие документы и платежи нужны в ближайшее время.</p></div></li>
            </ol>
          </div>
        </section>

        <section className="calculator" id="calculator" aria-labelledby="calculator-title">
          <div className="wrap calculator-inner">
            <div className="section-head">
              <div><p className="kicker"><span></span> Калькулятор</p><h2 id="calculator-title">Сколько стоит сопровождение?</h2></div>
              <p>Сумма появится сразу, без телефона и заявки.</p>
            </div>
            <div className="calculator-grid">
              <form id="quote-form" aria-label="Параметры расчёта">
                <fieldset>
                  <legend>Форма бизнеса</legend>
                  <div className="segments">
                    <label><input type="radio" id="quote-ip" name="entity" value="ip" defaultChecked /><span>ИП</span></label>
                    <label><input type="radio" id="quote-llc" name="entity" value="llc" /><span>ООО</span></label>
                  </div>
                </fieldset>
                <label className="field">Налоговый режим<select id="quote-regime" name="regime"><option value="usnIncome">УСН «Доходы»</option><option value="usnNet">УСН «Доходы − расходы»</option><option value="general">ОСНО</option><option value="patent">Патент</option><option value="unknown">Пока не знаю</option></select></label>
                <div className="field-row">
                  <label className="field">Операций в месяц<select id="quote-operations" name="operations"><option value="small">До 20</option><option value="medium">21–50</option><option value="large">51–100</option><option value="custom">Больше 100</option></select></label>
                  <label className="field">Сотрудников<select id="quote-employees" name="employees"><option value="0">Нет</option><option value="1">1–3</option><option value="2">4–10</option><option value="3">Больше 10</option></select></label>
                </div>
              </form>
              <div className="quote-card">
                <div className="quote" aria-live="polite" aria-atomic="true">
                  <p>Стоимость сопровождения</p>
                  <output id="quote-total" htmlFor="quote-ip quote-llc quote-regime quote-operations quote-employees"></output>
                  <small id="quote-note"></small>
                </div>
                <button className="btn btn-dark" id="send-quote" type="button">Отправить расчёт с заявкой</button>
              </div>
            </div>
          </div>
        </section>

        <section className="faq" id="faq" aria-labelledby="faq-title">
          <div className="wrap faq-inner">
            <div className="faq-intro"><p className="kicker"><span></span> Частые вопросы</p><h2 id="faq-title">Что важно знать до начала работы</h2><p>О цене, переходе на сопровождение и нашей ответственности по договору.</p></div>
            <div className="faq-list">
              <details open><summary>От чего зависит стоимость?<span className="faq-toggle" aria-hidden="true"></span></summary><p>От формы бизнеса, налогового режима, числа сотрудников и количества операций. <a className="inline-btn" href="#calculator">Посмотрите расчёт</a> для вашего бизнеса. Точную сумму согласуем, когда уточним объём работы.</p></details>
              <details id="faq-liability"><summary>Кто отвечает за штрафы и пени?<span className="faq-toggle" aria-hidden="true"></span></summary><p>Если штраф или пени начислены из-за нашей ошибки при оказании услуг, компенсируем их по условиям договора. В договоре фиксируем, за что мы отвечаем, в какие сроки вы передаёте документы и как возмещаются убытки.</p></details>
              <details><summary>Можно перейти к вам посреди года?<span className="faq-toggle" aria-hidden="true"></span></summary><p>Да. Согласуем дату перехода, проверим остатки, сданную отчётность и ближайшие сроки. Подскажем, какие документы и доступы передать.</p></details>
              <details><summary>Нужно ли приезжать в офис?<span className="faq-toggle" aria-hidden="true"></span></summary><p>Работу можно начать дистанционно. Согласуем канал связи и какие документы можно передавать электронно.</p></details>
              <details><summary>Что делать, если пришло требование из налоговой?<span className="faq-toggle" aria-hidden="true"></span></summary><p>Сообщите, что запрашивает налоговая и когда нужно ответить. Согласуем, можем ли взять задачу и что потребуется для подготовки ответа.</p></details>
            </div>
          </div>
        </section>

        <section className="contact" id="contact" aria-labelledby="contact-title">
          <div className="wrap">
            <div className="contact-panel">
              <div><p className="kicker"><span></span> Контакты</p><h2 id="contact-title">Передайте нам бухгалтерию</h2><p>Оставьте заявку на сопровождение. Уточним объём работы, подготовим предложение и согласуем дату перехода.</p></div>
              <div className="contact-actions">
                <button className="btn btn-dark" type="button" data-open="lead">Подать заявку на сопровождение</button>
              </div>
            </div>
            <div className="contact-details">
              <address className="contact-info">
                <h3>БИЛЛПРОФ в Красноярске</h3>
                <a className="contact-phone" href="tel:+73912191688">+7 (391) 219-16-88</a>
                <a href="mailto:infob1@billprof.ru">infob1@billprof.ru</a>
                <div><p>ул. Алексеева, 23, пом. 136</p><p>Пн–пт, 09:00–18:00</p></div>
                <button className="text-button" type="button" data-max><span data-max-label>Связь в MAX</span></button>
                <small id="max-note">Ссылка на чат появится позже.</small>
              </address>
              <div className="map-card" aria-labelledby="map-title">
                <div className="map-head">
                  <div><h3 id="map-title">Яндекс Карты</h3><p>Красноярск, ул. Алексеева, 14 · тестовый адрес</p></div>
                  <a className="text-button" href="https://yandex.ru/maps/?text=%D0%9A%D1%80%D0%B0%D1%81%D0%BD%D0%BE%D1%8F%D1%80%D1%81%D0%BA%2C%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%20%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B5%D0%B5%D0%B2%D0%B0%2C%2014" target="_blank" rel="noopener noreferrer">Открыть в Картах ↗</a>
                </div>
              <iframe id="office-map" loading="eager" title="Яндекс Карты — тестовый адрес: Красноярск, улица Алексеева, 14" referrerPolicy="no-referrer" src="https://yandex.ru/map-widget/v1/?mode=search&amp;z=16&amp;ll=92.916226%2C56.054819&amp;text=%D0%9A%D1%80%D0%B0%D1%81%D0%BD%D0%BE%D1%8F%D1%80%D1%81%D0%BA%2C%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%20%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B5%D0%B5%D0%B2%D0%B0%2C%2014"></iframe>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <div className="footer-columns">
            <div className="footer-brand">
              <a className="brand" href="#top"><img src={assetUrl('brand-black.svg')} width="309" height="63" alt="Биллпроф" /></a>
              <p>Бухгалтерское сопровождение для ИП и ООО в Красноярске.</p>
              <p>© <span id="year">2026</span> Биллпроф</p>
            </div>
            <div>
              <h2>Контакты офиса</h2>
              <address><a href="tel:+73912191688">+7 (391) 219-16-88</a><a href="mailto:infob1@billprof.ru">infob1@billprof.ru</a><p>Красноярск, ул. Алексеева, 23, пом. 136</p><p>Пн–пт, 09:00–18:00</p></address>
            </div>
            <div>
              <h2>Документы</h2>
              <ul>
                <li><Link to={DOCUMENT_PATHS.privacy}>Политика обработки персональных данных</Link></li>
                <li><Link to={DOCUMENT_PATHS.consent}>Согласие на обработку данных</Link></li>
                <li><Link to={DOCUMENT_PATHS.terms}>Условия оказания услуг и договор</Link></li>
                <li><Link to={DOCUMENT_PATHS.terms + '#offer'}>Публичная оферта</Link></li>
                <li><Link to={DOCUMENT_PATHS.cookies}>Политика файлов cookie</Link></li>
              </ul>
            </div>
          </div>
          <p className="footer-preview">Юридическое наименование, ИНН, ОГРН или ОГРНИП и юридический адрес уточняются для публичной версии.</p>
        </div>
      </footer>

      <dialog id="lead" aria-labelledby="lead-title">
        <div className="dialog-body">
          <button className="icon-button" type="button" data-close aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
          <h2 id="lead-title">Оставить заявку</h2>
          <p className="dialog-intro">Укажите контакт и кратко опишите задачу. Для локальной проверки используйте тестовые данные.</p>
          <form id="lead-form">
            <div className="quote-context" id="quote-context" hidden>
              <span id="quote-context-text"></span><button type="button" className="inline-btn" id="edit-quote">Изменить</button><button type="button" className="icon-button" id="remove-quote" aria-label="Убрать расчёт"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
            </div>
            <label className="field">Ваше имя<input name="name" autoComplete="name" placeholder="Имя" required maxLength="100" /></label>
            <label className="field">Телефон или электронная почта<input name="contact" placeholder="+7 … или name@mail.ru" required maxLength="160" /></label>
            <label className="field">Чем помочь? <span className="optional">Необязательно</span><textarea name="message" rows="3" maxLength="1200" placeholder="Например, нужно перенести учёт ИП с сотрудниками"></textarea></label>
            <div className="consent-field">
              <label className="consent"><input name="consent" type="checkbox" required aria-describedby="consent-doc" /><span>Даю согласие на обработку моих данных для ответа на заявку.</span></label>
              <Link id="consent-doc" to={DOCUMENT_PATHS.consent} target="_blank" rel="noopener">Текст согласия (в новой вкладке)</Link>
            </div>
            <p id="lead-status" className="form-status" role="alert" hidden></p>
            <button className="btn btn-yellow btn-full" type="submit">Отправить заявку</button>
          </form>
          <div className="success" id="lead-success" hidden>
            <span className="icon-tile"><svg aria-hidden="true"><use href="#i-check"/></svg></span>
            <p>Тестовая заявка сохранена в локальной базе.</p>
            <button className="btn btn-yellow btn-full" type="button" data-close>Готово</button>
          </div>
        </div>
      </dialog>

      <dialog id="max" aria-labelledby="max-title">
        <div className="dialog-body">
          <button className="icon-button" type="button" data-close aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
          <h2 id="max-title">Связь в MAX</h2>
          <p className="dialog-intro">Ссылка на чат пока не указана. Вы можете связаться с нами через заявку.</p>
          <button className="btn btn-yellow btn-full" type="button" data-open="lead">Оставить заявку</button>
        </div>
      </dialog>
    </div>
  );
}
