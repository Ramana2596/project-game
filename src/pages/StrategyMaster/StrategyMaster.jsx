// Purpose: Main page that connects data, sections, form and messages.
import { useState } from "react";
import { Box } from "@mui/material";
import { layoutStyle } from "../../ux/styles";
import ToastMessage from "../../components/ToastMessage.jsx";
import useStrategyMaster from "./hooks/useStrategyMaster";
import StrategyHeader from "./components/StrategyHeader";
import StrategyTable from "./components/StrategyTable";
import StrategyFormDrawer from "./components/StrategyFormDrawer";
import ConfirmDialog from "./components/ConfirmDialog";

export default function StrategyMaster() {
  // State
  const data = useStrategyMaster();
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);

  // Apply the confirmed activate or deactivate
  const confirmToggle = async () => {
    const row = toggling;
    setToggling(null);
    await data.setActive(row, !row.isActive);
  };

  return (
    <Box sx={layoutStyle.pageContainer}>
      <StrategyHeader />
      <StrategyTable
        rows={data.rows}
        options={data.options}
        isBusy={data.isBusy}
        isReady={data.isReady}
        onAdd={() => setEditing({})}
        onEdit={setEditing}
        onToggle={setToggling}
        onReload={data.reload}
      />
      {editing && (
        <StrategyFormDrawer
          key={editing.id ?? "new"}
          record={editing}
          rows={data.rows}
          options={data.options}
          isBusy={data.isBusy}
          onSave={data.save}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.isActive ? "Deactivate strategy?" : "Activate strategy?"}
        message={toggling?.strategy}
        confirmLabel={toggling?.isActive ? "Deactivate" : "Activate"}
        onConfirm={confirmToggle}
        onCancel={() => setToggling(null)}
      />
      <ToastMessage {...data.toast} onClose={data.closeToast} />
    </Box>
  );
}