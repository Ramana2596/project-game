// Component: SrStrategyMap
// Module: StrategyResults
// Purpose: render strategy map cards as full-width horizontal cards.
// Author/Version: OpsMgt UX Lab / v3.5
// AI Tags: strategy-results, strategy-map, responsive, horizontal-cards

import React from "react";
import { Box, Typography } from "@mui/material";
import {
  AccountTreeOutlined,
} from "@mui/icons-material";
import { cardStyle, colors, masterTypo } from "../../../../ux/styles";
import SrStrategyMapCard from "./SrStrategyMapCard";

// One titled group; each card shows its own tick or X
function MapGroup({ title, cards }) {
  if (cards.length === 0) return null;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Typography
        component="h3"
        sx={{ ...masterTypo.bodyB1, color: colors.title, fontWeight: 700 }}
      >
        {title} ({cards.length})
      </Typography>

      {cards.map((card) => (
        <SrStrategyMapCard key={card.id} card={card} />
      ))}
    </Box>
  );
}

export default function SrStrategyMap({
  srCards = [],
}) {
  const implemented = srCards.filter((card) => card.selected);
  const notImplemented = srCards.filter((card) => !card.selected);

  return (
    <Box
      sx={{
        ...cardStyle.base,
        overflow: "hidden",
        borderTop: `4px solid ${colors.primary}`,
      }}
    >
      <Box
        sx={{
          px: 2,
          py: 1.25,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1.5,
          borderBottom: `1px solid ${colors.border}`,
          backgroundColor: colors.card,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            minWidth: 0,
          }}
        >
          <AccountTreeOutlined
            sx={{
              color: colors.primary,
              fontSize: 24,
              flexShrink: 0,
            }}
          />

          <Typography
            component="h2"
            sx={{
              ...masterTypo.h5,
              color: colors.title,
              fontWeight: 700,
            }}
          >
            Strategy Map
          </Typography>
        </Box>

        <Typography
          sx={{
            ...masterTypo.bodyB1,
            color: colors.primary,
            fontWeight: 700,
          }}
        >
          Implemented: {implemented.length}
          {notImplemented.length > 0 &&
            ` | Not implemented with loss: ${notImplemented.length}`}
        </Typography>
      </Box>

      {srCards.length > 0 ? (
        <Box
          sx={{
            p: 1.5,
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
          }}
        >
          <MapGroup title="Implemented" cards={implemented} />

          <MapGroup
            title="Not implemented, but has a loss impact"
            cards={notImplemented}
          />
        </Box>
      ) : (
        <Box sx={{ p: 2 }}>
          <Typography
            sx={{
              ...masterTypo.bodyB1,
              color: colors.subtitle,
            }}
          >
            No implemented or loss-impact strategies are available.
          </Typography>
        </Box>
      )}
    </Box>
  );
}