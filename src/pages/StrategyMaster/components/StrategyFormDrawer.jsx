/**
 * Name: StrategyFormDrawer | Module: Strategy Master
 * Purpose: add or update one strategy | AI Tags: form, drawer, validation
 */
import { useState } from "react";
import {
  Box, Button, Drawer, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography,
} from "@mui/material";
import { colors, masterTypo } from "../../../ux/styles";
import { EMPTY_FORM, LIMITS, SHOW_EXCLUSIVE_GROUP } from "../constants/pageConstants";
import { styles } from "../styles/strategyStyles";
import ConfirmDialog from "./ConfirmDialog";

export default function StrategyFormDrawer({ record, rows, options, isBusy, onSave, onClose }) {
  const initial = record?.id
    ? {
        strategy: record.strategy, beCode: record.beCode, costType: record.costType,
        group: record.group, isCapital: record.isCapital, isActive: record.isActive,
      }
    : EMPTY_FORM;
  const [form, setForm] = useState(initial);
  const [tried, setTried] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);

  // Validation
  const name = form.strategy.trim().toLowerCase();
  const errors = {
    strategy: !name
      ? "Enter a strategy name"
      : rows.some((r) => r.id !== record.id && r.strategy.trim().toLowerCase() === name)
        ? "This strategy already exists"
        : "",
    beCode: form.beCode ? "" : "Select a business enabler",
    costType: form.costType ? "" : "Select a cost type",
    isCapital: typeof form.isCapital === "boolean" ? "" : "Set Capital strategy to Yes or No",
    isActive: typeof form.isActive === "boolean" ? "" : "Set Active to Yes or No",
  };
  const isDirty = JSON.stringify(form) !== JSON.stringify(initial);

  // Handlers
  const setValue = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const close = () => {
    if (isBusy) return;
    if (isDirty) setAskDiscard(true);
    else onClose();
  };
  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean) || isBusy) return;
    if (await onSave(form, record.id)) onClose();
  };

  // Field builders
  const field = (key, label, hint) => ({
    label,
    value: form[key],
    onChange: (e) => setValue(key, e.target.value),
    error: tried && Boolean(errors[key]),
    helperText: (tried && errors[key]) || hint || " ",
    fullWidth: true,
    sx: styles.field,
  });
  const select = (key, label, items) => (
    <TextField select required {...field(key, label)}>
      {items.map((o) => (
        <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
      ))}
    </TextField>
  );
  const toggle = (key, label) => (
    <FormControlLabel
      label={label}
      control={
        <Switch
          checked={form[key] === true}
          onChange={(e) => setValue(key, e.target.checked)}
          sx={{
            "& .Mui-checked": { color: colors.primary },
            "& .Mui-checked + .MuiSwitch-track": { backgroundColor: colors.primary },
          }}
        />
      }
    />
  );

  return (
    <Drawer anchor="right" open onClose={close} PaperProps={{ sx: { width: { xs: "100%", sm: 440 } } }}>
      <Box component="form" noValidate onSubmit={submit} sx={{ p: 3, display: "flex", flexDirection: "column", height: "100%" }}>
        <Typography sx={{ ...masterTypo.h5, color: colors.title, mb: 3 }}>
          {record.id ? `Update strategy ${record.id}` : "Add strategy"}
        </Typography>
        <Stack spacing={1} sx={{ flex: 1, overflowY: "auto", pt: 1 }}>
          <TextField
            required
            autoFocus
            inputProps={{ maxLength: LIMITS.strategy }}
            {...field("strategy", "Strategy name", `${form.strategy.length}/${LIMITS.strategy}`)}
          />
          {select("beCode", "Business enabler", options.enablers)}
          {select("costType", "Cost type", options.costTypes)}
          {SHOW_EXCLUSIVE_GROUP && (
            <TextField
              inputProps={{ maxLength: LIMITS.group }}
              {...field("group", "Exclusive group", "Optional, up to 2 characters")}
            />
          )}
          {toggle("isCapital", "Capital strategy")}
          {toggle("isActive", "Active")}
          {tried && (errors.isCapital || errors.isActive) && (
            <Typography role="alert" sx={{ ...masterTypo.caption, color: colors.error }}>
              {errors.isCapital || errors.isActive}
            </Typography>
          )}
        </Stack>
        <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ pt: 2 }}>
          <Button sx={styles.secondaryBtn} onClick={close} disabled={isBusy}>Cancel</Button>
          <Button type="submit" sx={styles.primaryBtn} disabled={isBusy || !isDirty}>
            {record.id ? "Save changes" : "Add strategy"}
          </Button>
        </Stack>
      </Box>
      <ConfirmDialog
        open={askDiscard}
        title="Discard changes?"
        message="Your unsaved changes will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={onClose}
        onCancel={() => setAskDiscard(false)}
      />
    </Drawer>
  );
}