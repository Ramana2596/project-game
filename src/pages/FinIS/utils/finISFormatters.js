
// Component Name : finISFormatters
// Module         : FinIS (Income Statement)
// Purpose        : Presentation-only number and month formatting helpers


// Function: format a currency amount with commas and 2 decimals
export const formatAmount = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";

    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

// Function: format a ratio value as a percentage string
export const formatRatio = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
    return `${Number(value).toFixed(2)}%`;
};

// Function: format a YYYY-MM period as "Feb 2026"
export const formatMonthLabel = (month) => {
    if (!month) return "All periods";

    const [year, monthNumber] = String(month).split("-");

    if (!year || !monthNumber) return month;

    return new Date(
        Number(year),
        Number(monthNumber) - 1,
        1
    ).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
    });
};

// Function: pick the right formatter for a given line based on ratio membership
export const formatLineValue = (value, isRatio) =>
    isRatio ? formatRatio(value) : formatAmount(value);
