import { useState } from 'react';
import { content, theme, template } from './content.js';

export function Holiday() {
  const [paused, setPaused] = useState(false);
  const title = template ? '@@holiday@@' : content.events.find((e) => e.id === theme)?.title || '';
  return (
    <>
      <div className="occasion">
        <span>{title}</span>
      </div>
      <div aria-hidden="true" className={'snow' + (paused ? ' paused' : '')}>
        {Array.from({ length: 28 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <button
        className="snow-switch"
        type="button"
        aria-label={paused ? 'Включить снег' : 'Приостановить снег'}
        onClick={() => setPaused(!paused)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={paused ? 'M6 4v16l13-8Z' : 'M6 5h4v14H6zM14 5h4v14h-4z'} />
        </svg>
      </button>
    </>
  );
}
