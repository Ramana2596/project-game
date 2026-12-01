
// Component Name : useFinIS
// Module         : FinIS (Income Statement)
// Purpose        : Fetch complete statement data and manage periods, filters, KPIs and export

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useUser } from "../../../core/access/userContext";
import { getIncomeStatementInfo } from "../services/finISService";
import { fetchIncomeStatementMock } from "../services/finISMock";
import { exportIncomeStatementCsv } from "../utils/finISExportCsv";
import {
    FIXED_COLUMNS,
    LINE_GROUPS,
    SUBTOTAL_LINES,
    RATIO_LINES,
    DEFAULT_DENSITY,
    USE_MOCK_DATA,
    LINE_CHILDREN,
} from "../constants/finISConstants";

const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const KPI_DEFINITIONS = [
    { key: "grossProfitPct", label: "Gross Profit %", lineNo: 3 },
    { key: "manufacturingOverheadsPct", label: "Manufacturing Overheads %", lineNo: 13 },
    { key: "administrativeOverheadsPct", label: "Administrative Overheads %", lineNo: 23 },
    { key: "profitBeforeInterestTaxPct", label: "Profit Before Interest & Tax %", lineNo: 25 },
    { key: "financeCostPct", label: "Finance Cost %", lineNo: 26 },
    { key: "netProfitPct", label: "Net Profit %", lineNo: 30, isRatio: true },
];

// Convert period label to date-picker month.
const toPickerMonth = (period) => {
    if (!period) return null;

    const value = String(period).trim();

    if (/^\d{4}-\d{2}$/.test(value)) return value;

    const [abbr, year] = value.split("-");
    const month = MONTHS.findIndex(
        (item) => item.toLowerCase() === abbr?.toLowerCase()
    ) + 1;

    return month && /^\d{4}$/.test(year)
        ? `${year}-${String(month).padStart(2, "0")}`
        : null;
};

const toNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
};

const calculateRatio = (value, revenue) => {
    const revenueValue = toNumber(revenue);

    if (revenueValue === 0) return null;

    return (toNumber(value) / revenueValue) * 100;
};

const calculateChange = (currentValue, firstValue) => {
    if (currentValue === null || firstValue === null) return null;

    const base = Math.abs(firstValue);

    if (base === 0) return null;

    return ((currentValue - firstValue) / base) * 100;
};

export const useFinIS = () => {
    const { userInfo } = useUser();
    const { gameId, gameBatch, gameTeam } = userInfo || {};

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    const [density, setDensity] = useState(DEFAULT_DENSITY);
    const [activeGroup, setActiveGroup] = useState("all");
    const [productionMonth, setProductionMonth] = useState(null);
    const [expandedLines, setExpandedLines] = useState(new Set());

    const latestRequest = useRef(0);

    // Fetch the complete Income Statement for the current session.
    const loadIncomeStatement = useCallback(async () => {
        if (!USE_MOCK_DATA && (!gameId || !gameBatch || !gameTeam)) {
            setRows([]);
            setError("Game, batch or team context is missing.");
            setLoading(false);
            return;
        }

        const requestId = ++latestRequest.current;

        setLoading(true);
        setError(null);

        try {
            let data;

            if (USE_MOCK_DATA) {
                data = await fetchIncomeStatementMock();
            } else {
                const response = await getIncomeStatementInfo({
                    gameId,
                    gameBatch,
                    gameTeam,
                });

                const {
                    success,
                    message,
                    data: responseRows,
                } = response?.data || {};

                if (!success) {
                    throw new Error(
                        message || "Income Statement could not be generated."
                    );
                }

                data = responseRows || [];
            }

            if (requestId !== latestRequest.current) return;

            setRows(data);
            setProductionMonth(null);
            setExpandedLines(new Set());
        } catch (err) {
            if (requestId !== latestRequest.current) return;

            console.error("getIncomeStatementInfo failed:", err);

            setError(
                err?.response?.status === 400
                    ? err.response.data
                    : err?.message || "Unable to load the Income Statement."
            );

            setRows([]);
            setExpandedLines(new Set());
        } finally {
            if (requestId === latestRequest.current) {
                setLoading(false);
            }
        }
    }, [gameId, gameBatch, gameTeam]);

    // Load only when the game session changes.
    useEffect(() => {
        loadIncomeStatement();

        return () => {
            latestRequest.current += 1;
        };
    }, [loadIncomeStatement]);

    // Identify and chronologically sort all available periods.
    const periods = useMemo(() => {
        if (!rows.length) return [];

        return Object.keys(rows[0])
            .filter((column) => !FIXED_COLUMNS.includes(column))
            .sort((a, b) =>
                (toPickerMonth(a) || "").localeCompare(
                    toPickerMonth(b) || ""
                )
            );
    }, [rows]);

    // Complete date-picker range.
    const monthBounds = useMemo(() => {
        const months = periods.map(toPickerMonth).filter(Boolean);

        return {
            minMonth: months[0] || "",
            maxMonth: months[months.length - 1] || "",
        };
    }, [periods]);

    // Apply the selected reporting month locally.
    const selectedPeriods = useMemo(() => {
        const selectedMonth = toPickerMonth(productionMonth);

        return selectedMonth
            ? periods.filter((period) => {
                const periodMonth = toPickerMonth(period);
                return periodMonth && periodMonth <= selectedMonth;
            })
            : periods;
    }, [periods, productionMonth]);

    // Identify periods containing statement data.
    const populatedPeriods = useMemo(
        () => selectedPeriods.filter((period) =>
            rows.some((row) =>
                row[period] !== null &&
                row[period] !== undefined &&
                row[period] !== ""
            )
        ),
        [rows, selectedPeriods]
    );

    // Periods displayed in the table.
    const visiblePeriods = populatedPeriods.length
        ? populatedPeriods
        : selectedPeriods;

    // Latest populated period within the selected range.
    const latestPeriod = populatedPeriods.length
        ? populatedPeriods[populatedPeriods.length - 1]
        : selectedPeriods[selectedPeriods.length - 1] || null;

    // First period within the selected range for KPI comparison.
    const firstPeriod = populatedPeriods[0] || selectedPeriods[0] || null;

    // Apply search and statement group filters.
    const filteredRows = useMemo(() => {
        return rows.filter((row) => {
            const details = String(row.Details || "").toLowerCase();
            const matchesSearch = details.includes(search.toLowerCase());

            if (!matchesSearch) return false;

            if (activeGroup === "all") return true;

            const group = LINE_GROUPS.find(
                (item) => item.key === activeGroup
            );

            return group
                ? Number(row.Line_No) >= group.start &&
                  Number(row.Line_No) <= group.end
                : true;
        });
    }, [rows, search, activeGroup]);

    // Prepare compact tree rows.
    const treeRows = useMemo(() => {
        if (!filteredRows.length) return [];

        const rowMap = new Map(
            filteredRows.map((row) => [Number(row.Line_No), row])
        );

        const childLines = new Set(
            Object.values(LINE_CHILDREN).flat()
        );

        const roots = filteredRows.filter(
            (row) => !childLines.has(Number(row.Line_No))
        );

        const result = [];

        const addNode = (row, depth = 0) => {
            const lineNo = Number(row.Line_No);

            const children = (LINE_CHILDREN[lineNo] || [])
                .map((childLine) => rowMap.get(childLine))
                .filter(Boolean);

            const isExpanded = expandedLines.has(lineNo);

            result.push({
                ...row,
                lineNo,
                depth,
                hasChildren: children.length > 0,
                isExpanded,
            });

            if (isExpanded) {
                children.forEach((child) => addNode(child, depth + 1));
            }
        };

        roots.forEach((root) => addNode(root));

        return result;
    }, [filteredRows, expandedLines]);

    // Detailed view displays all filtered rows.
    const displayRows = useMemo(
        () => density === "compact"
            ? treeRows
            : filteredRows.map((row) => ({
                ...row,
                lineNo: Number(row.Line_No),
                depth: 0,
                hasChildren: false,
                isExpanded: false,
            })),
        [density, treeRows, filteredRows]
    );

    // Expand or collapse a statement line.
    const toggleLine = useCallback((lineNo) => {
        setExpandedLines((current) => {
            const next = new Set(current);

            if (next.has(Number(lineNo))) {
                next.delete(Number(lineNo));
            } else {
                next.add(Number(lineNo));
            }

            return next;
        });
    }, []);

    // Calculate KPIs using the selected reporting range.
    const kpis = useMemo(() => {
        if (!rows.length || !firstPeriod || !latestPeriod) return [];

        const rowByLine = new Map(
            rows.map((row) => [Number(row.Line_No), row])
        );

        const getLineValue = (lineNo, period) => {
            const row = rowByLine.get(lineNo);
            return row ? toNumber(row[period]) : 0;
        };

        const calculatePnl = (period) => {
            const revenue = getLineValue(1, period);
            const cogs = getLineValue(2, period);
            const grossProfit = revenue - cogs;

            const manufacturingOverheads = Array.from(
                { length: 9 },
                (_, index) => getLineValue(index + 4, period)
            ).reduce((total, value) => total + value, 0);

            const profitAfterMoq =
                grossProfit - manufacturingOverheads;

            const administrativeOverheads =
                getLineValue(23, period) +
                getLineValue(24, period);

            const pbit = profitAfterMoq - administrativeOverheads;
            const financeCost = getLineValue(26, period);
            const pbt = pbit - financeCost;
            const corporateTax = getLineValue(28, period);
            const netProfit = pbt - corporateTax;

            return {
                revenue,
                grossProfit,
                manufacturingOverheads,
                administrativeOverheads,
                pbit,
                financeCost,
                netProfit,
            };
        };

        const latestPnl = calculatePnl(latestPeriod);
        const firstPnl = calculatePnl(firstPeriod);

        const latestValues = {
            grossProfitPct: calculateRatio(
                latestPnl.grossProfit, latestPnl.revenue
            ),
            manufacturingOverheadsPct: calculateRatio(
                latestPnl.manufacturingOverheads, latestPnl.revenue
            ),
            administrativeOverheadsPct: calculateRatio(
                latestPnl.administrativeOverheads, latestPnl.revenue
            ),
            profitBeforeInterestTaxPct: calculateRatio(
                latestPnl.pbit, latestPnl.revenue
            ),
            financeCostPct: calculateRatio(
                latestPnl.financeCost, latestPnl.revenue
            ),
            netProfitPct: calculateRatio(
                latestPnl.netProfit, latestPnl.revenue
            ),
        };

        const firstValues = {
            grossProfitPct: calculateRatio(
                firstPnl.grossProfit, firstPnl.revenue
            ),
            manufacturingOverheadsPct: calculateRatio(
                firstPnl.manufacturingOverheads, firstPnl.revenue
            ),
            administrativeOverheadsPct: calculateRatio(
                firstPnl.administrativeOverheads, firstPnl.revenue
            ),
            profitBeforeInterestTaxPct: calculateRatio(
                firstPnl.pbit, firstPnl.revenue
            ),
            financeCostPct: calculateRatio(
                firstPnl.financeCost, firstPnl.revenue
            ),
            netProfitPct: calculateRatio(
                firstPnl.netProfit, firstPnl.revenue
            ),
        };

        return KPI_DEFINITIONS.map((definition) => {
            const latestValue = latestValues[definition.key];
            const firstValue = firstValues[definition.key];

            return {
                ...definition,
                value: latestValue,
                firstValue,
                change: calculateChange(latestValue, firstValue),
                period: latestPeriod,
            };
        });
    }, [rows, firstPeriod, latestPeriod]);

    const isSubtotalLine = useCallback(
        (lineNo) => SUBTOTAL_LINES.has(Number(lineNo)),
        []
    );

    const isRatioLine = useCallback(
        (lineNo) => RATIO_LINES.has(Number(lineNo)),
        []
    );

    // Export the currently displayed reporting periods.
    const exportCsv = useCallback(() => {
        exportIncomeStatementCsv({
            rows: filteredRows,
            periods: visiblePeriods,
            gameTeam,
        });
    }, [filteredRows, visiblePeriods, gameTeam]);

    return {
        rows,
        filteredRows,
        displayRows,
        periods,
        visiblePeriods,
        firstPeriod,
        latestPeriod,
        minMonth: monthBounds.minMonth,
        maxMonth: monthBounds.maxMonth,
        kpis,
        groups: LINE_GROUPS,
        loading,
        error,
        search,
        setSearch,
        density,
        setDensity,
        activeGroup,
        setActiveGroup,
        productionMonth,
        setProductionMonth,
        expandedLines,
        isTree: density === "compact",
        toggleLine,
        isSubtotalLine,
        isRatioLine,
        exportCsv,
        reload: loadIncomeStatement,
    };
};

export default useFinIS;
