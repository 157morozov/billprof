export const regimes = [
  ['usn', 'УСН'],
  ['general', 'ОСНО'],
  ['ausn', 'АУСН'],
  ['patent', 'Патент'],
  ['unknown', 'Пока не знаю'],
];

const activeAusnBase = 1000;
const ausnOperationRate = 25;

const tariffs = {
  llc: {
    zero: { usn: 3500, general: 4500, ausn: 1000 },
    active: { usn: 5000, general: 6000, ausn: activeAusnBase },
  },
  ip: {
    zero: { usn: 1500, general: 2500, patent: 2000 },
    active: { usn: 3500, general: 4000, ausn: activeAusnBase, patent: null },
  },
};

// «Лист1», K17:L27. The rate in a band applies to each operation.
export const operationBands = [
  { key: '10', min: 0, max: 10, rate: 210 },
  { key: '20', min: 11, max: 20, rate: 205 },
  { key: '30', min: 21, max: 30, rate: 202 },
  { key: '40', min: 31, max: 40, rate: 198 },
  { key: '50', min: 41, max: 50, rate: 195 },
  { key: '60', min: 51, max: 60, rate: 191 },
  { key: '70', min: 61, max: 70, rate: 184 },
  { key: '80', min: 71, max: 80, rate: 180 },
  { key: '90', min: 81, max: 90, rate: 176 },
  { key: '100', min: 91, max: 100, rate: 170 },
];

export const statisticsReportRate = 500;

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
  if (!Number.isSafeInteger(headcount) || headcount < 0) return null;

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
  const employeeRate = regime === 'ausn' ? 1000 : 1500;
  const operationRate = band ? (regime === 'ausn' ? ausnOperationRate : band.rate) : null;
  const subtotal = base + headcount * employeeRate;
  const estimate = subtotal + (band ? band.min * operationRate : 0);
  const estimateMax = subtotal + (band ? band.max * operationRate : 0);
  if (!Number.isSafeInteger(estimateMax)) return null;
  return { ...quote, estimate, estimateMax, operationRate };
}
