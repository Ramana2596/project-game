
/**
 * Utility: faAggregation
 * Module: FinAnalysis
 * Purpose: Convert FinIS, FinBS and FinCF rows into one analytical model.
 * AI Tags: financial-analysis, aggregation, finBS, finIS, finCF
 */

// PROCESSING STEPS
// 1. Consolidate Financial Data – Retrieve and combine BS, IS and CF data into a unified financial model.
// 2. Calculate Financial Ratios – Apply financial formulas by matching Details fields.
// 3. Generate KPIs and Insights – Derive key performance indicators, trends and financial insights.
// 4. Display Analysis – Present results through KPI cards, charts, trends and insights.

// Track mapping warnings to avoid repeated console messages.
const reportedWarnings = new Set();

// Find a statement row using Details only.
const getRow = (rows = [], detailsName, statement) => {
    if (!rows.length) return null;

    const target = String(detailsName).trim().toLowerCase();

    const matches = rows.filter((row) => {
        const details = String(
            row?.Details ?? row?.details ?? ""
        ).trim().toLowerCase();

        return details === target;
    });

    const warningKey = `${statement}:${target}`;

    if (matches.length === 0) {
        if (!reportedWarnings.has(warningKey)) {
            console.warn(
                `FinAnalysis: Missing ${statement} Details mapping: "${detailsName}".`
            );
            reportedWarnings.add(warningKey);
        }

        return null;
    }

    if (matches.length > 1) {
        if (!reportedWarnings.has(warningKey)) {
            console.warn(
                `FinAnalysis: Duplicate ${statement} Details mapping: "${detailsName}".`
            );
            reportedWarnings.add(warningKey);
        }
    }

    return matches[0];
};

// Read a financial value from normalised values or native SP columns.
const getValue = (row, period) => {
    if (!row || !period) return null;

    const values = row.values || row;

    const key = Object.keys(values).find(
        (item) =>
            String(item).trim().toLowerCase() ===
            String(period).trim().toLowerCase()
    );

    if (key === undefined) return null;

    const value = values[key];

    if (value === null || value === undefined || value === "") {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
};

// Identify period columns from normalised and native statement rows.
const getPeriods = (rows = []) => {
    const metadataColumns = new Set([
        "game_id",
        "game_batch",
        "game_team",
        "line_no",
        "lineno",
        "details",
        "production_month",
        "uom",
        "currency",
    ]);

    return [
        ...new Set(
            rows.flatMap((row) => {
                if (row?.values) {
                    return Object.keys(row.values);
                }

                return Object.keys(row || {}).filter(
                    (key) =>
                        !metadataColumns.has(
                            String(key).trim().toLowerCase()
                        )
                );
            })
        ),
    ];
};

// Build the income statement model for one period.
const buildIncomeStatementModel = (rows = [], period) => {
    const revenue = getRow(rows, "Sales Revenue", "FinIS");
    const cogs = getRow(rows, "Cost of Goods Sold", "FinIS");
    const grossProfit = getRow(rows, "Gross Profit", "FinIS");
    const ebit = getRow(rows, "Profit Before Interest & Tax", "FinIS");
    const financeCost = getRow(rows, "Finance Cost", "FinIS");
    const pbt = getRow(rows, "Profit Before Tax", "FinIS");
    const tax = getRow(rows, "Corporate Tax", "FinIS");
    const netProfit = getRow(rows, "Profit After Tax", "FinIS");

    return {
        revenue: getValue(revenue, period),
        cogs: getValue(cogs, period),
        grossProfit: getValue(grossProfit, period),
        ebit: getValue(ebit, period),
        financeCost: getValue(financeCost, period),
        pbt: getValue(pbt, period),
        tax: getValue(tax, period),
        profitAfterTax: getValue(netProfit, period),
        netProfit: getValue(netProfit, period),

        // Preserve the Sales Revenue currency for financial trend display.
        currency: revenue?.UOM ?? revenue?.uom ?? revenue?.currency ?? "",
    };
};

// Build the balance sheet model for one period.
const buildBalanceSheetModel = (rows = [], period) => {
    const equity = getRow(rows, "Equity", "FinBS");
    const retainedEarning = getRow(rows, "Retained Earning", "FinBS");
    const reserveSurplus = getRow(rows, "Reserve & Surplus", "FinBS");
    const longTermLoan = getRow(rows, "Long Term Loan", "FinBS");
    const shortTermLoan = getRow(rows, "Short Term Loan", "FinBS");
    const securedLoan = getRow(rows, "Secured Loan", "FinBS");
    const bankCredit = getRow(rows, "Bank Credit", "FinBS");
    const unsecuredLoan = getRow(rows, "Unsecured Loan", "FinBS");
    const accountsPayable = getRow(rows, "Ac Payable", "FinBS");
    const currentLiability = getRow(rows, "Current Liability", "FinBS");
    const totalLiability = getRow(rows, "Total Liability", "FinBS");
    const fixedAssets = getRow(rows, "Fixed Assets", "FinBS");
    const cash = getRow(rows, "Cash Balance", "FinBS");
    const rawMaterialInventory = getRow(rows, "Raw Material Inventory", "FinBS");
    const workInProgress = getRow(rows, "Work In Progress", "FinBS");
    const finishedGoodsInventory = getRow(rows, "Finished Goods Inventory", "FinBS");
    const totalInventory = getRow(rows, "Total Inventory", "FinBS");
    const accountsReceivable = getRow(rows, "Ac Receivable", "FinBS");
    const currentAssets = getRow(rows, "Current Asset", "FinBS");
    const totalAssets = getRow(rows, "Total Assets", "FinBS");

    return {
        equity: getValue(equity, period),
        retainedEarning: getValue(retainedEarning, period),
        reserveSurplus: getValue(reserveSurplus, period),
        longTermLoan: getValue(longTermLoan, period),
        shortTermLoan: getValue(shortTermLoan, period),
        securedLoan: getValue(securedLoan, period),
        bankCredit: getValue(bankCredit, period),
        unsecuredLoan: getValue(unsecuredLoan, period),
        accountsPayable: getValue(accountsPayable, period),
        currentLiability: getValue(currentLiability, period),
        fixedAssets: getValue(fixedAssets, period),
        cash: getValue(cash, period),
        rawMaterialInventory: getValue(rawMaterialInventory, period),
        workInProgress: getValue(workInProgress, period),
        finishedGoodsInventory: getValue(finishedGoodsInventory, period),
        totalInventory: getValue(totalInventory, period),
        accountsReceivable: getValue(accountsReceivable, period),
        currentAssets: getValue(currentAssets, period),
        totalLiability: getValue(totalLiability, period),
        totalAssets: getValue(totalAssets, period),
    };
};

// Build the cash flow model for one period.
const buildCashFlowModel = (rows = [], period) => {
    if (!rows.length) {
        return {
            profitBeforeWCChanges: null,
            cashGeneratedInOperations: null,
            workingCapitalAdditions: null,
            workingCapitalDeductions: null,
            cashBeforeExtraordinaryItems: null,
            corporateTax: null,
            extraordinaryItems: null,
            operatingCashFlow: null,
            investingCashFlow: null,
            financingCashFlow: null,
            netCashFlow: null,
            openingCash: null,
            closingCash: null,
            freeCashFlow: null,
        };
    }

    const profitBeforeWCChanges = getRow(
        rows, "Profit before WC Changes", "FinCF"
    );

    const cashGeneratedInOperations = getRow(
        rows, "Cash Generated in Operations", "FinCF"
    );

    const workingCapitalAdditions = getRow(
        rows, "ADD: Working Capital Changes", "FinCF"
    );

    const workingCapitalDeductions = getRow(
        rows, "LESS: Working Capital Changes", "FinCF"
    );

    const cashBeforeExtraordinaryItems = getRow(
        rows, "Cash Before Extra ordinary Items", "FinCF"
    );

    const corporateTax = getRow(
        rows, "LESS: Corporate Tax", "FinCF"
    );

    const extraordinaryItems = getRow(
        rows, "Extra ordinary Items", "FinCF"
    );

    const operatingCashFlow = getRow(
        rows, "Net Cash Flow from Operation", "FinCF"
    );

    const investingCashFlow = getRow(
        rows, "Net Cash Inflow from Investing Activities", "FinCF"
    );

    const financingCashFlow = getRow(
        rows, "Net Cash Inflow from Financing Activities", "FinCF"
    );

    const netCashFlow = getRow(
        rows, "Net Cash Flow from Operation,Investing & Financing", "FinCF"
    );

    const openingCash = getRow(
        rows, "Cash Balance at the beginning of the period", "FinCF"
    );

    const closingCash = getRow(
        rows, "Cash Balance at the End of the period", "FinCF"
    );

    return {
        profitBeforeWCChanges: getValue(profitBeforeWCChanges, period),
        cashGeneratedInOperations: getValue(cashGeneratedInOperations, period),
        workingCapitalAdditions: getValue(workingCapitalAdditions, period),
        workingCapitalDeductions: getValue(workingCapitalDeductions, period),
        cashBeforeExtraordinaryItems: getValue(cashBeforeExtraordinaryItems, period),
        corporateTax: getValue(corporateTax, period),
        extraordinaryItems: getValue(extraordinaryItems, period),
        operatingCashFlow: getValue(operatingCashFlow, period),
        investingCashFlow: getValue(investingCashFlow, period),
        financingCashFlow: getValue(financingCashFlow, period),
        netCashFlow: getValue(netCashFlow, period),
        openingCash: getValue(openingCash, period),
        closingCash: getValue(closingCash, period),
        freeCashFlow: null,
    };
};

// Convert a reporting period into a sortable date.
const toPeriodDate = (value) => {
    if (!value) return null;

    const periodText = String(value).trim();
    const match = periodText.match(/^([A-Za-z]{3})[-/](\d{4})$/);

    if (match) {
        const monthIndex = [
            "jan", "feb", "mar", "apr",
            "may", "jun", "jul", "aug",
            "sep", "oct", "nov", "dec",
        ].indexOf(match[1].toLowerCase());

        if (monthIndex >= 0) {
            return new Date(
                Number(match[2]),
                monthIndex,
                1
            );
        }
    }

    const date = new Date(periodText);

    return Number.isNaN(date.getTime()) ? null : date;
};

// Combine all financial statements into one period-based analytical model.
export const buildAnnualData = (
    finISRows = [],
    finBSRows = [],
    finCFRows = []
) => {
    const periods = [
        ...new Set([
            ...getPeriods(finISRows),
            ...getPeriods(finBSRows),
            ...getPeriods(finCFRows),
        ]),
    ].sort((a, b) => {
        const dateA = toPeriodDate(a);
        const dateB = toPeriodDate(b);

        if (dateA && dateB) {
            return dateA - dateB;
        }

        return String(a).localeCompare(String(b));
    });

    return periods.map((period, index) => ({
        period,
        previousPeriod: index > 0 ? periods[index - 1] : null,

        finIS: buildIncomeStatementModel(finISRows, period),
        finBS: buildBalanceSheetModel(finBSRows, period),
        finCF: buildCashFlowModel(finCFRows, period),
    }));
};

// Return the latest analytical reporting period.
export const getLatestAnnualData = (annualData = []) =>
    annualData.length
        ? annualData[annualData.length - 1]
        : null;

// Return the previous analytical reporting period.
export const getPreviousAnnualData = (annualData = []) =>
    annualData.length > 1
        ? annualData[annualData.length - 2]
        : null;

export default {
    buildAnnualData,
    getLatestAnnualData,
    getPreviousAnnualData,
};
