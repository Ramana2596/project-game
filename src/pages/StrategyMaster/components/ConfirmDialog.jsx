/** Name: ConfirmDialog | Module: Strategy Master | Purpose: confirm risky actions | AI Tags: dialog, confirm */
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import { styles } from "../styles/strategyStyles";

export default function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel = "Cancel", onConfirm, onCancel }) {
  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{message}</DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button sx={styles.secondaryBtn} onClick={onCancel}>{cancelLabel}</Button>
        <Button sx={styles.primaryBtn} onClick={onConfirm}>{confirmLabel}</Button>
      </DialogActions>
    </Dialog>
  );
}