import {
  Card,
  ButtonBase,
  Typography,
  Dialog,
  DialogTitle,
  IconButton,
  Box,
  DialogContent,
  Stack,
  FormControlLabel,
  Switch,
  TextField,
  Alert,
  DialogActions,
  Tooltip,
  Button,
} from '@mui/material';
import Close from '@mui/icons-material/Close';
import Attach from '@mui/icons-material/AddPhotoAlternateOutlined';
import Send from '@mui/icons-material/Send';
import { useState, useRef, useEffect } from 'react';

import useAuthStore from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';
import Avatar from './Avatar';

const MAX_LENGTH = 1000;
const MAX_FILE_MB = 10;

export default function CreatePost() {
  const { guest } = useAuthStore();
  const { createPost, error } = usePostStore();

  const [content, setContent] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState('');
  const [loading, setLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const fileInputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const textareaRef = useRef(null);

  const toast = (type, title, message) =>
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { type, title, message } }));

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    const file = files[0];
    if (files.length > 4 || (files.length > 1 && files.some((f) => !f.type.startsWith('image/')))) {
      usePostStore.setState({ error: 'Choose up to four photos or one video.' });
      e.target.value = '';
      return;
    }
    if (!file) return;

    if (files.some((f) => f.size > MAX_FILE_MB * 1024 * 1024)) {
      usePostStore.setState({ error: 'File too large. The limit is 10 MB per item.' });
      toast('error', 'File too large', `Please choose a file under ${MAX_FILE_MB}MB.`);
      e.target.value = '';
      return;
    }

    setMediaFile(files);
    usePostStore.setState({ error: null });
    setMediaType(file.type.startsWith('video/') ? 'video' : 'image');

    setMediaPreview(files.map((f) => URL.createObjectURL(f)));
    setIsFocused(true);
  };

  useEffect(() => () => mediaPreview?.forEach((url) => URL.revokeObjectURL(url)), [mediaPreview]);
  const handleRemoveMedia = () => {
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const reset = () => {
    setContent('');
    handleRemoveMedia();
    setIsFocused(false);
    setAnonymous(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if ((!content.trim() && !mediaFile) || loading) return;

    setLoading(true);
    const success = await createPost(content, mediaFile, anonymous);
    setLoading(false);

    if (success) {
      reset();
      setOpen(false);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleSubmit(e);
  };

  const canPost = !loading && (content.trim() || mediaFile);
  const expanded = isFocused || content.trim() || mediaFile;
  const remaining = MAX_LENGTH - content.length;
  const nearLimit = remaining <= 100;

  return (
    <Card sx={{ p: 2 }}>
      <ButtonBase
        onClick={() => setOpen(true)}
        sx={{ width: 1, justifyContent: 'flex-start', gap: 1.5, borderRadius: 1, textAlign: 'left' }}
      >
        <Avatar name={guest?.nickname} avatarUrl={guest?.avatar_url} />
        <Typography
          sx={{ bgcolor: 'action.hover', borderRadius: 5, py: 1, px: 2, flex: 1, color: 'text.secondary' }}
        >
          What's on your mind?
        </Typography>
      </ButtonBase>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="composer-title">
        <DialogTitle
          id="composer-title"
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          Create post
          <IconButton aria-label="Close" onClick={() => setOpen(false)}>
            <Close />
          </IconButton>
        </DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent sx={{ pt: 0 }}>
            <Stack spacing={2}>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5 }}>
                <Avatar name={guest?.nickname} avatarUrl={guest?.avatar_url} />
                <FormControlLabel
                  label="Post anonymously"
                  control={<Switch checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />}
                />
              </Stack>
              <TextField
                autoFocus
                multiline
                minRows={3}
                maxRows={9}
                inputRef={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => setIsFocused(true)}
                placeholder={mediaFile ? 'Add a description (optional)' : 'Write a post'}
                slotProps={{ htmlInput: { maxLength: MAX_LENGTH, 'aria-label': 'Write a post' } }}
              />
              {mediaPreview && (
                <Box sx={{ position: 'relative' }}>
                  {mediaType === 'video' ? (
                    <Box component="video" controls src={mediaPreview[0]} sx={{ width: 1 }} />
                  ) : (
                    mediaPreview.map((url) => (
                      <Box
                        key={url}
                        component="img"
                        src={url}
                        alt="Upload preview"
                        sx={{ width: 1, maxHeight: 288, objectFit: 'contain' }}
                      />
                    ))
                  )}
                  <IconButton
                    aria-label="Remove attachment"
                    onClick={handleRemoveMedia}
                    sx={{
                      position: 'absolute',
                      right: 8,
                      top: 8,
                      bgcolor: 'background.paper',
                      '&:hover': { bgcolor: 'background.paper' },
                    }}
                  >
                    <Close />
                  </IconButton>
                </Box>
              )}
              <input
                hidden
                multiple
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                ref={fileInputRef}
              />
              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ flexWrap: 'wrap' }}>
            <Tooltip title="Attach image or video">
              <IconButton
                aria-label="Attach image or video"
                color="primary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Attach />
              </IconButton>
            </Tooltip>
            {expanded && (
              <Typography
                aria-live="polite"
                variant="caption"
                color={nearLimit ? 'warning.main' : 'text.secondary'}
              >
                {remaining}
              </Typography>
            )}
            <Box sx={{ flex: 1 }} />
            {(content.trim() || mediaFile) && <Button onClick={reset}>Cancel</Button>}
            <Button disabled={!canPost} variant="contained" type="submit" endIcon={<Send />}>
              {loading ? 'Posting' : 'Post'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Card>
  );
}
