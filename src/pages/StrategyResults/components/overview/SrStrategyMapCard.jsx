/**
 * Component Name: SrStrategyMapCard
 * Module: StrategyResults
 * Purpose: Compact strategy map card with benefit, outcome and effect timeline.
 * Author/Version: UXLab / v1.1
 * AI Tags: strategy-map, strategy, benefit, outcome, timeline
 */

import React from "react";
import PropTypes from "prop-types";
import { Box, Chip, Divider, Typography } from "@mui/material";
import {
  Cancel, CheckCircle, FlagOutlined, GroupsOutlined,
  HandshakeOutlined, LayersOutlined, SettingsOutlined,
} from "@mui/icons-material";
import { cardStyle, colors, masterTypo } from "../../../../ux/styles";
import { fmtCost, fmtDate, fmtPct } from "../../utils/srFormat";

const ENABLER_CONFIG = {
  Leadership: { color: colors.primary, icon: <FlagOutlined /> },
  People: { color: colors.accentIndigo, icon: <GroupsOutlined /> },
  Processes: { color: colors.accentBlue, icon: <SettingsOutlined /> },
  Partnerships: { color: colors.accentTeal, icon: <HandshakeOutlined /> },
  Products: { color: colors.accentOrange, icon: <LayersOutlined /> },
};

const hasValue = (v) => v !== undefined && v !== null && v !== "";

const formatBudget = (budget) => {
  const entries = Object.entries(budget || {});
  if (!entries.length) return "—";

  return entries
    .map(([cur, amt]) =>
      Number.isFinite(Number(amt)) ? `${cur} ${fmtCost(Number(amt))}` : `${cur} —`
    )
    .join(" / ");
};

// Planned cost from the plan row, shown for information only
const formatPlanCost = (plan) => {
  if (!hasValue(plan.cost)) return "—";
  if (plan.uom === "%") return `${plan.cost}%`;
  return `${plan.uom || ""} ${fmtCost(Number(plan.cost))}`.trim();
};

const InfoItem = ({ label, value }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography
      sx={{ ...masterTypo.caption, color: colors.subtitle, fontWeight: 600, lineHeight: 1.2 }}
    >
      {label}
    </Typography>
    <Typography
      sx={{ ...masterTypo.bodyB1, color: colors.title, fontWeight: 700, mt: 0.25, overflowWrap: "anywhere" }}
    >
      {value || "—"}
    </Typography>
  </Box>
);

InfoItem.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
};

export default function SrStrategyMapCard({ card }) {
  const plan = card?.plan || {};

  // Single source of truth: the flag set from Player_Decision
  const selected = Boolean(card?.selected);
  const StatusIcon = selected ? CheckCircle : Cancel;
  const statusColor = selected ? "success.main" : "error.main";

  const enabler = plan.enabler || plan.businessEnabler || "Not specified";
  const config = ENABLER_CONFIG[enabler] || ENABLER_CONFIG.Leadership;
  const accent = config.color;

  const budget = selected ? formatBudget(card?.budget) : formatPlanCost(plan);

  const capitalRaw = String(plan.isCapital ?? "").trim().toLowerCase();
  const capitalText = ["true", "1", "yes", "y"].includes(capitalRaw)
    ? "Yes"
    : ["false", "0", "no", "n"].includes(capitalRaw)
      ? "No"
      : "—";

  // Gain applies when implemented, loss when not; keep the real sign
  const effect = selected ? plan.gain : plan.loss;
  const effectNum = parseFloat(effect);
  const effectText = Number.isFinite(effectNum)
    ? `${effectNum > 0 ? "+" : effectNum < 0 ? "-" : ""}${fmtPct(Math.abs(effectNum))}`
    : "—";

  // Effect timeline is fixed at 24 months
  const fromMonth = Math.max(Number(plan.fromMon) || 0, 0);
  const duration = Math.max(Number(plan.dur) || 0, 0);
  const startPct = Math.min((fromMonth / 24) * 100, 100);
  const widthPct = Math.min((duration / 24) * 100, 100 - startPct);

  const heading = { ...masterTypo.bodyB1, color: colors.title, fontWeight: 700, lineHeight: 1.4 };

  return (
    <Box
      sx={{
        ...cardStyle.primary,
        minWidth: 0,
        overflow: "hidden",
        borderLeft: `4px solid ${accent}`,
        background: colors.card,
        p: 1.75,
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(220px, 1.15fr) minmax(0, 1.55fr) minmax(360px, 2fr)",
          },
          gap: { xs: 1.5, md: 2 },
          alignItems: "center",
        }}
      >
        {/* Strategy and status */}
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
            <Chip
              label={plan.stratId ?? card?.id ?? "—"}
              size="small"
              sx={{ borderRadius: 1.5, backgroundColor: `${accent}18`, color: accent, fontWeight: 800 }}
            />
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.4, color: statusColor, flexShrink: 0 }}>
              <StatusIcon sx={{ fontSize: 17 }} />
              <Typography sx={{ ...masterTypo.caption, fontWeight: 700 }}>
                {selected ? "Implemented" : "Not implemented"}
              </Typography>
            </Box>
          </Box>

          <Typography
            sx={{ ...masterTypo.cardH5, color: colors.title, fontWeight: 700, mt: 0.9, lineHeight: 1.25 }}
          >
            {plan.strategy || card?.strategy || "—"}
          </Typography>

          <Chip
            icon={React.cloneElement(config.icon, { sx: { fontSize: 16 } })}
            label={enabler}
            size="small"
            sx={{
              mt: 1,
              borderRadius: 1.5,
              backgroundColor: `${accent}12`,
              color: accent,
              fontWeight: 700,
              "& .MuiChip-icon": { color: accent },
            }}
          />
        </Box>

        {/* Benefit and outcome */}
        <Box sx={{ minWidth: 0, px: { md: 1 } }}>
          <Typography sx={{ ...masterTypo.caption, color: colors.subtitle, fontWeight: 700, mb: 0.5 }}>
            Benefit → Outcome
          </Typography>
          <Typography sx={heading}>{plan.benefit || "—"}</Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.25 }}>
            <Typography sx={{ ...heading, minWidth: 0 }}>→ {plan.outcome || "—"}</Typography>
            <Typography
              sx={{
                ...heading,
                color: selected ? colors.success : colors.warning,
                fontWeight: 800,
                whiteSpace: "nowrap",
              }}
            >
              {effectText}
            </Typography>
          </Box>
        </Box>

        {/* Investment */}
        <Box
          sx={{
            minWidth: 0,
            borderLeft: { xs: "none", md: `1px solid ${colors.border}` },
            borderTop: { xs: `1px solid ${colors.border}`, md: "none" },
            pt: { xs: 1.25, md: 0 },
            pl: { md: 2 },
            display: "grid",
            gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" },
            gap: 1.25,
          }}
        >
          <InfoItem label={selected ? "Budget" : "Budget (not committed)"} value={budget} />
          <InfoItem label="Invest Period" value={selected && plan.implDate ? fmtDate(plan.implDate) : "—"} />
          <InfoItem label="Capital" value={capitalText} />
          <InfoItem label="Cost Type" value={plan.costType} />
        </Box>
      </Box>

      {(fromMonth > 0 || duration > 0) && (
        <>
          <Divider sx={{ mt: 1.5, borderColor: colors.border }} />
          <Box sx={{ mt: 1.5 }}>
            <Box sx={{ position: "relative", height: 8, borderRadius: 4, background: colors.divider }}>
              <Box
                sx={{
                  position: "absolute",
                  left: `${startPct}%`,
                  width: `${widthPct}%`,
                  height: "100%",
                  borderRadius: 4,
                  background: accent,
                }}
              />
            </Box>
            <Typography sx={{ ...masterTypo.caption, color: colors.subtitle, mt: 0.5 }}>
              Effect window: Month {fromMonth} → {fromMonth + duration} ({duration} mo)
            </Typography>
          </Box>
        </>
      )}
    </Box>
  );
}

SrStrategyMapCard.propTypes = {
  card: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    strategy: PropTypes.string,
    selected: PropTypes.bool,
    budget: PropTypes.object,
    plan: PropTypes.object,
  }),
};