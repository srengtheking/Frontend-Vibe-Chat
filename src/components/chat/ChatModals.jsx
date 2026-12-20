import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import Close from '@mui/icons-material/Close';
import Lock from '@mui/icons-material/LockOutlined';
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined';
import Public from '@mui/icons-material/Public';
import ErrorOutline from '@mui/icons-material/ErrorOutlineOutlined';
import PersonAdd from '@mui/icons-material/PersonAddAlt';
import Copy from '@mui/icons-material/ContentCopy';
import Check from '@mui/icons-material/Check';
import Search from '@mui/icons-material/Search';
import PushPin from '@mui/icons-material/PushPinOutlined';
import Link from '@mui/icons-material/Link';

function CloseButton({ onClick, label = 'Close dialog' }) {
  return (
    <IconButton aria-label={label} onClick={onClick}>
      <Close />
    </IconButton>
  );
}

export function CreateRoomModal({
  open,
  onClose,
  name,
  setName,
  visibility,
  setVisibility,
  passcode,
  setPasscode,
  onSubmit,
}) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="create-room-title">
      <DialogTitle
        id="create-room-title"
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        Create Chat Room <CloseButton onClick={onClose} />
      </DialogTitle>
      <Box component="form" onSubmit={onSubmit}>
        <DialogContent>
          <Stack spacing={2}>
            <TextField
              slotProps={{ htmlInput: { maxLength: 40 } }}
              label="Room Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. design-critique"
              required
              autoFocus
            />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Visibility
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={visibility}
                onChange={(_, value) => value && setVisibility(value)}
                aria-label="Room visibility"
              >
                <ToggleButton value="public" aria-label="Public">
                  <Public sx={{ mr: 0.5 }} />
                  Public
                </ToggleButton>
                <ToggleButton value="passcode" aria-label="Passcode">
                  <Lock sx={{ mr: 0.5 }} />
                  Passcode
                </ToggleButton>
                <ToggleButton value="private" aria-label="Private">
                  <VisibilityOff sx={{ mr: 0.5 }} />
                  Private
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
            {visibility === 'passcode' && (
              <TextField
                type="password"
                label="Room Passcode"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                placeholder="Enter a passcode"
                required
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!name.trim()}>
            Create Room
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export function InviteModal({ open, onClose, roomName, roomId }) {
  const [copied, setCopied] = useState(false);
  const inviteUrl = roomId
    ? `${window.location.origin}/chat?room=${roomId}`
    : `${window.location.origin}/chat`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access may be unavailable outside a secure context.
    }
  };

  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="invite-title">
      <DialogTitle id="invite-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Link color="primary" />
        Invite to {roomName}
        <Box sx={{ flex: 1 }} />
        <CloseButton onClick={onClose} label="Close invite dialog" />
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Share this link with teammates or friends so they can jump straight into this room.
          </Typography>
          <TextField
            value={inviteUrl}
            label="Invite URL"
            slotProps={{
              htmlInput: { readOnly: true },
              input: {
                endAdornment: (
                  <InputAdornment position="end">{copied && <Check color="success" />}</InputAdornment>
                ),
              },
            }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" onClick={handleCopy} startIcon={copied ? <Check /> : <Copy />}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function PasscodeModal({ open, onClose, value, setValue, error, onSubmit }) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="passcode-title">
      <DialogTitle id="passcode-title" sx={{ display: 'flex', alignItems: 'center' }}>
        <Lock color="primary" sx={{ mr: 1 }} />
        Enter Passcode
        <Box sx={{ flex: 1 }} />
        <CloseButton onClick={onClose} label="Close passcode dialog" />
      </DialogTitle>
      <Box component="form" onSubmit={onSubmit}>
        <DialogContent>
          <TextField
            type="password"
            label="Room Passcode"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Enter passcode"
            required
            autoFocus
            error={Boolean(error)}
            helperText={error}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!value.trim()}>
            Join Room
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export function RequestAccessModal({ open, onClose, onConfirm }) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="request-title">
      <DialogTitle id="request-title">
        <PersonAdd color="primary" sx={{ verticalAlign: 'middle', mr: 1 }} />
        Request Room Access
      </DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">
          This room is private. Send a request and the room creator can approve your access.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={onConfirm}>
          Send Request
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function SearchAndPinnedModal({ open, onClose, mode, messages, pinnedIds, onJumpToMessage, onUnpin }) {
  const [query, setQuery] = useState('');
  const filtered =
    mode === 'pinned'
      ? messages.filter((message) => pinnedIds.includes(message.id))
      : query.trim()
        ? messages.filter(
            (message) =>
              (message.content || '').toLowerCase().includes(query.trim().toLowerCase()) ||
              ((message.sender || message.guest)?.nickname || '')
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
          )
        : [];

  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="message-search-title" maxWidth="md">
      <DialogTitle id="message-search-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {mode === 'pinned' ? <PushPin color="primary" /> : <Search color="primary" />}
        {mode === 'pinned' ? `Pinned Messages (${filtered.length})` : 'Search Messages'}
        <Box sx={{ flex: 1 }} />
        <CloseButton onClick={onClose} />
      </DialogTitle>
      {mode === 'search' && (
        <DialogContent sx={{ pb: 1 }}>
          <TextField
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by keyword or sender..."
            autoFocus
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              },
            }}
          />
        </DialogContent>
      )}
      <DialogContent
        sx={{ pt: mode === 'search' ? 0 : undefined, minHeight: 120, maxHeight: '60dvh', overflowY: 'auto' }}
      >
        {!filtered.length ? (
          <Alert severity="info" icon={<ErrorOutline />}>
            {mode === 'pinned'
              ? 'No pinned messages in this conversation.'
              : query.trim()
                ? 'No matching messages found.'
                : 'Type to search messages in this conversation.'}
          </Alert>
        ) : (
          <List disablePadding>
            {filtered.map((message) => (
              <ListItem
                key={message.id}
                disablePadding
                secondaryAction={
                  mode === 'pinned' && <Button onClick={() => onUnpin(message.id)}>Unpin</Button>
                }
              >
                <ListItemButton
                  onClick={() => {
                    onJumpToMessage(message.id);
                    onClose();
                  }}
                  sx={{ borderRadius: 1 }}
                >
                  <ListItemText
                    slotProps={{ secondary: { noWrap: true } }}
                    primary={(message.sender || message.guest)?.nickname || 'User'}
                    secondary={message.content || 'Attachment'}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
    </Dialog>
  );
}
