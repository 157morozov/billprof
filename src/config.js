export default {
  // Confirm these figures before presenting them as the firm's rates.
  demoPrices: true,
  maxUrl: '',
  consentVersion: '2026-11-26-preview',
  leadEndpoint: '/api/leads',
  // Minimums for the options that need an individual estimate.
  minimumRates: { regime: 0, operations: 3800, employees: 4800 },
  prices: {
    entity: { ip: 3900, llc: 6900 },
    regime: { usnIncome: 0, usnNet: 1700, general: 3900, patent: 0 },
    operations: { small: 0, medium: 1800, large: 3800 },
    employees: { 0: 0, 1: 2000, 2: 4800 },
  },
};
