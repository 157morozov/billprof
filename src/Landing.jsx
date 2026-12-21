import { Services } from './Services.jsx';
import { Link } from 'react-router';
import { DOCUMENT_PATHS } from './document-paths.js';
import { assetUrl } from './site-base.js';
import { useLead, useNavigation } from './landing-behavior.js';

import { Calculator, useCalculation } from './Calculator.jsx';
import { LeadDialog } from './LeadDialog.jsx';
import { content, theme, heroImage, template } from './content.js';
import { Holiday } from './Holiday.jsx';
import { company, office } from './contact.js';

const mapParams = new URLSearchParams({
  ll: office.entrance,
  z: '19',
  mode: 'whatshere',
  'whatshere[point]': office.entrance,
  'whatshere[zoom]': '19',
});

function safeMaxUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'max.ru' && url.pathname !== '/' ? url.href : '';
  } catch {
    return '';
  }
}

const maxUrl = safeMaxUrl(office.maxUrl);

const navigation = [
  ['services', 'Услуги'], ['calculator', 'Стоимость'], ['process', 'Как работаем'],
  ['faq', 'Вопросы'], ['contact', 'Контакты'],
];

const [longitude, latitude] = office.entrance.split(',');
const routeUrl = template ? '@@route@@' : 'https://yandex.ru/maps/?rtext=~' + latitude + ',' + longitude + '&rtt=auto';

export function Landing() {
  const calculation = useCalculation();
  const lead = useLead(calculation);
  const { header, menu, setMenu, active, compact } = useNavigation();
  function requestLead() {
    setMenu(false);
    lead.openLead();
  }
  return (
    <div id="top">
      <svg className="symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <symbol id="i-calc" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7m-7 4h1m5 0h1m-7 4h1m5 0h1m-7 3h1m5 0h1"/></symbol>
        <symbol id="i-ledger" viewBox="0 0 24 24"><rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m3-9h6m-6 4h6m-6 4h4"/></symbol>
        <symbol id="i-file" viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zm0 0v6h6"/></symbol>
        <symbol id="i-chat" viewBox="0 0 24 24"><path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.8L4 20l.9-4.1a8.5 8.5 0 1 1 15.6-4.4Z"/></symbol>
        <symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
        <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></symbol>
      </svg>

      <header ref={header} className={'masthead' + (compact ? ' compact' : '')} onKeyDown={e => {
        if (menu && e.key === 'Escape') {
          setMenu(false);
          header.current.querySelector('.menu-toggle').focus();
        }
      }}>
        <div className="wrap masthead-inner">
          <a className="brand" href="#top" onClick={() => setMenu(false)}><img src={assetUrl('brand-black.svg')} width="309" height="63" alt="Биллпроф" /></a>
          <a className="head-phone" href={office.phoneLink}><span>{office.phone}</span><span>Позвонить</span></a>
          <button type="button" className="menu-toggle" aria-controls="navigation" aria-expanded={menu} aria-label={menu ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setMenu(!menu)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={menu ? 'M5 5l14 14M5 19 19 5' : 'M2 5h20M2 12h20M2 19h20'}/></svg>
          </button>
          <nav id="navigation" className={menu ? 'expanded' : ''} aria-label="Разделы сайта">
            {navigation.map(([id,label]) => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} onClick={() => setMenu(false)}>{label}</a>)}
            <button type="button" className="btn btn-yellow" onClick={requestLead}>{content.hero.apply}</button>
          </nav>
          <button className="btn btn-outline head-cta" type="button" onClick={requestLead}>{content.hero.apply}</button>
        </div>
      </header>

      <main>
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="kicker">{content.hero.kicker}</p>
            <h1 id="hero-title">{content.hero.heading}</h1>
            <p className="hero-desc">{content.hero.description}</p>
            <div className="actions">
              <a className="btn btn-yellow" href="#calculator"><svg aria-hidden="true"><use href="#i-calc"/></svg>{content.hero.price}</a>
              <button className="text-button" type="button" onClick={requestLead}>{content.hero.apply}</button>
            </div>
          </div>
          <div className="hero-visual" data-theme={theme}>
            <img src={assetUrl(heroImage)} width="1024" height="1024" fetchPriority="high" alt="Печатающий калькулятор БИЛЛПРОФ" />
            <Holiday />
          </div>
        </section>

        <ul className="benefits wrap" aria-label="Преимущества">
          <li><strong>{content.benefits.title1}</strong><span>{content.benefits.body1}</span></li>
          <li><strong>{content.benefits.title2}</strong><span>{content.benefits.body2}</span></li>
          <li><strong>{content.benefits.title3}</strong><a href="#faq-liability" onClick={() => { document.getElementById('faq-liability').open = true; }}>{content.benefits.body3}</a></li>
        </ul>
        <Services />

        <Calculator calculation={calculation} openLead={lead.openLead}/>

        <section className="process" id="process" aria-labelledby="process-title">
          <div className="wrap process-inner">
            <div className="process-intro">
              <h2 id="process-title">{content.process.heading}</h2>
              <button className="btn btn-yellow" type="button" onClick={requestLead}>{content.process.button}</button>
            </div>
            <ol className="steps">
              <li><span aria-hidden="true">01</span><div><h3>{content.process.title1}</h3><p>{content.process.body1}</p></div></li>
              <li><span aria-hidden="true">02</span><div><h3>{content.process.title2}</h3><p>{content.process.body2}</p></div></li>
              <li><span aria-hidden="true">03</span><div><h3>{content.process.title3}</h3><p>{content.process.body3}</p></div></li>
            </ol>
          </div>
        </section>

        <section className="faq" id="faq" aria-labelledby="faq-title">
          <div className="wrap faq-inner">
            <h2 id="faq-title">Частые вопросы</h2>
            <div className="faq-list">
              <details open><summary>{content.faq.q1}<span className="faq-toggle" aria-hidden="true"></span></summary><p>{content.faq.a1}</p></details>
              <details id="faq-liability" ><summary>{content.faq.q2}<span className="faq-toggle" aria-hidden="true"></span></summary><p>{content.faq.a2}</p></details>
              <details><summary>{content.faq.q3}<span className="faq-toggle" aria-hidden="true"></span></summary><p>{content.faq.a3}</p></details>
              <details><summary>{content.faq.q4}<span className="faq-toggle" aria-hidden="true"></span></summary><p>{content.faq.a4}</p></details>
              <details><summary>{content.faq.q5}<span className="faq-toggle" aria-hidden="true"/></summary><p>{content.faq.a5}</p></details>
              <details><summary>{content.faq.q6}<span className="faq-toggle" aria-hidden="true"/></summary><p>{content.faq.a6}</p></details>
              <details><summary>{content.faq.q7}<span className="faq-toggle" aria-hidden="true"/></summary><p>{content.faq.a7}</p></details>
              <details><summary>{content.faq.q8}<span className="faq-toggle" aria-hidden="true"/></summary><p>{content.faq.a8}</p></details>
              <details><summary>{content.faq.q9}<span className="faq-toggle" aria-hidden="true"></span></summary><p>{content.faq.a9}</p></details>
            </div>
          </div>
        </section>

        <section className="contact" id="contact" aria-labelledby="contact-title">
          <div className="wrap">
            <div className="contact-details">
              <address className="contact-info">
                <h2 id="contact-title">БИЛЛПРОФ в Красноярске</h2>
                <a className="contact-phone" href={office.phoneLink}>{office.phone}</a>
                <a href={'mailto:' + office.email}>{office.email}</a>
                <div><p>{office.address}</p><p>{office.hours}</p></div>
                <a className="text-button" hidden={!maxUrl} href={maxUrl || undefined} target="_blank" rel="noopener noreferrer">Написать в MAX</a>
                <a className="text-button" href="https://yandex.ru/maps/org/zenit/118070908971/gallery/" target="_blank" rel="noopener noreferrer">Фото БЦ «Зенит»</a>
              </address>
              <div className="map-card" aria-labelledby="map-title">
                <div className="map-head">
                  <div><h3 id="map-title">Вход в БЦ «Зенит»</h3><p>{office.directions}</p></div>
                  <a className="text-button" href={routeUrl} target="_blank" rel="noopener noreferrer">Построить маршрут</a>
                </div>
                <iframe id="office-map" loading="eager" title="Вход в БЦ «Зенит»" referrerPolicy="no-referrer" src={template ? '@@map@@' : 'https://yandex.ru/map-widget/v1/?' + mapParams}></iframe>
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
              <p>{content.hero.kicker} и по всей России.</p>
              <p>© {template ? '@@year@@' : content.year || new Date().getFullYear()} Биллпроф</p>
            </div>
            <div>
              <h2>Разделы сайта</h2>
              <ul>{navigation.map(([id,label]) => <li key={id}><a href={'#' + id}>{label}</a></li>)}</ul>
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
          <p className="footer-requisites">
            <span>{company.name}</span>
            <span>ИНН {company.inn}</span>
            <span>КПП {company.kpp}</span>
            <span>ОГРН {company.ogrn}</span>
          </p>
        </div>
      </footer>

      <LeadDialog lead={lead} calculation={calculation}/>
    </div>
  );
}
