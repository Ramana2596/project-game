
/**
 * Component Name: useFinBS
 * Module: Finance / FinBS
 * Purpose: Load the Balance Sheet once and derive filtered periods, compact tree and KPIs.
 * Author/Version: UXLab / v1.3
 * AI Tags: hook, finBS, balance sheet, business logic, compact view, drill-down, search, filters, KPI
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getBalanceSheetInfo, normalizeRows } from "../services/finBSService";
import {
  BALANCE_TOLERANCE,
  DEFAULT_VIEW,
  KPI_LINES,
  LINE_CHILDREN,
  LINE_TYPES,
  SP_RETURN,
  STATEMENT_SECTIONS,
  STATUS,
} from "../constants/finBS.constants";

const INITIAL = {
  status: STATUS.IDLE,
  rows: [],
  periods: [],
  message: "",
  code: null,
};

// Convert an API period such as Mar-2026 to 2026-03.
const toPickerMonth = (period) => {
  if (!period) return null;

  const value = String(period).trim();

  if (/^\d{4}-\d{2}$/.test(value)) return value;

  const match = value.match(/^([A-Za-z]{3})-(\d{4})$/);
  if (!match) return null;

  const months = {
    jan: "01",
    feb: "02",
    mar: "03",
    apr: "04",
    may: "05",
    jun: "06",
    jul: "07",
    aug: "08",
    sep: "09",
    oct: "10",
    nov: "11",
    dec: "12",
  };

  const month = months[match[1].toLowerCase()];
  return month ? `${match[2]}-${month}` : null;
};

// Safe division: null when either side is missing or the divisor is zero.
const divide = (numerator, denominator) =>
  numerator !== null && denominator !== null && denominator !== 0
    ? numerator / denominator
    : null;

export default function useFinBS({
  gameId,
  gameBatch,
  gameTeam,
  productionMonth,
  enabled = true,
}) {
  // State.
  const [result, setResult] = useState(INITIAL);
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [view, setView] = useState(DEFAULT_VIEW);
  const [expanded, setExpanded] = useState([]);
  const latestRequest = useRef(0);

  // Load the complete Balance Sheet for the current game context.
  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;

    setResult((prev) => ({
      ...prev,
      status: STATUS.LOADING,
      message: "",
    }));

    try {
      const response = await getBalanceSheetInfo({
        params: {
          gameId,
          gameBatch: Number(gameBatch),
          gameTeam,
        },
      });

      if (requestId !== latestRequest.current) return;

      const payload = response?.data || {};
      const normalized = normalizeRows(payload.data || []);
      const code = payload.sucValue ?? -1;
      const message = payload.message || "";

      // Handle SP response status.
      if (code === SP_RETURN.OK && normalized.rows.length) {
        setResult({
          status: STATUS.SUCCESS,
          rows: normalized.rows,
          periods: normalized.periods,
          message,
          code,
        });
      } else if (code === SP_RETURN.OK) {
        // SP executed successfully, but no rows were returned.
        setResult({
          ...INITIAL,
          status: STATUS.EMPTY,
          message,
          code,
        });
      } else {
        // Business rule (1) or database error (-1).
        setResult({
          ...INITIAL,
          status: STATUS.ERROR,
          message,
          code,
        });
      }
    } catch (error) {
      if (requestId !== latestRequest.current) return;

      setResult({
        ...INITIAL,
        status: STATUS.ERROR,
        message: error.message,
      });
    }
  }, [gameId, gameBatch, gameTeam]);

  // Load only when the game context changes.
  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);

  // Sort all available periods chronologically.
  const allPeriods = useMemo(
    () =>
      [...result.periods].sort((a, b) =>
        (toPickerMonth(a) || "").localeCompare(toPickerMonth(b) || "")
      ),
    [result.periods]
  );

  // Keep the full available month range for the date picker.
  const monthBounds = useMemo(() => {
    const months = allPeriods.map(toPickerMonth).filter(Boolean);

    return {
      minMonth: months[0] || "",
      maxMonth: months[months.length - 1] || "",
    };
  }, [allPeriods]);

  // Filter periods locally up to the selected month.
  const selectedPeriods = useMemo(() => {
    const selectedMonth = toPickerMonth(productionMonth);

    return selectedMonth
      ? allPeriods.filter((period) => {
          const periodMonth = toPickerMonth(period);
          return periodMonth && periodMonth <= selectedMonth;
        })
      : allPeriods;
  }, [allPeriods, productionMonth]);

  // Periods containing data within the selected range.
  const populatedPeriods = useMemo(
    () =>
      selectedPeriods.filter((period) =>
        result.rows.some((row) => row.values[period] !== null)
      ),
    [selectedPeriods, result.rows]
  );

  // Visible period columns.
  const visiblePeriods = useMemo(
    () => (populatedPeriods.length ? populatedPeriods : selectedPeriods),
    [populatedPeriods, selectedPeriods]
  );

  // Compact view becomes a tree when there is no search text.
  const isTreeView = view === "compact" && !search.trim();

  // Apply group, search and compact-tree rules.
  const visibleRows = useMemo(() => {
    const section = STATEMENT_SECTIONS.find((item) => item.key === group);
    const term = search.trim().toLowerCase();

    const inSection = (row) =>
      !section ||
      (row.lineNo >= section.fromLine && row.lineNo <= section.toLine);

    // Detailed view or search: show every matching line.
    if (!isTreeView) {
      return result.rows
        .filter(
          (row) =>
            inSection(row) &&
            (!term || row.details.toLowerCase().includes(term))
        )
        .map((row) => ({
          ...row,
          depth: 0,
          hasChildren: false,
          isExpanded: false,
        }));
    }

    // Compact view: build the configured statement tree.
    const byLine = new Map(result.rows.map((row) => [row.lineNo, row]));
    const childLines = new Set(Object.values(LINE_CHILDREN).flat());

    const hasBalance = (row) =>
      visiblePeriods.some((period) => (row.values[period] ?? 0) !== 0);

    const tree = [];

    const addRow = (row, depth) => {
      const children = (LINE_CHILDREN[row.lineNo] || [])
        .map((lineNo) => byLine.get(lineNo))
        .filter(Boolean);

      const isExpanded =
        children.length > 0 && expanded.includes(row.lineNo);

      tree.push({
        ...row,
        depth,
        hasChildren: children.length > 0,
        isExpanded,
      });

      if (isExpanded) {
        children.forEach((child) => addRow(child, depth + 1));
      }
    };

    result.rows
      .filter(
        (row) =>
          !childLines.has(row.lineNo) &&
          inSection(row) &&
          (LINE_TYPES[row.lineNo] || hasBalance(row))
      )
      .forEach((row) => addRow(row, 0));

    return tree;
  }, [
    result.rows,
    visiblePeriods,
    group,
    search,
    isTreeView,
    expanded,
  ]);

  // Expand or collapse a compact tree line.
  const toggleLine = useCallback((lineNo) => {
    setExpanded((prev) =>
      prev.includes(lineNo)
        ? prev.filter((item) => item !== lineNo)
        : [...prev, lineNo]
    );
  }, []);

  // Latest populated period within the selected range.
  const latestPeriod = populatedPeriods.length
    ? populatedPeriods[populatedPeriods.length - 1]
    : selectedPeriods[selectedPeriods.length - 1] ?? null;

  // Calculate KPI figures and balance check.
  const summary = useMemo(() => {
    if (!latestPeriod) return null;

    const valuesByLine = new Map(
      result.rows.map((row) => [row.lineNo, row.values[latestPeriod]])
    );

    // One line's value; anything missing or non-numeric counts as missing.
    const valueOf = (lineNo) => {
      const value = valuesByLine.get(lineNo);
      return Number.isFinite(value) ? value : null;
    };

    // Plain sum of lines; null only when none of them has a value.
    const sumOf = (lines = []) => {
      const values = lines.map(valueOf);
      return values.every((value) => value === null)
        ? null
        : values.reduce((sum, value) => sum + (value ?? 0), 0);
    };

    // Statement totals: "Equity and liabilities" (17) is the balance-check side.
    const totalAssets = valueOf(KPI_LINES.totalAssets);
    const totalLiability = valueOf(KPI_LINES.totalLiability);

    // Building blocks from the configured line groups.
    const totalEquity = sumOf(KPI_LINES.equityLines);
    const totalLiabilities = sumOf(KPI_LINES.liabilityLines);
    const currentLiabilities = sumOf(KPI_LINES.currentLiabilityLines);
    const quickAssets = sumOf(KPI_LINES.quickAssetLines);

    const grossCurrentAssets = sumOf(KPI_LINES.currentAssetLines);
    const currentAssets =
      grossCurrentAssets === null
        ? null
        : grossCurrentAssets - (sumOf(KPI_LINES.currentAssetDeduct) ?? 0);

    // Balance check.
    const canCheck = totalAssets !== null && totalLiability !== null;
    const difference = canCheck ? totalAssets - totalLiability : null;

    return {
      period: latestPeriod,
      totalAssets,
      totalLiability,
      totalLiabilities,
      totalEquity,
      cash: valueOf(KPI_LINES.cash),

      // Liquidity.
      currentRatio: divide(currentAssets, currentLiabilities),
      quickRatio: divide(quickAssets, currentLiabilities),
      workingCapital:
        currentAssets !== null && currentLiabilities !== null
          ? currentAssets - currentLiabilities
          : null,

      // Leverage and solvency (debtRatio is a 0-1 fraction).
      debtToEquity: divide(totalLiabilities, totalEquity),
      debtRatio: divide(totalLiabilities, totalAssets),

      // Balance check.
      difference,
      isBalanced: canCheck
        ? Math.abs(difference) <= BALANCE_TOLERANCE
        : null,
    };
  }, [result.rows, latestPeriod]);

  return {
    ...result,
    isLoading: result.status === STATUS.LOADING,
    visibleRows,
    visiblePeriods,
    hiddenPeriodCount:
      selectedPeriods.length - visiblePeriods.length,
    minMonth: monthBounds.minMonth,
    maxMonth: monthBounds.maxMonth,
    latestPeriod,
    summary,
    search,
    setSearch,
    group,
    setGroup,
    view,
    setView,
    isTreeView,
    toggleLine,
    reload: load,
  };
}
