// File: src/pages/TeamPlan/components/TeamPlanPartSelector.jsx
// Purpose: Show one part at a time within the current category, listed by description.

import React, { useMemo, useState } from "react";
import { Autocomplete, Box, IconButton, TextField } from "@mui/material";
import { ChevronLeft, ChevronRight } from "@mui/icons-material";

import { colors } from "../../../ux/styles";

// Part selection, remembered per category tab. Starts on the first part.
export function usePartFilter(tabDataMap, currentTab) {
  const [selectedByTab, setSelectedByTab] = useState({});
  const rows = tabDataMap?.[currentTab];

  // One { id: Part_No, label: Description } per part, in the order the rows arrive.
  const parts = useMemo(
    () => [
      ...new Map(
        (rows || []).map((r) => {
          const id = String(r.Part_No);
          return [id, { id, label: r.Description || id }];
        })
      ).values(),
    ],
    [rows]
  );

  const stored = selectedByTab[currentTab];
  const selectedPart = parts.some((p) => p.id === stored) ? stored : parts[0]?.id ?? null;

  const setSelectedPart = (part) =>
    setSelectedByTab((prev) => ({ ...prev, [currentTab]: part }));

  // Rows for display only. Editing and saving still use the full tab data.
  const visibleRows = useMemo(
    () => (rows || []).filter((r) => String(r.Part_No) === selectedPart),
    [rows, selectedPart]
  );

  return { parts, selectedPart, setSelectedPart, visibleRows };
}

export default function TeamPlanPartSelector({ parts, selectedPart, onChange }) {
  if (!parts.length) return null;

  const index = parts.findIndex((p) => p.id === selectedPart);

  return (
    <Box
      title={`Part ${index + 1} of ${parts.length}: ${parts[index].label}`}
      sx={{ display: "flex", alignItems: "center", flexShrink: 0 }}
    >
      <IconButton
        size="small"
        aria-label="Previous part"
        disabled={index <= 0}
        onClick={() => onChange(parts[index - 1].id)}
      >
        <ChevronLeft />
      </IconButton>

      {/* Type a description to search */}
      <Autocomplete
        size="small"
        disableClearable
        options={parts}
        value={parts[index]}
        onChange={(e, value) => onChange(value.id)}
        getOptionLabel={(option) => option.label}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        // Key by Part_No, in case two parts share a description.
        renderOption={({ key, ...props }, option) => (
          <li {...props} key={option.id}>
            {option.label}
          </li>
        )}
        sx={{
          width: 180,
          background: colors.paper,
          "& .MuiInputBase-root": { height: 32, py: 0 },
        }}
        // The list is wider than the box, so long descriptions stay readable.
        slotProps={{ popper: { style: { width: 320 }, placement: "bottom-end" } }}
        // No floating label, to keep the height down.
        renderInput={(params) => (
          <TextField {...params} inputProps={{ ...params.inputProps, "aria-label": "Part" }} />
        )}
      />

      <IconButton
        size="small"
        aria-label="Next part"
        disabled={index === parts.length - 1}
        onClick={() => onChange(parts[index + 1].id)}
      >
        <ChevronRight />
      </IconButton>
    </Box>
  );
}