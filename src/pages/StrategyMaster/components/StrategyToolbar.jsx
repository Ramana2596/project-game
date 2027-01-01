// Purpose: One-line toolbar with title, counts, search, status filter and Add button.
import { Box, Button, MenuItem, TextField } from "@mui/material";
import { tableStyle } from "../../../ux/styles";
import { styles } from "../styles/strategyStyles";

export default function StrategyToolbar({ total, active, search, status, canAdd, onSearch, onStatus, onAdd }) {
  return (
    <Box sx={styles.toolbar}>
      {/* Section title and counts */}
      <Box>
        <Box sx={{ ...tableStyle.title, p: 0 }}>Strategies</Box>
        <Box sx={{ ...tableStyle.parameters, p: 0 }}>
          {total} total, {active} active, {total - active} inactive
        </Box>
      </Box>

      {/* Filters and Add action */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <TextField size="small" label="Search strategies" value={search} sx={styles.field}
          onChange={(e) => onSearch(e.target.value)} />
        <TextField select size="small" label="Status" value={status} sx={{ ...styles.field, minWidth: 140 }}
          onChange={(e) => onStatus(e.target.value)}>
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
        </TextField>
        <Button sx={styles.primaryBtn} onClick={onAdd} disabled={!canAdd}>Add strategy</Button>
      </Box>
    </Box>
  );
}