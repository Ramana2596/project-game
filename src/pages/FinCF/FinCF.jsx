
/**
 * Component Name: FinCF
 * Module: Finance / FinCF
 * Purpose: Assemble the Cash Flow Statement for standalone and ReportDrawer deployment.
 */

import React from "react";
import {
    Box,
    Alert,
    CircularProgress,
    Typography,
} from "@mui/material";
import { useUser } from "../../core/access/userContext";
import { layoutStyle, masterTypo } from "../../ux/styles";
import { surface, text } from "../../ux/styles/colorPalette";
import FinCFHeader from "./components/FinCFHeader";
import FinCFKpis from "./components/FinCFKpis";
import FinCFTakeaways from "./components/FinCFTakeaways";
import FinCFToolbar from "./components/FinCFToolbar";
import FinCFTable from "./components/FinCFTable";
import { useFinCF } from "./hooks/useFinCF";
import { useFinCFAi } from "./hooks/useFinCFAi";

// Compose the report for standalone and ReportDrawer deployment.
export default function FinCF({ hideHeader = false }) {
    const { userInfo } = useUser();

    const {
        rows,
        filteredRows,
        displayRows,
        periods,
        visiblePeriods,
        monthRange,
        kpis,
        sections,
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
    } = useFinCF();

    // Prepare cash-flow insights using the complete dataset and selected period.
    const { narrative: insights } = useFinCFAi(
        rows,
        periods,
        productionMonth
    );

    return (
        <Box sx={{ ...layoutStyle.root, bgcolor: surface.page }}>
            <Box sx={layoutStyle.pageContainer}>
                {!hideHeader && (
                    <FinCFHeader
                        gameId={userInfo?.gameId}
                        gameBatch={userInfo?.gameBatch}
                        gameTeam={userInfo?.gameTeam}
                        productionMonth={productionMonth}
                        minMonth={monthRange.min}
                        maxMonth={monthRange.max}
                        onMonthChange={setProductionMonth}
                        onRefresh={reload}
                    />
                )}

                {error && (
                    <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                        {error}
                    </Alert>
                )}

                <FinCFKpis
                    kpis={kpis}
                    loading={loading}
                />

                <FinCFToolbar
                    search={search}
                    onSearchChange={setSearch}
                    density={density}
                    onDensityChange={setDensity}
                    sections={sections}
                    activeSection={activeSection}
                    onSectionChange={setActiveSection}
                    onExport={exportCsv}
                />

                {loading ? (
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 1.5,
                            py: 8,
                        }}
                    >
                        <CircularProgress size={24} />
                        <Typography
                            sx={{
                                ...masterTypo.body2,
                                color: text.muted,
                            }}
                        >
                            Loading cash flow statement…
                        </Typography>
                    </Box>
                ) : (
                    <FinCFTable
                        rows={displayRows}
                        totalCount={rows.length}
                        periods={visiblePeriods}
                        isTree={isTreeView}
                        loading={false}
                    />
                )}

                {!loading && filteredRows.length === 0 && !error && (
                    <Typography
                        sx={{
                            ...masterTypo.caption,
                            color: text.muted,
                            textAlign: "center",
                            mt: 1,
                        }}
                    >
                        No cash-flow rows match the current filters.
                    </Typography>
                )}

                <Box sx={{ mt: 3 }}>
                    <FinCFTakeaways
                        insights={insights}
                        loading={loading}
                    />
                </Box>
            </Box>
        </Box>
    );
}
