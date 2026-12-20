import { Box, Stack, TextField, IconButton, Alert } from '@mui/material';
import Send from '@mui/icons-material/Send';
import { useState } from 'react';

import { commentService } from '../services/api';

export default function CommentForm({
  postId,
  parentId = null,
  onPending,
  onCommentAdded,
  placeholder = 'Write a comment...',
}) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() || loading) return;

    setLoading(true);
    const rollback = onPending?.(content, parentId);
    setError('');
    try {
      const res = await commentService.create(postId, content, parentId);
      setContent('');
      if (onCommentAdded) {
        onCommentAdded(res.data.data);
      }
    } catch (err) {
      const errMsg =
        err.response?.data?.errors?.content?.[0] ||
        err.response?.data?.message ||
        'Failed to submit comment.';
      setError(errMsg);
    } finally {
      rollback?.();
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
        <TextField
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={placeholder}
          slotProps={{ htmlInput: { maxLength: 500, 'aria-label': placeholder } }}
        />
        <IconButton
          aria-label="Send comment"
          color="primary"
          type="submit"
          disabled={loading || !content.trim()}
        >
          <Send />
        </IconButton>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
    </Box>
  );
}
