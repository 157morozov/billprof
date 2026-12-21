import { content, template } from './content.js';
const prices = content.prices;
export const regimes = [
  ['usn', 'УСН'],
  ['general', 'ОСНО'],
  ['ausn', 'АУСН'],
  ['patent', 'Патент'],
  ['unknown', 'Пока не знаю'],
];

const tariffs = {
  llc: {
    zero: { usn: prices.llc_zero_usn, general: prices.llc_zero_general, ausn: prices.llc_zero_ausn },
    active: { usn: prices.llc_active_usn, general: prices.llc_active_general, ausn: prices.ausnBase },
  },
  ip: {
    zero: { usn: prices.ip_zero_usn, general: prices.ip_zero_general, patent: prices.ip_zero_patent },
    active: { usn: prices.ip_active_usn, general: prices.ip_active_general, ausn: prices.ausnBase, patent: null },
  },
};
export const operationBands = Array.from({length:10}, (_, i) => {
  const max = (i+1)*10;
  return {key:String(max), min: i ? max-9 : 0, max, rate:prices['band'+max]};
});
export const statisticsReportRate = template ? '@@prices.statistics@@' : prices.statistics;

function tariffsFor(entity, turnover) {
  if (!Object.hasOwn(tariffs, entity)) return null;
  const byTurnover = tariffs[entity];
  return Object.hasOwn(byTurnover, turnover) ? byTurnover[turnover] : null;
}

export function isAvailableRegime(entity, turnover, regime) {
  const available = tariffsFor(entity, turnover);
  return Boolean(available && (regime === 'unknown' || Object.hasOwn(available, regime)));
}

export function calculateQuote({ entity, turnover, regime, operations, employees }) {
  if (!isAvailableRegime(entity, turnover, regime)) return null;
  const active = turnover === 'active';
  const band = active ? operationBands.find(item => item.key === operations) : null;
  if (active && !band && operations !== 'custom') return null;
  const headcount = active ? employees : 0;
  if (!Number.isSafeInteger(headcount) || headcount < 0 || headcount > 1000000) return null;

  const base = tariffsFor(entity, turnover)[regime];
  const quote = {
    entity,
    turnover,
    regime,
    operations: active ? operations : null,
    employees: headcount,
    period: active ? 'month' : 'quarter',
    estimate: null,
    estimateMax: null,
    operationRate: null,
  };

  if (base == null || (active && operations === 'custom')) return quote;
  const employeeRate = regime === 'ausn' ? prices.ausnEmployee : prices.employee;
  const operationRate = band ? (regime === 'ausn' ? prices.ausnRate : band.rate) : null;
  const subtotal = base + headcount * employeeRate;
  const estimate = subtotal + (band ? band.min * operationRate : 0);
  const estimateMax = subtotal + (band ? band.max * operationRate : 0);
  if (!Number.isSafeInteger(estimateMax)) return null;
  return { ...quote, estimate, estimateMax, operationRate };
}
