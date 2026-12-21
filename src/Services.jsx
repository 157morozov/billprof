import { useEffect, useRef } from 'react';
import { content } from './content.js';

const icons = [
  <>
    <use href="#i-ledger" />
    <path className="page-turn" d="M8 4h10q1 0 1 1v14q0 1-1 1H8Z" />
  </>,
  <>
    <use href="#i-file" />
    <path className="file-check" d="m8.5 14 2.4 2.4 4.8-5" />
  </>,
  <>
    <use href="#i-calc" />
    {[9, 15].map(x => <circle key={x} cx={x} cy="11.5" className="key" r="1.7" />)}
  </>,
  <>
    <use href="#i-chat" />
    {[8, 12, 16].map(x => <circle className="dot" key={x} cx={x} cy="11.5" r="1.12" />)}
  </>,
];

export function Services() {
  const grid = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('playing', entry.isIntersecting);
      }
    }, { rootMargin: '-68px 0px -8% 0px' });
    observer.observe(grid.current);
    return () => observer.disconnect();
  }, []);

  const { services } = content;
  return (
    <section className="services wrap" id="services" aria-labelledby="services-title">
      <h2 className="section-head" id="services-title">{services.heading}</h2>
      <div className="service-grid" ref={grid}>
        {icons.map((icon, i) => (
          <article className="service" key={i}>
            <span className="icon-tile" aria-hidden="true">
              <svg viewBox="0 0 24 24">{icon}</svg>
            </span>
            <h3>{services['title' + (i + 1)]}</h3>
            <p>{services['body' + (i + 1)]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
