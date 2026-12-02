
// Utility: arRatios
// Module: AnnualReport
// Purpose: Calculate financial ratios from normalized Annual Report data
// Author/Version: OpsMgt UX Lab / v1.1
// AI Tags: annual-report, ratios, profitability, returns, liquidity, leverage

// Convert a value to a finite number without converting missing values to zero.
const toNumberOrNull = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

// Safely divide two numeric values.
const safeDivide = (numerator, denominator) => {
  const n = toNumberOrNull(numerator);
  const d = toNumberOrNull(denominator);

  if (n === null || d === null || d === 0) {
    return null;
  }

  return n / d;
};

// Convert a ratio to percentage form.
const percent = (numerator, denominator) => {
  const value = safeDivide(numerator, denominator);

  return value === null ? null : value * 100;
};

// Calculate an average balance when a previous period exists.
const average = (
  current,
  previous,
  hasPreviousPeriod = false
) => {
  const currentValue = toNumberOrNull(current);

  if (currentValue === null) {
    return null;
  }

  if (!hasPreviousPeriod) {
    return currentValue;
  }

  const previousValue = toNumberOrNull(previous);

  if (previousValue === null) {
    return null;
  }

  return (currentValue + previousValue) / 2;
};

// Determine the number of days represented by the reporting period.
const getDaysInPeriod = (period) => {
  if (!period) {
    return 30;
  }

  const date = new Date(period);

  if (Number.isNaN(date.getTime())) {
    return 30;
  }

  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate();
};

// Calculate percentage growth between two periods.
const calculateGrowth = (current, previous) => {
  const currentValue = toNumberOrNull(current);
  const previousValue = toNumberOrNull(previous);

  if (
    currentValue === null ||
    previousValue === null ||
    previousValue === 0
  ) {
    return null;
  }

  return percent(
    currentValue - previousValue,
    previousValue
  );
};

// Calculate return on average equity.
const calculateROE = (current, previous) => {
  const averageEquity = average(
    current.finBS?.equity,
    previous?.finBS?.equity,
    Boolean(previous)
  );

  return percent(
    current.finIS?.profitAfterTax,
    averageEquity
  );
};

// Calculate return on average assets.
const calculateROA = (current, previous) => {
  const averageAssets = average(
    current.finBS?.totalAssets,
    previous?.finBS?.totalAssets,
    Boolean(previous)
  );

  return percent(
    current.finIS?.profitAfterTax,
    averageAssets
  );
};

// Calculate asset turnover.
const calculateAssetTurnover = (
  current,
  previous
) => {
  const averageAssets = average(
    current.finBS?.totalAssets,
    previous?.finBS?.totalAssets,
    Boolean(previous)
  );

  return safeDivide(
    current.finIS?.revenue,
    averageAssets
  );
};

// Calculate receivable days.
const calculateReceivableDays = (
  current,
  previous
) => {
  const averageReceivable = average(
    current.finBS?.accountsReceivable,
    previous?.finBS?.accountsReceivable,
    Boolean(previous)
  );

  const revenue = toNumberOrNull(
    current.finIS?.revenue
  );

  if (averageReceivable === null || revenue === null) {
    return null;
  }

  const days = getDaysInPeriod(current.period);
  const ratio = safeDivide(
    averageReceivable,
    revenue
  );

  return ratio === null ? null : ratio * days;
};

// Calculate inventory days.
const calculateInventoryDays = (
  current,
  previous
) => {
  const averageInventory = average(
    current.finBS?.totalInventory,
    previous?.finBS?.totalInventory,
    Boolean(previous)
  );

  const cogs = toNumberOrNull(
    current.finIS?.cogs
  );

  if (averageInventory === null || cogs === null) {
    return null;
  }

  const days = getDaysInPeriod(current.period);
  const ratio = safeDivide(
    averageInventory,
    cogs
  );

  return ratio === null ? null : ratio * days;
};

// Calculate payable days.
const calculatePayableDays = (
  current,
  previous
) => {
  const averagePayable = average(
    current.finBS?.accountsPayable,
    previous?.finBS?.accountsPayable,
    Boolean(previous)
  );

  const cogs = toNumberOrNull(
    current.finIS?.cogs
  );

  if (averagePayable === null || cogs === null) {
    return null;
  }

  const days = getDaysInPeriod(current.period);
  const ratio = safeDivide(
    averagePayable,
    cogs
  );

  return ratio === null ? null : ratio * days;
};

// Calculate interest coverage.
const calculateInterestCoverage = (current) => {
  return safeDivide(
    current.finIS?.ebit,
    current.finIS?.financeCost
  );
};

// Calculate total debt using the existing Annual Report convention.
const calculateTotalDebt = (finBS = {}) => {
  const longTermLoan = toNumberOrNull(
    finBS.longTermLoan
  );
  const securedLoan = toNumberOrNull(
    finBS.securedLoan
  );
  const bankCredit = toNumberOrNull(
    finBS.bankCredit
  );
  const unsecuredLoan = toNumberOrNull(
    finBS.unsecuredLoan
  );

  if (
    longTermLoan === null ||
    securedLoan === null ||
    bankCredit === null ||
    unsecuredLoan === null
  ) {
    return null;
  }

  return (
    longTermLoan +
    securedLoan +
    bankCredit +
    unsecuredLoan
  );
};

// Calculate macro cash-flow ratios.
const calculateCashFlowRatios = (current) => {
  const operatingCashFlow = toNumberOrNull(
    current.finCF?.operatingCashFlow
  );

  // Free Cash Flow remains unavailable until its formula is defined.
  const freeCashFlow = toNumberOrNull(
    current.finCF?.freeCashFlow
  );

  return {
    operatingCashFlow,
    freeCashFlow,

    cashFlowMargin: percent(
      operatingCashFlow,
      current.finIS?.revenue
    ),

    ocfPat: safeDivide(
      operatingCashFlow,
      current.finIS?.profitAfterTax
    ),

    fcfMargin: percent(
      freeCashFlow,
      current.finIS?.revenue
    ),
  };
};

// Calculate the complete Annual Report ratio set.
export const calculateRatios = (
  current,
  previous = null
) => {
  const revenue = current.finIS?.revenue;
  const previousRevenue = previous?.finIS?.revenue;

  const grossProfit = current.finIS?.grossProfit;
  const ebit = current.finIS?.ebit;
  const profitAfterTax = current.finIS?.profitAfterTax;

  const currentAssets = current.finBS?.currentAssets;
  const currentLiabilities = current.finBS?.currentLiability;

  const equity = current.finBS?.equity;
  const totalDebt = calculateTotalDebt(current.finBS);

  const receivableDays = calculateReceivableDays(
    current,
    previous
  );

  const inventoryDays = calculateInventoryDays(
    current,
    previous
  );

  const payableDays = calculatePayableDays(
    current,
    previous
  );

  const cashFlowRatios = calculateCashFlowRatios(current);

  return {
    revenueGrowth: calculateGrowth(
      revenue,
      previousRevenue
    ),

    profitGrowth: calculateGrowth(
      profitAfterTax,
      previous?.finIS?.profitAfterTax
    ),

    grossMargin: percent(
      grossProfit,
      revenue
    ),

    ebitMargin: percent(
      ebit,
      revenue
    ),

    netMargin: percent(
      profitAfterTax,
      revenue
    ),

    roe: calculateROE(
      current,
      previous
    ),

    roa: calculateROA(
      current,
      previous
    ),

    assetTurnover: calculateAssetTurnover(
      current,
      previous
    ),

    currentRatio: safeDivide(
      currentAssets,
      currentLiabilities
    ),

    debtEquity: safeDivide(
      totalDebt,
      equity
    ),

    receivableDays,
    inventoryDays,
    payableDays,

    cashConversionCycle:
      receivableDays === null ||
      inventoryDays === null ||
      payableDays === null
        ? null
        : receivableDays +
          inventoryDays -
          payableDays,

    interestCoverage: calculateInterestCoverage(current),

    ...cashFlowRatios,
  };
};

// Calculate ratios across all reporting periods.
export const calculateRatioSeries = (
  data = []
) =>
  data.map((current, index) => ({
    period: current.period,
    previousPeriod: current.previousPeriod || null,
    ratios: calculateRatios(
      current,
      data[index - 1] || null
    ),
  }));

// Calculate the latest reporting-period ratios.
export const calculateLatestRatios = (
  data = []
) => {
  if (!data.length) {
    return null;
  }

  const index = data.length - 1;
  const current = data[index];

  return {
    period: current.period,
    ratios: calculateRatios(
      current,
      data[index - 1] || null
    ),
  };
};

// Extract one ratio from the complete ratio series.
export const getRatioValue = (
  ratioSeries = [],
  ratioId
) =>
  ratioSeries.map((item) => ({
    period: item.period,
    value: item.ratios?.[ratioId] ?? null,
  }));

// Calculate absolute ratio movement.
export const calculateRatioChange = (
  currentValue,
  previousValue
) => {
  const current = toNumberOrNull(currentValue);
  const previous = toNumberOrNull(previousValue);

  if (current === null || previous === null) {
    return null;
  }

  return current - previous;
};

// Calculate percentage ratio movement.
export const calculateRatioChangePercent = (
  currentValue,
  previousValue
) => {
  const current = toNumberOrNull(currentValue);
  const previous = toNumberOrNull(previousValue);

  if (
    current === null ||
    previous === null ||
    previous === 0
  ) {
    return null;
  }

  return (
    ((current - previous) / Math.abs(previous)) *
    100
  );
};

// Map ratio movement to improving, declining or stable direction.
export const getDirection = (change, inverse = false) => {
  const value = toNumberOrNull(change);

  if (value === null || value === 0) {
    return "stable";
  }

  const isPositive = value > 0;

  if (inverse) {
    return isPositive ? "declining" : "improving";
  }

  return isPositive ? "improving" : "declining";
};

export { safeDivide, percent };

export default {
  calculateRatios,
  calculateRatioSeries,
  calculateLatestRatios,
  getRatioValue,
  calculateRatioChange,
  calculateRatioChangePercent,
  getDirection,
};
