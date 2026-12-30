import { useEffect, useState } from "react";
import {
  Button,
  Checkbox,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from "@mui/material";
import { getStrategyMaster } from "../services/service";
import { pageConstants } from "../constants/pageConstants";
import { useLoading } from "../../../hooks/loadingIndicatorContext";
import { useUser } from "../../../core/access/userContext";

// Editable columns: row key, header label, input type
// valueKey: row field that stores the selected code (when it differs from key)
const COLS = [
  { key: "Strategy", label: "Strategy Description", type: "text" },
  { key: "Business_Enabler", valueKey: "BE_Code", label: "Business Enabler", type: "select", },
  { key: "Cost_Type", label: "Cost Type", type: "select" },
  { key: "Exclusive_Group", label: "Exclusive Group", type: "text" },
  { key: "Usage_Status", label: "Usage Status", type: "text", readOnly: true },
];

// An empty row for the Add form
const blankRow = () => ({
  Strategy: "",
  Business_Enabler: "",
  BE_Code: "",
  Cost_Type: "",
  Exclusive_Group: "",
  Usage_Status: "",
});

const valKey = (col) => col.valueKey ?? col.key;

// Table with three modes: view, add and edit (modify)
export default function PageTable({
  tableData,
  isEnableTableActions,
  onSubmitApiCall,
}) {
  const { userInfo } = useUser();
  const { setIsLoading } = useLoading();
  const gameId = userInfo?.gameId;
  const text = pageConstants.contentSection;

  const [mode, setMode] = useState("view");
  const [draft, setDraft] = useState([]);
  const [opts, setOpts] = useState({ Business_Enabler: [], Cost_Type: [] });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Loads dropdown options once gameId is available
  useEffect(() => {
    if (!gameId) return;

    const loadOptions = async () => {
      try {
        setIsLoading(true);
        const [enablers, costTypes] = await Promise.all([
          getStrategyMaster({ gameId, cmdLine: "Get_Enabler" }),
          getStrategyMaster({ gameId, cmdLine: "Get_Cost_Type" }),
        ]);
        setOpts({
          Business_Enabler: (enablers.data ?? []).map((d) => ({
            value: d?.BE_Code ?? d?.Business_Enabler,
            label: d?.Business_Enabler,
          })),
          Cost_Type: (costTypes.data ?? []).map((d) => ({
            value: d?.Cost_Type,
            label: d?.Description ?? d?.Cost_Type,
          })),
        });
      } catch (error) {
        console.error("Error fetching dropdown options:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadOptions();
  }, [gameId]);

  // Mode switches
  const startAdd = () => {
    setDraft([blankRow()]);
    setFormError("");
    setMode("add");
  };

  const startEdit = () => {
    setDraft(tableData.map((row) => ({ ...row, deleted: false })));
    setFormError("");
    setMode("edit");
  };

  const cancel = () => {
    setDraft([]);
    setFormError("");
    setMode("view");
  };

  // Updates one field of one draft row
  const setCell = (i, key, val) =>
    setDraft((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [key]: val } : row))
    );

  // Sends added, changed or deleted rows to the parent
  const submit = async () => {
    if (isSubmitting) return;

    const withCode = (row) => ({
      ...row,
      BE_Code:
        row.BE_Code ||
        opts.Business_Enabler.find((o) => o.label === row.Business_Enabler)
          ?.value,
    });

    const prepared = draft.map(withCode);
    const activeRows = prepared.filter((row) => !row.deleted);

    if (activeRows.some((row) => !row.Strategy?.trim())) {
      setFormError("Strategy Description is required");
      return;
    }

    let added = [];
    let changed = [];
    let removed = [];

    if (mode === "add") {
      added = prepared.filter((row) => COLS.some((c) => row[valKey(c)]));
      if (!added.length) {
        setFormError("Enter at least one strategy");
        return;
      }
    } else {
      removed = prepared.filter((row) => row.deleted);
      changed = prepared.filter(
        (row, i) =>
          !row.deleted &&
          COLS.some((c) => row[valKey(c)] !== tableData[i]?.[valKey(c)])
      );

      if (!changed.length && !removed.length) {
        setFormError("No changes to save");
        return;
      }
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      await onSubmitApiCall(
        mode === "add" ? added : changed,
        removed,
        mode !== "add"
      );
      cancel();
    } catch (error) {
      setFormError(error?.message || "Unable to save Strategy Master data");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Shows the label for a select value in view mode
  const labelOf = (key, val) =>
    opts[key]?.find((o) => o.value === val)?.label ?? val;

  // Renders one input cell (dropdown or text box)
  const renderInput = (row, i, col) => {
    const list = opts[col.key] ?? [];
    const current =
      row[valKey(col)] ||
      list.find((o) => o.label === row[col.key])?.value ||
      "";
    const onPick = (code) => {
      setCell(i, valKey(col), code);
      if (col.valueKey) {
        setCell(i, col.key, list.find((o) => o.value === code)?.label ?? "");
      }
    };

    if (col.readOnly) return row[col.key] ?? "";
    return col.type === "select" ? (
      <TextField
        select
        fullWidth
        size="small"
        value={list.some((o) => o.value === current) ? current : ""}
        onChange={(e) => onPick(e.target.value)}
      >
        {list.map((o) => (
          <MenuItem key={o.value} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    ) : (
      <TextField
        fullWidth
        size="small"
        value={row[col.key] ?? ""}
        onChange={(e) => setCell(i, col.key, e.target.value)}
      />
    );
  };

  const isView = mode === "view";
  const rows = isView ? tableData : draft;

  return (
    <div>
      {/* Action buttons */}
      <Stack direction="row" spacing={2} justifyContent="center" m={2}>
        <Button
          className="standard-button-primary-button"
          disabled={!isEnableTableActions || !isView}
          onClick={startAdd}
        >
          {text.addBtnLabel}
        </Button>
        <Button
          className="standard-button-secondary-button"
          disabled={!isEnableTableActions || !isView}
          onClick={startEdit}
        >
          {text.modifyBtnLabel}
        </Button>
        <Button
          className="standard-button-primary-button"
          disabled={isView || isSubmitting}
          onClick={submit}
        >
          {text.saveBtnLabel}
        </Button>
        <Button
          className="standard-button-secondary-button"
          disabled={isView || isSubmitting}
          onClick={cancel}
        >
          {text.cancelBtnLabel}
        </Button>
      </Stack>

      {formError && (
        <div style={{ color: "red", textAlign: "center" }}>{formError}</div>
      )}

      {/* Table for the current mode */}
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {mode !== "add" && <TableCell>Strategy Id</TableCell>}
              {COLS.map((c) => (
                <TableCell key={c.key}>{c.label}</TableCell>
              ))}
              {mode === "edit" && <TableCell>Delete</TableCell>}
              {mode === "add" && <TableCell />}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={row.Strategy_Id ?? i}>
                {mode !== "add" && <TableCell>{row.Strategy_Id}</TableCell>}
                {COLS.map((c) => (
                  <TableCell key={c.key}>
                    {isView
                      ? c.type === "select" && !c.valueKey
                        ? labelOf(c.key, row[c.key])
                        : row[c.key]
                      : renderInput(row, i, c)}
                  </TableCell>
                ))}
                {mode === "edit" && (
                  <TableCell>
                    <Checkbox
                      checked={!!row.deleted}
                      onChange={(e) => setCell(i, "deleted", e.target.checked)}
                    />
                  </TableCell>
                )}
                {mode === "add" && (
                  <TableCell>
                    <Button
                      disabled={draft.length === 1 || isSubmitting}
                      onClick={() =>
                        setDraft((prev) => prev.filter((_, idx) => idx !== i))
                      }
                    >
                      Remove
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Adds another blank row in Add mode */}
      {mode === "add" && (
        <Button
          sx={{ mt: 1 }}
          disabled={isSubmitting}
          onClick={() => setDraft((prev) => [...prev, blankRow()])}
        >
          Add row
        </Button>
      )}
    </div>
  );
}