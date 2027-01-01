// Module: Strategy Master | Purpose: page styles composed from UXLab tokens
import { buttonStyle, colors, masterTypo, tableStyle } from "../../../ux/styles";

const focus = { "&.Mui-focusVisible": { outline: `3px solid ${colors.primaryLight}`, outlineOffset: 2 } };
const head = tableStyle.columnHeaderAccent(colors.primary);

export const styles = {
  primaryBtn: { ...buttonStyle.primary, ...focus },
  secondaryBtn: { ...buttonStyle.secondary, ...focus },
  textBtn: { ...buttonStyle.text, ...focus },
  rowBtn: { ...buttonStyle.text, ...focus, py: 0, minHeight: 30 },
  container: {
    ...tableStyle.container,
    borderTop: `3px solid ${colors.primary}`,
    boxShadow: `0 4px 16px ${colors.primary}14`,
  },
  toolbar: { ...tableStyle.toolbar, mb: 0, px: 2, py: 1 },
  scroll: { maxHeight: "calc(100vh - 250px)", minHeight: 200 },
  header: {
    ...head,
    "& .MuiTableCell-root": {
      ...head["& .MuiTableCell-root"],
      fontSize: masterTypo.h6.fontSize, // 1rem, up from 0.85rem
      py: 0.75,
    },
  },
  cells: {
    "& .MuiTableCell-root": { ...tableStyle.cell, fontSize: "0.875rem", lineHeight: 1.4, py: 0.25 },
  },
  row: { ...tableStyle.row, "&:hover": { backgroundColor: colors.primarySoft } },
  pager: {
    "& .MuiToolbar-root": { minHeight: "34px !important" }, // beats MUI's default height
    "& .MuiIconButton-root": { p: 0.25 },
    "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": { m: 0 },
  },
  field: {
    "& .MuiOutlinedInput-root.Mui-focused fieldset": { borderColor: colors.primary },
    "& label.Mui-focused": { color: colors.primary },
  },
};