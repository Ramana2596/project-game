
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

// Convert a period label to a month-input value: "Mar-2026" -> "2026-03".
const toMonthValue = (label) => {
    const [abbr, year] = String(label).split("-");
    const month = MONTH_ABBR.indexOf(abbr) + 1;
    return month && year ? `${year}-${String(month).padStart(2, "0")}` : "";
};

// Load the complete statement and manage the user's reporting context.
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

    // Fetch all available periods once per session or explicit reload.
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
                });

                if (!active) return;

                // Type B envelope: success, sucValue, message, data
                const { success, message, data } = response.data;

                if (!success) {
                    setRows([]);
                    setError(message || "Unable to load the cash-flow statement.");
                    return;
                }

                setRows(data || []);
            } catch (err) {
                if (!active) return;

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
    }, [gameId, gameBatch, gameTeam, reloadKey]);

    // Identify all period columns from the complete dataset.
    const periods = useMemo(
        () => getPeriodColumns(rows),
        [rows]
    );

    // Sort actual month periods chronologically.
    const monthPeriods = useMemo(
        () => periods
            .filter((period) => period !== "UOM" && toMonthValue(period))
            .sort((a, b) => toMonthValue(a).localeCompare(toMonthValue(b))),
        [periods]
    );

    // Derive the datepicker limits from the complete dataset.
    const monthRange = useMemo(() => {
        const values = monthPeriods.map(toMonthValue);

        return {
            min: values[0] || "",
            max: values[values.length - 1] || "",
        };
    }, [monthPeriods]);

    // Filter visible periods locally up to the selected month.
    const selectedMonthValue = productionMonth
        ? String(productionMonth).slice(0, 7)
        : "";

    const visiblePeriods = useMemo(() => {
        if (!selectedMonthValue) return periods;

        return periods.filter((period) => {
            if (period === "UOM") return true;

            const monthValue = toMonthValue(period);
            return monthValue && monthValue <= selectedMonthValue;
        });
    }, [periods, selectedMonthValue]);

    // Compact is the drill-down tree; Detailed or search shows matching lines flat.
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
            .sort((a, b) => Number(a?.Line_No) - Number(b?.Line_No));
    }, [rows, search, activeSection]);

    // Resolve KPI values using the latest available period up to the selection.
    const kpis = useMemo(() => {
        const eligiblePeriods = selectedMonthValue
            ? monthPeriods.filter(
                (period) => toMonthValue(period) <= selectedMonthValue
            )
            : monthPeriods;

        const effectivePeriod = eligiblePeriods.length
            ? eligiblePeriods[eligiblePeriods.length - 1]
            : null;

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
    }, [rows, monthPeriods, selectedMonthValue]);

    // Export the currently filtered rows.
    const exportCsv = useCallback(
        () => exportCashFlowCsv(filteredRows),
        [filteredRows]
    );

    // Refresh the complete statement without changing the selected month or filters.
    const reload = useCallback(() => {
        setReloadKey((value) => value + 1);
    }, []);

    return {
        rows,
        filteredRows,
        displayRows: filteredRows,
        periods,
        visiblePeriods,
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
