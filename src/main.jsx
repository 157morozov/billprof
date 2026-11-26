import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router';
import { Landing } from './Landing.jsx';
import { DocumentPage, documents } from './documents.jsx';
import { DOCUMENT_PATHS } from './document-paths.js';
import { siteBase } from './site-base.js';

const cookieName = 'billprof_cookie_notice';
const homeTitle = 'Биллпроф — бухгалтерия для ИП и ООО';

function CookieNotice() {
  const [visible, setVisible] = useState(() => !document.cookie.split('; ').includes(cookieName + '=1'));

  function acknowledge() {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = cookieName + '=1; Max-Age=15552000; Path=' + siteBase + '; SameSite=Lax' + secure;
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <aside className="cookie-banner" id="cookie-banner" aria-label="Уведомление о cookie">
      <p>Используем cookie. <Link to={DOCUMENT_PATHS.cookies}>Подробнее</Link></p>
      <button className="btn btn-yellow" type="button" onClick={acknowledge}>Понятно</button>
    </aside>
  );
}

function RouteEffects() {
  const { pathname, hash } = useLocation();
  const previous = useRef(null);
  const doc = Object.keys(DOCUMENT_PATHS).find(key => DOCUMENT_PATHS[key] === pathname.replace(/\/$/, ''));

  useLayoutEffect(() => {
    document.title = doc ? documents[doc].title + ' — Биллпроф' : pathname === '/' ? homeTitle : 'Страница не найдена — Биллпроф';
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    else if (previous.current !== pathname) window.scrollTo({ top: 0, behavior: 'instant' });
    if (doc && previous.current && previous.current !== pathname && !target) {
      document.querySelector('main h1').focus({ preventScroll: true });
    }
    previous.current = pathname;
  }, [pathname, hash, doc]);

  return null;
}

function App() {
  return (
    <BrowserRouter basename={siteBase.replace(/\/$/, '') || '/'}>
      <Routes>
        <Route path="/" element={<Landing />} />
        {Object.entries(DOCUMENT_PATHS).map(([key, path]) => (
          <Route key={path} path={path} element={<DocumentPage document={documents[key]} />} />
        ))}
        <Route path="*" element={<main className="legal-page"><h1>Страница не найдена</h1><p><Link to="/">На главную</Link></p></main>} />
      </Routes>
      <RouteEffects />
      <CookieNotice />
    </BrowserRouter>
  );
}

createRoot(document.getElementById('app')).render(<App />);
