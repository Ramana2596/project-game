// File: useFinCF.js
// Module: FinCF
// Purpose: Manage cash-flow data, periods, filters, KPIs and CSV export.

import { useState, useEffect, useMemo, useCallback } from "react";
import { useUser } from "../../../core/access/userContext";
import { getCashFlowStatement } from "../services/cFService";
import { exportCashFlowCsv } from "../utils/finCFExportCsv";
import { getPeriodColumns, toAmount } from "../utils/finCFFormatters";
import {
    CASH_FLOW_SECTIONS,
    DEFAULT_DENSITY,
    DEFAULT_SECTION,
    KPI_DEFINITIONS,
} from "../constants/finCFConstants";

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Convert a date value to the SP period-column label: "2026-03-01" -> "Mar-2026".
const toPeriodLabel = (value) => {
    const [year, month] = String(value).slice(0, 7).split("-");
    const abbr = MONTH_ABBR[Number(month) - 1];
    return abbr && year ? `${abbr}-${year}` : null;
};

// Convert a period label to a month-input value: "Mar-2026" -> "2026-03".
const toMonthValue = (label) => {
    const [abbr, year] = String(label).split("-");
    const m = MONTH_ABBR.indexOf(abbr) + 1;
    return m && year ? `${year}-${String(m).padStart(2, "0")}` : "";
};

// Load statement data and manage the user's reporting context.
export const useFinCF = () => {
    const { userInfo } = useUser();
    const gameId = userInfo?.gameId;
    const gameBatch = userInfo?.gameBatch;
    const gameTeam = userInfo?.gameTeam;

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [density, setDensity] = useState(DEFAULT_DENSITY);
    const [activeSection, setActiveSection] = useState(DEFAULT_SECTION);
    const [productionMonth, setProductionMonth] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);
    // First and last month the data covers; limits the month picker.
    const [monthRange, setMonthRange] = useState({ min: "", max: "" });

    // Fetch data when the session, selected month or refresh request changes.
    useEffect(() => {
        let active = true;

        const loadCashFlow = async () => {
            if (
                gameId === null || gameId === undefined || gameId === "" ||
                gameBatch === null || gameBatch === undefined || gameBatch === "" ||
                gameTeam === null || gameTeam === undefined || gameTeam === ""
            ) {
                setRows([]);
                setError("Game, batch or team context is missing.");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await getCashFlowStatement({
                    gameId,
                    gameBatch,
                    gameTeam,
                    productionMonth,
                });
                if (!active) return;

                // Type B envelope: success, sucValue, message, data
                const { success, message, data } = response.data;

                // Business error (1) or DB error (-1): message comes from the SP
                if (!success) {
                    setRows([]);
                    setError(message || "Unable to load the cash-flow statement.");
                    return;
                }

                setRows(data || []);

                // Remember the widest range seen (an earlier-month load returns fewer columns).
                const cols = getPeriodColumns(data || []).filter((p) => p !== "UOM");
                if (cols.length) {
                    const first = toMonthValue(cols[0]);
                    const last = toMonthValue(cols[cols.length - 1]);
                    setMonthRange((prev) => ({
                        min: prev.min && prev.min < first ? prev.min : first,
                        max: prev.max && prev.max > last ? prev.max : last,
                    }));
                }
            } catch (err) {
                if (!active) return;
                // HTTP 400 / 500: detail to the log, generic text to the user
                console.error("getCashFlowStatement failed:", err);
                setRows([]);
                setError(
                    err?.response?.status === 400
                        ? err.response.data
                        : "Internal Server Error"
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        loadCashFlow();

        return () => {
            active = false;
        };
    }, [gameId, gameBatch, gameTeam, productionMonth, reloadKey]);

    // Identify period columns and prepare searchable rows.
    const periods = useMemo(() => getPeriodColumns(rows), [rows]);

    // Compact is the drill-down tree; Detailed or any search text shows every matching line flat (as FinBS).
    const isTreeView = density === "compact" && !search.trim();

    const filteredRows = useMemo(() => {
        const query = search.trim().toLowerCase();

        return rows
            .filter((row) => {
                const lineNo = Number(row?.Line_No);
                const section = CASH_FLOW_SECTIONS.find(
                    (item) => lineNo >= item.startLine && lineNo <= item.endLine
                );

                const sectionMatch =
                    activeSection === "all" || section?.id === activeSection;

                const searchMatch =
                    !query ||
                    String(row?.Details ?? "").toLowerCase().includes(query) ||
                    String(row?.Line_No ?? "").toLowerCase().includes(query);

                return sectionMatch && searchMatch;
            })
            // Statement order, so the flat view always reads 1 to 51
            .sort((a, b) => Number(a?.Line_No) - Number(b?.Line_No));
    }, [rows, search, activeSection]);

    // Resolve the KPI period using the selected month or the latest returned period.
    const kpis = useMemo(() => {
        // Periods are labelled "Mon-YYYY" (e.g. "Mar-2026"); convert the selected date to match.
        const selectedLabel = productionMonth ? toPeriodLabel(productionMonth) : null;

        const period = selectedLabel
            ? periods.find((item) => item === selectedLabel) || null
            : null;

        const latestPeriod = periods.length ? periods[periods.length - 1] : null;
        const effectivePeriod = period || latestPeriod;

        return KPI_DEFINITIONS.map((item) => {
            const row = rows.find(
                (entry) => Number(entry?.Line_No) === item.lineNo
            );

            return {
                ...item,
                value: effectivePeriod
                    ? toAmount(row?.[effectivePeriod])
                    : null,
                period: effectivePeriod,
            };
        });
    }, [rows, periods, productionMonth]);

    // Export only the currently filtered rows.
    const exportCsv = useCallback(
        () => exportCashFlowCsv(filteredRows),
        [filteredRows]
    );

    // Refresh without changing the selected reporting month or filters.
    const reload = useCallback(() => {
        setReloadKey((value) => value + 1);
    }, []);

    return {
        rows,
        filteredRows,
        displayRows: filteredRows,
        periods,
        monthRange,
        kpis,
        sections: CASH_FLOW_SECTIONS,
        loading,
        error,
        search,
        setSearch,
        density,
        setDensity,
        isTreeView,
        activeSection,
        setActiveSection,
        productionMonth,
        setProductionMonth,
        exportCsv,
        reload,
    };
};