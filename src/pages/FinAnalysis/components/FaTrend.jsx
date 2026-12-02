
/**
 * Component: FaTrend
 * Module: AnnualReport
 * Purpose: Render compact financial amount and ratio trends.
 * Author/Version: OpsMgt UX Lab / v1.9
 * AI Tags: annual-report, trend, revenue, ratios, analytics, uxlab
 */

import React, { useMemo } from "react";
import { Box, Typography } from "@mui/material";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import ShowChartOutlinedIcon from "@mui/icons-material/ShowChartOutlined";
import { cardStyle, colors, masterTypo } from "../../../ux/styles";

// Convert valid numeric values safely.
const toValidNumber = (value) => {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
};

// Format ratio values.
const formatValue = (value, unit) => {
    if (value === null) return "—";

    if (unit === "%") return `${value.toFixed(1)}%`;
    if (unit === "x") return `${value.toFixed(2)}x`;
    if (unit === "days") return `${value.toFixed(0)}d`;

    return value.toLocaleString();
};

// Format financial amounts.
const formatAmount = (value) => {
    if (value === null) return "—";

    return value.toLocaleString(undefined, {
        maximumFractionDigits: 2,
    });
};

// Format signed percentage changes.
const formatPercentChange = (value) => {
    if (value === null) return "—";

    return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
};

// Determine movement color.
const getMovementColor = (change) => {
    if (change > 0) return colors.success;
    if (change < 0) return colors.error;
    return colors.muted;
};

// Compact percentage chip using UXLab typography and palette.
const TrendChip = ({ children, color, background }) => (
    <Box
        sx={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: 0,
            px: 0.65,
            py: 0.3,
            borderRadius: 5,
            backgroundColor: background,
            color,
            whiteSpace: "nowrap",
            flexShrink: 0,
        }}
    >
        <Typography
            sx={{
                ...masterTypo.caption,
                color: "inherit",
                fontWeight: 700,
                lineHeight: 1.25,
            }}
        >
            {children}
        </Typography>
    </Box>
);

const FaTrend = ({
    series = [],
    amountSeries = [],
    valueMode = "ratio",
    valueLabel,
    ratioKey = "revenueGrowth",
    ratioLabel = "Revenue Growth",
    unit = "%",
    loading = false,
}) => {
    const isAmount = valueMode === "amount";

    // Derive currency from the SP UOM field.
    const currency = useMemo(
        () =>
            amountSeries.find((item) => item?.UOM)?.UOM ||
            amountSeries.find((item) => item?.uom)?.uom ||
            "",
        [amountSeries]
    );

    // Build financial amount trend rows.
    const amountRows = useMemo(() => {
        if (!Array.isArray(amountSeries)) return [];

        const values = amountSeries.map((item) => ({
            period: item?.period || "—",
            value: toValidNumber(item?.value),
        }));

        // First available amount is the baseline.
        const firstValue =
            values.find((item) => item.value !== null)?.value ?? null;

        return values.map((item, index) => {
            const previous =
                index > 0 ? values[index - 1].value : null;

            const baselinePercent =
                firstValue !== null &&
                firstValue !== 0 &&
                item.value !== null
                    ? (item.value / firstValue) * 100
                    : null;

            const changePercent =
                previous !== null &&
                previous !== 0 &&
                item.value !== null
                    ? ((item.value - previous) / Math.abs(previous)) * 100
                    : null;

            return {
                ...item,
                baselinePercent,
                changePercent,
            };
        });
    }, [amountSeries]);

    // Build selected ratio trend rows.
    const ratioRows = useMemo(() => {
        if (!Array.isArray(series)) return [];

        return series.map((item, index) => {
            const current = toValidNumber(
                item?.ratios?.[ratioKey]
            );

            const previous =
                index > 0
                    ? toValidNumber(
                        series[index - 1]?.ratios?.[ratioKey]
                    )
                    : null;

            return {
                period: item?.period || "—",
                value: current,
                change:
                    current !== null && previous !== null
                        ? current - previous
                        : null,
            };
        });
    }, [series, ratioKey]);

    const trendRows = isAmount ? amountRows : ratioRows;

    // Build title with currency from UOM.
    const cardTitle = isAmount
        ? `${valueLabel || "Financial Amount"} Trend${currency ? ` (${currency})` : ""}`
        : `${ratioLabel} Trend`;

    return (
        <Box
            sx={{
                ...cardStyle.primary,
                mx: 2,
                mb: 2,
                p: 1.5,
                boxShadow: `0 2px 10px ${colors.primary}0F`,
                minWidth: 0,
            }}
        >
            {/* Trend card header */}
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.25,
                    mb: 1.25,
                }}
            >
                <Box
                    sx={{
                        ...cardStyle.statIconCircle(colors.accentBlue),
                        width: 36,
                        height: 36,
                        minWidth: 36,
                        "& .MuiSvgIcon-root": {
                            fontSize: 19,
                            color: colors.onPrimary,
                        },
                    }}
                >
                    {isAmount || ratioKey === "revenueGrowth" ? (
                        <TrendingUpOutlinedIcon />
                    ) : (
                        <ShowChartOutlinedIcon />
                    )}
                </Box>

                <Typography
                    sx={{
                        ...masterTypo.h6,
                        color: colors.title,
                        fontWeight: 700,
                        lineHeight: 1.15,
                    }}
                >
                    {cardTitle}
                </Typography>
            </Box>

            {/* Trend content */}
            {loading ? (
                <Typography
                    sx={{
                        ...masterTypo.body2,
                        color: colors.muted,
                        py: 1.5,
                    }}
                >
                    Loading trend
                </Typography>
            ) : trendRows.length === 0 ? (
                <Typography
                    sx={{
                        ...masterTypo.body2,
                        color: colors.muted,
                        py: 1.5,
                    }}
                >
                    No trend data available.
                </Typography>
            ) : (
                /* Horizontally scrollable period tiles */
                <Box
                    sx={{
                        display: "flex",
                        flexWrap: "nowrap",
                        gap: 0.75,
                        overflowX: "auto",
                        overflowY: "hidden",
                        pb: 1,
                        width: "100%",
                        minWidth: 0,
                        WebkitOverflowScrolling: "touch",
                        scrollbarWidth: "thin",
                        "& > *": {
                            flex: "0 0 116px",
                        },
                    }}
                >
                    {trendRows.map((row, index) => {
                        const change = isAmount
                            ? row.changePercent
                            : row.change;

                        const hasChange = change !== null;
                        const movementColor = hasChange
                            ? getMovementColor(change)
                            : colors.muted;

                        return (
                            <Box
                                key={`${row.period}-${index}`}
                                sx={{
                                    minWidth: 0,
                                    px: 0.7,
                                    py: 1,
                                    borderRadius: 1.5,
                                    background: colors.panel,
                                    border: `1px solid ${colors.divider}`,
                                    textAlign: "center",
                                }}
                            >
                                {/* Line 1: Period */}
                                <Typography
                                    noWrap
                                    sx={{
                                        ...masterTypo.caption,
                                        color: colors.title,
                                        fontWeight: 700,
                                        lineHeight: 1.2,
                                    }}
                                >
                                    {row.period}
                                </Typography>

                                {/* Line 2: Amount or ratio value */}
                                <Typography
                                    noWrap
                                    sx={{
                                        ...masterTypo.h6,
                                        color: colors.title,
                                        fontWeight: 700,
                                        lineHeight: 1.25,
                                        mt: 0.9,
                                    }}
                                >
                                    {isAmount
                                        ? formatAmount(row.value)
                                        : formatValue(row.value, unit)}
                                </Typography>

                                {/* Line 3: Amount baseline and change chips */}
                                {isAmount ? (
                                    <Box
                                        sx={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: 0.45,
                                            mt: 0.9,
                                            minWidth: 0,
                                        }}
                                    >
                                        <TrendChip
                                            color={colors.title}
                                            background={colors.divider}
                                        >
                                            {row.baselinePercent === null
                                                ? "—"
                                                : `${row.baselinePercent.toFixed(1)}%`}
                                        </TrendChip>

                                        <TrendChip
                                            color={hasChange
                                                ? movementColor
                                                : colors.muted}
                                            background={
                                                !hasChange
                                                    ? colors.divider
                                                    : change > 0
                                                        ? `${colors.success}18`
                                                        : change < 0
                                                            ? `${colors.error}18`
                                                            : colors.divider
                                            }
                                        >
                                            {formatPercentChange(row.changePercent)}
                                        </TrendChip>
                                    </Box>
                                ) : (
                                    /* Line 3: Ratio change chip */
                                    <Box
                                        sx={{
                                            display: "flex",
                                            justifyContent: "center",
                                            mt: 0.8,
                                        }}
                                    >
                                        <TrendChip
                                            color={movementColor}
                                            background={
                                                hasChange
                                                    ? change > 0
                                                        ? `${colors.success}18`
                                                        : change < 0
                                                            ? `${colors.error}18`
                                                            : colors.divider
                                                    : colors.divider
                                            }
                                        >
                                            {hasChange
                                                ? unit === "%"
                                                    ? `${change > 0 ? "+" : ""}${change.toFixed(1)} pp`
                                                    : `${change > 0 ? "+" : ""}${formatValue(change, unit)}`
                                                : "—"}
                                        </TrendChip>
                                    </Box>
                                )}
                            </Box>
                        );
                    })}
                </Box>
            )}
        </Box>
    );
};

export default FaTrend;
