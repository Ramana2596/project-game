
// File: src/pages/UiAccess/UiAccess.jsx
// Purpose: Main page for managing Role ↔ UI Page Access

import React, { useState } from "react";
import {
  Box, Typography, Paper, Button, Stack,
  FormControl, InputLabel, Select, MenuItem,
  Checkbox, FormControlLabel
} from "@mui/material";
import { Save as SaveIcon, Close as CancelIcon } from "@mui/icons-material";
import ToastMessage from "../../components/ToastMessage.jsx";

import UiAccessTable from "./components/UiAccessTable.jsx";
import { useUiAccess } from "./hooks/useUiAccess.js";

const UiAccess = () => {

  /* ---------------- Hook ---------------- */
  const {
    rows,
    loading,
    columns,
    roles,
    domain,
    handleAssignedChange,
    bulkAssign,
    saveAccessData,
    cancelEdit,
    selectedRole,
    setSelectedRole,
    selectedDomain,
    setSelectedDomain,
    loadAccessByRole,
    showUnassignedOnly,
    setShowUnassignedOnly,
    hasChanges
  } = useUiAccess();

  /* ---------------- Toast State ---------------- */
  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: null
  });

  /* ---------------- Save Handler ---------------- */
  const onSaveClick = async () => {
    const res = await saveAccessData();
    const isSuccess = res.sucValue === 0;

    setToast({
      open: true,
      message: res.message,
      severity: isSuccess ? "success" : "error"
    });
  };

  /* ---------------- Constants for Bulk Actions ---------------- */
  const BULK_GRANT = 1;
  const BULK_REMOVE = 0;

  return (
    <Box sx={{ p: 4, backgroundColor: "#F8F9FA" }}>

      {/* ---------------- Title ---------------- */}
      <Typography variant="h4" sx={{ fontWeight: 700, color: "#0061F2", mb: 2 }}>
        UI Access Management
      </Typography>

      {/* ---------------- Toolbar ---------------- */}
      <Stack
        direction="row"
        spacing={2}
        sx={{
          mb: 2,
          alignItems: "center",
          justifyContent: "space-between"
        }}
      >

        {/* ---------------- Left: Filters ---------------- */}
        <Stack direction="row" spacing={2}>

          {/* Role Filter */}
          <FormControl sx={{ minWidth: 220 }}>
            <InputLabel id="role-label">Role</InputLabel>
            <Select
              labelId="role-label"
              value={selectedRole}
              label="Role"
              onChange={(e) => {
                const val = e.target.value;
                setSelectedRole(val);
                loadAccessByRole(val);
              }}
            >
              {roles?.map(r => (
                <MenuItem key={r.RL_Id} value={r.RL_Id}>
                  {r.Role}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Domain Filter */}
          <FormControl sx={{ minWidth: 220 }}>
            <InputLabel id="domain-label">Domain</InputLabel>
            <Select
              labelId="domain-label"
              value={selectedDomain}
              label="Domain"
              onChange={(e) => setSelectedDomain(e.target.value)}
            >
              <MenuItem value="">All</MenuItem>

              {domain?.map(d => (
                <MenuItem key={d.Domain_Code} value={d.Domain_Code}>
                  {d.Domain}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Show Unassigned Only */}
          <FormControlLabel
            control={
              <Checkbox
                checked={showUnassignedOnly}
                onChange={(e) => setShowUnassignedOnly(e.target.checked)}
              />
            }
            label="Show Unassigned Only"
          />

        </Stack>

        {/* ---------------- Right: Actions ---------------- */}
        <Stack direction="row" spacing={1} alignItems="center">

          {/* Bulk Grant */}
          <Button
            variant="outlined"
            size="small"
            onClick={() => bulkAssign(BULK_GRANT)}
          >
            Bulk Grant
          </Button>

          {/* Bulk Remove */}
          <Button
            variant="outlined"
            size="small"
            color="warning"
            onClick={() => bulkAssign(BULK_REMOVE)}
          >
            Bulk Remove
          </Button>

          {/* Save */}
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={onSaveClick}
            disabled={loading || !hasChanges}
          >
            Save
          </Button>

          {/* Cancel */}
          <Button
            variant="contained"
            startIcon={<CancelIcon />}
            color="secondary"
            onClick={cancelEdit}
            disabled={loading || !hasChanges}
          >
            Cancel
          </Button>

        </Stack>

      </Stack>

      {/* ---------------- Grid ---------------- */}
      <Paper
        elevation={10}
        sx={{
          borderRadius: "12px",
          border: "1px solid #DEE2E6",
          mt: 2
        }}
      >
        <Box sx={{ p: 2 }}>
          <UiAccessTable
            rows={rows}
            loading={loading}
            columns={columns}
            onCellChange={handleAssignedChange}
          />
        </Box>
      </Paper>

      {/* ---------------- Toast ---------------- */}
      <ToastMessage
        {...toast}
        onClose={() => setToast({ ...toast, open: false })}
      />

    </Box>
  );
};

export default UiAccess;
