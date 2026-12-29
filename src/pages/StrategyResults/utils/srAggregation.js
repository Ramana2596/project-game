// Utility: srAggregation
// Module: StrategyResults
// Purpose: prepare strategy cards and overview totals
// Author/Version: OpsMgt UX Lab / v2.1
// AI Tags: strategy, results, aggregation, overview

export const listSetNos = (rowLists) =>
  [...new Set(
    rowLists
      .flat()
      .map((row) => row.setNo)
      .filter((value) => value !== null && value !== undefined)
  )].sort((a, b) => Number(b) - Number(a));

const sumOf = (rows, key) =>
  rows.reduce((total, row) => {
    if (row[key] === null || row[key] === undefined) return total;
    return total + Number(row[key]);
  }, 0);

const avgOf = (rows, key) => {
  const values = rows
    .filter((row) => row[key] !== null && row[key] !== undefined)
    .map((row) => Number(row[key]));

  return values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : null;
};

const sumByCurrency = (rows, currencyKey, amountKey) =>
  rows.reduce((result, row) => {
    if (row[amountKey] === null || row[amountKey] === undefined) {
      return result;
    }

    const currency = row[currencyKey] || "—";

    return {
      ...result,
      [currency]: (result[currency] || 0) + Number(row[amountKey]),
    };
  }, {});

const keyOf = (id) => String(id ?? "").trim();

// Handles numbers and text such as "-5%"
const lossOf = (row) => parseFloat(row.loss) || 0;

// Cards: implemented strategies, plus non-implemented ones with a loss impact.
// planRows must be ALL plan rows of the set, not only the selected ones.
export const buildCards = (
  planRows,
  budgetRows,
  demandRows,
  discountRows,
  savingsRows
) => {
  const strategyMap = new Map(
    planRows
      .filter((row) => row.selected || lossOf(row) !== 0)
      .map((row) => [
        keyOf(row.stratId),
        {
          id: row.stratId,
          strategy: row.strategy,
          plan: row,
          selected: row.selected,
          lossPct: lossOf(row),
          budget: [],
          demand: [],
          discount: [],
          savings: [],
        },
      ])
  );

  // Result rows attach to an existing card, never create one
  const attach = (rows, field) =>
    rows.forEach((row) => {
      strategyMap.get(keyOf(row.stratId))?.[field].push(row);
    });

  attach(budgetRows, "budget");
  attach(demandRows, "demand");
  attach(discountRows, "discount");
  attach(savingsRows, "savings");

  return [...strategyMap.values()]
    .map((item) => ({
      id: item.id,
      strategy: item.strategy,
      plan: item.plan,
      selected: item.selected,
      lossPct: item.lossPct,
      nBud: item.budget.length,
      budget: sumByCurrency(item.budget, "cur", "amt"),
      implFrom: item.budget[0]?.implDate,
      nDem: item.demand.length,
      nDisc: item.discount.length,
      nSav: item.savings.length,
      addlDem: sumOf(item.demand, "addlDem"),
      discAmt: sumByCurrency(item.discount, "cur", "discAmt"),
      savAvg: avgOf(item.savings, "savPct"),
    }))
    .sort(
      (a, b) =>
        Number(b.selected) - Number(a.selected) ||
        String(a.id).localeCompare(String(b.id), undefined, { numeric: true })
    );
};

export const buildTotals = (
  cards,
  planRows,
  budgetRows,
  demandRows,
  discountRows,
  savingsRows
) => ({
  nSel: cards.filter((card) => card.selected).length,
  nTotal: planRows.length || cards.length,
  budget: sumByCurrency(budgetRows, "cur", "amt"),
  addlDem: sumOf(demandRows, "addlDem"),
  discAmt: sumByCurrency(discountRows, "cur", "discAmt"),
  savAvg: avgOf(savingsRows, "savPct"),
});