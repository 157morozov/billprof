import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const menu = {
  leads: 'Заявки',
  content: 'Содержание',
  prices: 'Тарифы',
  office: 'Контакты',
  seo: 'Поиск',
  events: 'События',
};
const groups = {
  content: ['hero', 'benefits', 'services', 'process', 'faq'],
  office: ['office', 'company'],
  seo: ['seo'],
  prices: ['prices'],
};
const titles = {
  hero: 'Первый экран',
  benefits: 'Преимущества',
  services: 'Услуги',
  process: 'Этапы работы',
  faq: 'Частые вопросы',
  office: 'Офис',
  company: 'Реквизиты',
  seo: 'Главная страница',
  prices: 'Расчёт стоимости в рублях',
};
const labels = {
  kicker: 'Над заголовком',
  heading: 'Заголовок',
  description: 'Описание',
  price: 'Кнопка калькулятора',
  apply: 'Кнопка заявки',
  button: 'Кнопка',
  address: 'Адрес',
  phone: 'Телефон',
  email: 'Почта',
  hours: 'Часы работы',
  entrance: 'Долгота, широта входа',
  directions: 'Как найти вход',
  maxUrl: 'Ссылка MAX (необязательно)',
  name: 'Юридическое название',
  inn: 'ИНН',
  kpp: 'КПП',
  ogrn: 'ОГРН',
  title: 'Заголовок в поиске',
  ausnBase: 'АУСН, база за месяц',
  ausnRate: 'АУСН, за операцию',
  employee: 'За сотрудника',
  ausnEmployee: 'АУСН, за сотрудника',
  statistics: 'Отчёт в Росстат',
};
const regimes = { usn: 'УСН', general: 'ОСНО', patent: 'Патент', ausn: 'АУСН', unknown: 'Режим не выбран' };
const statuses = { new: 'Новая', working: 'В работе', done: 'Выполнена', closed: 'Закрыта' };
const statusOptions = Object.entries(statuses).map(([v, label]) => (
  <option key={v} value={v}>
    {label}
  </option>
));
const logo = <img src="/assets/brand-black.svg" width="160" height="33" alt="Биллпроф" />;
function labelFor(key) {
  if (labels[key]) return labels[key];
  if (key.includes('_')) {
    const [entity, turnover, tax] = key.split('_');
    return [
      entity === 'ip' ? 'ИП' : 'ООО',
      regimes[tax],
      turnover === 'active' ? 'база за месяц' : 'без оборотов за квартал',
    ].join(', ');
  }
  const [, type, n] = key.match(/([a-z]+)(\d+)/);
  if (type === 'band') return 'За операцию при объёме ' + (n === '10' ? 'до 10' : Number(n) - 9 + '–' + n);
  return { title: 'Заголовок', body: 'Описание', q: 'Вопрос', a: 'Ответ' }[type] + ' ' + n;
}

async function api(path, method = 'GET', data) {
  const response = await fetch('/api/admin/' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== 'login') window.dispatchEvent(new Event('session-end'));
    throw new Error(typeof result.detail === 'string' ? result.detail : 'Проверьте заполненные поля');
  }
  return result;
}

function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('login', 'POST', { password: e.currentTarget.password.value });
      onLogin(await api('site'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <form onSubmit={submit}>
        {logo}
        <h1>Управление сайтом</h1>
        <label>
          Пароль
          <input type="password" autoComplete="current-password" name="password" required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          Войти
        </button>
        <a href="/">Вернуться на сайт</a>
      </form>
    </main>
  );
}

function Lead({ item, reload }) {
  const [status, setStatus] = useState(item.status);
  const [note, setNote] = useState(item.note);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const q = item.quote;
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('leads/' + item.id, 'PATCH', { status, note });
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="lead">
      <summary>
        <span className={'tag ' + item.status}>{statuses[item.status]}</span>
        <strong>{item.name}</strong>
        <span>{item.contact}</span>
        <time>
          {new Date(item.created_at * 1000).toLocaleString('ru-RU', {
            timeZone: 'Asia/Krasnoyarsk',
            dateStyle: 'short',
            timeStyle: 'short',
          })}
        </time>
      </summary>
      <form onSubmit={save}>
        <a href={(item.channel === 'email' ? 'mailto:' : 'tel:') + item.contact}>{item.contact}</a>
        {item.message && <p className="message">{item.message}</p>}
        {q && (
          <div className="quote">
            <strong>
              {q.estimateMax == null
                ? 'Нужен индивидуальный расчёт'
                : q.estimateMax.toLocaleString('ru-RU') +
                  ' ₽ за ' +
                  (q.period === 'month' ? 'месяц' : 'квартал')}
            </strong>
            <p>
              {q.entity === 'ip' ? 'ИП' : 'ООО'}, {regimes[q.regime]},{' '}
              {q.turnover === 'zero'
                ? 'без оборотов'
                : 'с оборотами. Сотрудников ' +
                  q.employees +
                  ', операций ' +
                  (q.operations === 'custom' ? 'больше 100' : 'до ' + q.operations)}
            </p>
          </div>
        )}
        <small>Согласие получено при отправке. Версия {item.consent_version}</small>
        <label>
          Статус
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {statusOptions}
          </select>
        </label>
        <label>
          Внутренняя заметка
          <textarea rows="3" maxLength="2500" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy || (note === item.note && status === item.status)}>
          Сохранить заявку
        </button>
      </form>
    </details>
  );
}

function Leads() {
  const [filter, setFilter] = useState({ page: 1, q: '', status: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const update = (patch) => setFilter({ ...filter, ...patch });
  useEffect(() => {
    let live = true;
    setError('');
    api('leads?' + new URLSearchParams(filter))
      .then((data) => {
        if (!live) return;
        if (!data.items.length && filter.page > 1) setFilter({ ...filter, page: 1 });
        else setResult(data);
      })
      .catch((err) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [filter]);
  return (
    <>
      <form
        className="tools"
        onSubmit={(e) => {
          e.preventDefault();
          update({ page: 1, q: e.currentTarget.query.value.trim() });
        }}
      >
        <input type="search" name="query" placeholder="Имя, контакт или текст" aria-label="Поиск заявок" />
        <button>Найти</button>
        <select
          aria-label="Статус заявки"
          value={filter.status}
          onChange={(e) => update({ status: e.target.value, page: 1 })}
        >
          <option value="">Все статусы</option>
          {statusOptions}
        </select>
        <button type="button" onClick={() => update({})}>
          Обновить
        </button>
      </form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !result ? (
        <p>Загружаем заявки…</p>
      ) : !result.total ? (
        <div className="empty">
          <svg
            aria-hidden="true"
            width="62"
            height="52"
            viewBox="0 0 62 52"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path fill="#fed62e" d="M5 18 31 2l26 16v30H5z" />
            <path fill="white" d="M14 6h34v34H14z" />
            <path d="M21 15h20M21 22h13" />
            <path fill="#fed62e" d="m5 18 26 18 26-18v30H5z" />
          </svg>
          <h2>{filter.q || filter.status ? 'Заявок по фильтру нет' : 'Заявок пока нет'}</h2>
          <p>
            {filter.q || filter.status
              ? 'Попробуйте изменить условия поиска.'
              : 'Здесь появятся обращения с сайта и расчёты клиентов.'}
          </p>
        </div>
      ) : (
        <>
          <p>Всего заявок {result.total}. Время красноярское.</p>
          {result.items.map((item) => (
            <Lead item={item} key={item.id} reload={() => update({})} />
          ))}
          {result.total > 25 && (
            <div className="tools">
              <button disabled={filter.page === 1} onClick={() => update({ page: filter.page - 1 })}>
                Назад
              </button>
              <span>
                {filter.page} из {Math.ceil(result.total / 25)}
              </span>
              <button
                disabled={filter.page * 25 >= result.total}
                onClick={() => update({ page: filter.page + 1 })}
              >
                Далее
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function Fields({ group, values, change }) {
  const prices = group === 'prices';
  return (
    <section>
      <h2>{titles[group]}</h2>
      {group === 'faq' && (
        <p>
          Цены из тарифов обновляются автоматически. Для ИП на УСН без оборотов используйте {'{ip_usn}'}, для
          ООО {'{ooo_usn}'}, для отчёта в Росстат {'{rosstat}'}.
        </p>
      )}
      {prices && (
        <p>
          Для бизнеса с оборотами к базе прибавляются расходы на сотрудников и операции. На сайте клиент видит
          итоговую сумму.
        </p>
      )}
      <div className={prices ? 'grid' : ''}>
        {Object.entries(values).map(([k, v]) => {
          const props = {
            value: v,
            name: group + '.' + k,
            required: k !== 'maxUrl',
            onChange: (e) =>
              change({
                ...values,
                [k]: prices && e.target.value !== '' ? Number(e.target.value) : e.target.value,
              }),
          };
          return (
            <label key={k}>
              {labelFor(k)}
              {prices ? (
                <input type="number" min="0" max="10000000" {...props} />
              ) : /^(body|a\d|description|heading|directions)/.test(k) ? (
                <textarea rows={k.startsWith('a') ? 4 : 2} maxLength="2500" {...props} />
              ) : (
                <input maxLength="2500" {...props} />
              )}
            </label>
          );
        })}
      </div>
    </section>
  );
}

function Day({ label, value, change }) {
  const [month, day] = value.split('-');
  const options = (n) =>
    Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, '0')).map((v) => (
      <option key={v}>{v}</option>
    ));
  return (
    <div className="date">
      {label}
      <select
        aria-label={label + ' какого дня'}
        value={day}
        onChange={(e) => change(month + '-' + e.target.value)}
      >
        {options(31)}
      </select>
      <select
        aria-label={label + ' какого месяца'}
        value={month}
        onChange={(e) => change(e.target.value + '-' + day)}
      >
        {options(12)}
      </select>
    </div>
  );
}

function Events({ site, change, snapshot }) {
  const current = site.events.find((e) => e.id === snapshot.current)?.title || 'Обычное оформление';
  return (
    <>
      <section>
        <h2>Оформление первого экрана</h2>
        <p>
          Сейчас на сайте <strong>{current}</strong>. Сегодня {snapshot.today} в Красноярске.
        </p>
        <label>
          Режим показа
          <select value={site.mode} onChange={(e) => change('mode', e.target.value)}>
            <option value="auto">По расписанию</option>
            <option value="plain">Без праздников</option>
            {site.events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
        <p>
          {site.mode === 'auto'
            ? 'События повторяются каждый год. Даты начала и окончания входят в период показа.'
            : 'Ручной режим действует, пока вы не вернёте показ по расписанию.'}
        </p>
      </section>
      <section>
        <h2>Расписание</h2>
        <p>Укажите день и месяц. Включённые события не должны пересекаться.</p>
        {site.events.map((event) => {
          const edit = (patch) =>
            change(
              'events',
              site.events.map((e) => (e === event ? { ...e, ...patch } : e)),
            );
          return (
            <fieldset key={event.id}>
              <legend>{event.title}</legend>
              <div className="dates">
                <Day label="С" value={event.start} change={(start) => edit({ start })} />
                <Day label="По" value={event.end} change={(end) => edit({ end })} />
                <label>
                  <input
                    type="checkbox"
                    checked={event.enabled}
                    onChange={(e) => edit({ enabled: e.target.checked })}
                  />
                  Включено
                </label>
              </div>
            </fieldset>
          );
        })}
      </section>
    </>
  );
}

function Panel({ snapshot, setSnapshot }) {
  const [tab, setTab] = useState('leads');
  const [site, setSite] = useState(snapshot.site);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const dirty = site !== snapshot.site;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  function change(key, value) {
    setSite({ ...site, [key]: value });
    setNotice('');
    setError('');
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await api('site', 'PUT', { site, version: snapshot.version });
      setSnapshot(saved);
      setSite(saved.site);
      setNotice('Изменения сохранены');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function navigate(key) {
    if (key === tab || busy || (dirty && !confirm('Отменить несохранённые изменения?'))) return;
    if (key === 'logout') {
      try {
        await api('logout', 'POST', {});
        setSnapshot(null);
      } catch (err) {
        setError(err.message);
      }
      return;
    }
    setSite(snapshot.site);
    setTab(key);
    setError('');
    setNotice('');
    window.scrollTo(0, 0);
  }
  return (
    <div className="panel">
      <aside>
        {logo}
        <nav aria-label="Управление">
          {Object.entries(menu).map(([key, title]) => (
            <button key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => navigate(key)}>
              {title}
            </button>
          ))}
        </nav>
        <button onClick={() => navigate('logout')}>Выйти</button>
      </aside>
      <main>
        <header>
          <h1>{menu[tab]}</h1>
          <a href="/" target="_blank" rel="noopener">
            Открыть сайт ↗
          </a>
        </header>
        {tab === 'leads' ? (
          <>
            {error && <p role="alert">{error}</p>}
            <Leads />
          </>
        ) : (
          <form onSubmit={save}>
            <fieldset disabled={busy}>
              {tab === 'events' ? (
                <Events site={site} change={change} snapshot={snapshot} />
              ) : (
                groups[tab].map((key) => (
                  <Fields key={key} group={key} values={site[key]} change={(value) => change(key, value)} />
                ))
              )}
            </fieldset>
            <div className="save">
              {error ? (
                <span role="alert">{error}</span>
              ) : (
                <span role="status">{dirty ? 'Есть изменения' : notice}</span>
              )}
              <button className="primary" disabled={busy || !dirty}>
                {busy ? 'Сохраняем…' : 'Сохранить'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

function App() {
  const [snapshot, setSnapshot] = useState();
  useEffect(() => {
    const reset = () => setSnapshot(null);
    window.addEventListener('session-end', reset);
    api('session')
      .then((result) => (result.active ? api('site') : null))
      .then(setSnapshot)
      .catch(reset);
    return () => window.removeEventListener('session-end', reset);
  }, []);
  return snapshot === undefined ? null : snapshot ? (
    <Panel snapshot={snapshot} setSnapshot={setSnapshot} />
  ) : (
    <Login onLogin={setSnapshot} />
  );
}
createRoot(document.getElementById('app')).render(<App />);
