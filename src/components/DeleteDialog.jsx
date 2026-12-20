import { Dialog, DialogActions, DialogTitle, Button } from '@mui/material';
export default function DeleteDialog({ item, onCancel, onConfirm, open }) {
  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" aria-labelledby="delete-title">
      <DialogTitle id="delete-title">Are you sure you want to delete this {item}?</DialogTitle>
      <DialogActions>
        <Button autoFocus onClick={onCancel}>
          Cancel
        </Button>
        <Button color="error" variant="contained" onClick={onConfirm}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
