import { useEffect, useRef } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
  Tooltip,
} from '@mui/material';
import AttachFile from '@mui/icons-material/AttachFile';
import Mic from '@mui/icons-material/Mic';
import Send from '@mui/icons-material/Send';
import Close from '@mui/icons-material/Close';
import Reply from '@mui/icons-material/Reply';
import Edit from '@mui/icons-material/EditOutlined';
import InsertDriveFile from '@mui/icons-material/InsertDriveFileOutlined';

const formatDuration = (secs) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export default function ChatInput({
  text,
  onTextChange,
  onSubmit,
  selectedFile,
  filePreview,
  fileType,
  onFileSelect,
  onClearFile,
  uploadProgress,
  isRecording,
  recordingSeconds,
  onStartRecording,
  onCancelRecording,
  onStopRecording,
  replyingTo,
  onCancelReply,
  editingMessage,
  onCancelEdit,
  disabled,
}) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 140)}px`;
  }, [text]);

  useEffect(() => {
    if (replyingTo || editingMessage) textareaRef.current?.focus();
  }, [replyingTo, editingMessage]);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit(event);
    }
  };

  return (
    <Stack
      spacing={1}
      sx={{
        px: { xs: 1.5, sm: 2 },
        pt: 1.5,
        pb: 'max(12px, env(safe-area-inset-bottom))',
        borderTop: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        flexShrink: 0,
      }}
    >
      {replyingTo && (
        <Paper
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            p: 1,
            borderLeft: 2,
            borderColor: 'primary.main',
            bgcolor: 'action.hover',
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Reply color="primary" fontSize="small" />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700 }} variant="caption" noWrap>
                Replying to {(replyingTo.sender || replyingTo.guest)?.nickname || 'Message'}
              </Typography>
              <Typography sx={{ display: 'block' }} variant="caption" color="text.secondary" noWrap>
                {replyingTo.content || 'Attachment'}
              </Typography>
            </Box>
          </Stack>
          <IconButton aria-label="Cancel reply" onClick={onCancelReply}>
            <Close />
          </IconButton>
        </Paper>
      )}
      {editingMessage && (
        <Paper
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            p: 1,
            borderLeft: 2,
            borderColor: 'primary.main',
            bgcolor: 'action.selected',
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Edit color="primary" fontSize="small" />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700 }} variant="caption">
                Editing message
              </Typography>
              <Typography sx={{ display: 'block' }} variant="caption" color="text.secondary" noWrap>
                {editingMessage.content}
              </Typography>
            </Box>
          </Stack>
          <IconButton aria-label="Cancel edit" onClick={onCancelEdit}>
            <Close />
          </IconButton>
        </Paper>
      )}
      {selectedFile && (
        <Paper sx={{ p: 1.25, maxWidth: 360 }}>
          <Stack sx={{ alignItems: 'center' }} direction="row" spacing={1.5}>
            {filePreview && fileType === 'video' ? (
              <Box
                component="video"
                src={filePreview}
                sx={{ width: 44, height: 44, objectFit: 'cover', bgcolor: 'common.black', borderRadius: 1 }}
              />
            ) : filePreview && fileType === 'image' ? (
              <Box
                component="img"
                src={filePreview}
                alt="Upload preview"
                sx={{ width: 44, height: 44, objectFit: 'cover', bgcolor: 'action.hover', borderRadius: 1 }}
              />
            ) : (
              <InsertDriveFile color="primary" />
            )}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, display: 'block' }} variant="caption" noWrap>
                {selectedFile.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {(selectedFile.size / 1024).toFixed(0)} KB
              </Typography>
            </Box>
            <IconButton aria-label="Remove attachment" onClick={onClearFile}>
              <Close />
            </IconButton>
          </Stack>
          {typeof uploadProgress === 'number' && (
            <LinearProgress variant="determinate" value={uploadProgress} sx={{ mt: 1 }} />
          )}
        </Paper>
      )}
      {isRecording ? (
        <Alert
          severity="error"
          action={
            <Stack direction="row">
              <Button color="inherit" onClick={onCancelRecording}>
                Cancel
              </Button>
              <Button color="inherit" onClick={onStopRecording}>
                Send
              </Button>
            </Stack>
          }
        >
          Recording voice note · {formatDuration(recordingSeconds)}
        </Alert>
      ) : (
        <Stack
          sx={{ alignItems: 'flex-end' }}
          component="form"
          direction="row"
          spacing={1}
          onSubmit={onSubmit}
        >
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*,video/*,.pdf,.txt,.zip,.doc,.docx"
            onChange={onFileSelect}
            hidden
          />
          <Tooltip title="Attach image, video, or file">
            <span>
              <IconButton
                type="button"
                aria-label="Attach file"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || Boolean(editingMessage)}
                sx={{ bgcolor: 'action.hover' }}
              >
                <AttachFile />
              </IconButton>
            </span>
          </Tooltip>
          <TextField
            slotProps={{ htmlInput: { 'aria-label': 'Message input', maxLength: 1000 } }}
            inputRef={textareaRef}
            multiline
            minRows={1}
            maxRows={5}
            value={text}
            onChange={onTextChange}
            onKeyDown={handleKeyDown}
            placeholder={
              editingMessage
                ? 'Edit your message...'
                : selectedFile
                  ? 'Add a caption...'
                  : 'Message... (Enter to send, Shift+Enter for new line)'
            }
            disabled={disabled}
            sx={{ flex: 1, minWidth: 0, '& .MuiOutlinedInput-root': { bgcolor: 'action.hover' } }}
          />
          {!text.trim() && !selectedFile && !editingMessage ? (
            <Tooltip title="Record voice message">
              <span>
                <IconButton
                  type="button"
                  aria-label="Record voice message"
                  onClick={onStartRecording}
                  disabled={disabled}
                  color="primary"
                >
                  <Mic />
                </IconButton>
              </span>
            </Tooltip>
          ) : (
            <Tooltip title={editingMessage ? 'Save edit' : 'Send message'}>
              <span>
                <IconButton
                  type="submit"
                  aria-label={editingMessage ? 'Save edit' : 'Send message'}
                  disabled={disabled || (!text.trim() && !selectedFile)}
                  color="primary"
                >
                  <Send />
                </IconButton>
              </span>
            </Tooltip>
          )}
        </Stack>
      )}
    </Stack>
  );
}
