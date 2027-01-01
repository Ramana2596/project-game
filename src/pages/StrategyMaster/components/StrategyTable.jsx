// Purpose: Table section that filters, pages and lists strategies with row actions.
import { useState } from "react";
import {
  Box, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TablePagination, TableRow,
} from "@mui/material";
import { cardStyle, colors } from "../../../ux/styles";
import { PAGE_SIZES, SHOW_EXCLUSIVE_GROUP } from "../constants/pageConstants";
import { styles } from "../styles/strategyStyles";
import StrategyToolbar from "./StrategyToolbar";

export default function StrategyTable({ rows, options, isBusy, isReady, onAdd, onEdit, onToggle, onReload }) {
  // Filter and paging state
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(PAGE_SIZES[1]);

  // Derived values
  const label = (items, value) => items.find((o) => o.value === value)?.label ?? value;
  const found = rows.filter(
    (r) =>
      (status === "all" || r.isActive === (status === "active")) &&
      `${r.id} ${r.strategy} ${r.enabler}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const current = Math.min(page, Math.max(0, Math.ceil(found.length / size) - 1));
  const columns = ["ID", "Strategy", "Business enabler", "Cost type", "Capital",
    ...(SHOW_EXCLUSIVE_GROUP ? ["Group"] : []), "Status", "Actions"];

  return (
    <Box sx={styles.container}>
      <StrategyToolbar
        total={rows.length}
        active={rows.filter((r) => r.isActive).length}
        search={search}
        status={status}
        canAdd={isReady && !isBusy}
        onSearch={(value) => { setSearch(value); setPage(0); }}
        onStatus={(value) => { setStatus(value); setPage(0); }}
        onAdd={onAdd}
      />

      {/* Rows scroll while column titles stay */}
      <TableContainer sx={styles.scroll}>
        <Table stickyHeader>
          <TableHead sx={styles.header}>
            <TableRow>
              {columns.map((c) => <TableCell key={c}>{c}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody sx={styles.cells}>
            {found.slice(current * size, current * size + size).map((r) => (
              <TableRow key={r.id} sx={styles.row}>
                <TableCell>{r.id}</TableCell>
                <TableCell>{r.strategy}</TableCell>
                <TableCell>{r.enabler}</TableCell>
                <TableCell>
                  {/^variable/i.test(label(options.costTypes, r.costType)) ? (
                    <Box component="span" sx={{ ...cardStyle.badge(colors.error), py: 0.25 }}>
                      {label(options.costTypes, r.costType)}
                    </Box>
                  ) : label(options.costTypes, r.costType)}
                </TableCell>
                <TableCell>
                  {r.isCapital ? (
                    <Box component="span" sx={{ ...cardStyle.badge(colors.error), py: 0.25 }}>Yes</Box>
                  ) : r.isCapital == null ? "Not set" : "No"}
                </TableCell>

                {SHOW_EXCLUSIVE_GROUP && <TableCell>{r.group}</TableCell>}
                <TableCell>
                  <Box component="span" sx={{ ...cardStyle.badge(r.isActive ? colors.success : colors.subtitle), py: 0.25 }}>
                    {r.isActive ? "Active" : "Inactive"}
                  </Box>
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>
                  <Button sx={styles.rowBtn} disabled={isBusy} onClick={() => onEdit(r)}>Edit</Button>
                  <Button sx={styles.rowBtn} disabled={isBusy} onClick={() => onToggle(r)}>
                    {r.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {/* Loading, error and empty states */}
            {!found.length && (
              <TableRow>
                <TableCell colSpan={columns.length} align="center">
                  {isBusy ? "Loading strategies…" : !isReady ? (
                    <Button sx={styles.textBtn} onClick={onReload}>Reload strategies</Button>
                  ) : rows.length ? "No strategies match your search or filter." : "No strategies yet. Add the first one."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Paging */}
      <TablePagination component="div" sx={styles.pager} count={found.length} page={current}
        rowsPerPage={size} rowsPerPageOptions={PAGE_SIZES} onPageChange={(_, p) => setPage(p)}
        onRowsPerPageChange={(e) => { setSize(Number(e.target.value)); setPage(0); }} />
    </Box>
  );
}