import DeleteDialog from './DeleteDialog';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  TextField,
  Box,
  Typography,
  List,
  ListItem,
  Button,
  Stack,
} from '@mui/material';
import { useState, useEffect, useCallback, useRef } from 'react';
import client from '../api/client';
import useAuthStore from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';
import CommentForm from './CommentForm';
import Avatar from './Avatar';
import { timeAgo } from '../utils/timeAgo';

export default function CommentList({ postId }) {
  const { guest, openUserProfile } = useAuthStore();
  const [rows, set] = useState([]),
    [cursor, next] = useState(null),
    [reply, target] = useState(null),
    [error, fail] = useState(false);
  const pages = useRef(1),
    version = useRef(0);
  const reload = useCallback(async () => {
    const key = ++version.current;
    try {
      let cursor = null,
        items = [];
      for (let i = 0; i < pages.current; i++) {
        const { data } = await client.get('/comments/' + postId, { params: { cursor } });
        items.push(...data.data);
        cursor = data.meta.next_cursor;
        if (!cursor) break;
      }
      if (key === version.current) {
        set(items);
        next(cursor);
        fail(false);
      }
    } catch {
      fail(true);
    }
  }, [postId]);
  useEffect(() => {
    const refresh = (e) => {
      if (e.detail === postId) reload();
    };
    window.addEventListener('thread', refresh);
    Promise.resolve().then(reload);
    return () => window.removeEventListener('thread', refresh);
  }, [postId, reload]);
  function change(id, fn) {
    set((rows) =>
      rows
        .map((c) => ({ ...c, replies: c.replies?.map((r) => (r.id === id ? fn(r) : r)).filter(Boolean) }))
        .map((c) => (c.id === id ? fn(c) : c))
        .filter(Boolean),
    );
  }
  function pending(content, parent) {
    const id = crypto.randomUUID(),
      draft = { id, content, guest, pending: true };
    if (parent) change(parent, (c) => ({ ...c, replies: [...(c.replies || []), draft] }));
    else set((rows) => [draft, ...rows]);
    return () => change(id, () => null);
  }
  async function refresh() {
    target(null);
    reload();
    try {
      usePostStore.getState().syncPost((await client.get('/posts/' + postId)).data.data);
    } catch {
      fail(true);
    }
  }
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  async function act(c, kind, content = null) {
    const path = '/comments/' + c.id;
    if (kind === 'edit' && !content?.trim()) return;
    change(c.id, (row) =>
      kind === 'delete'
        ? null
        : kind === 'edit'
          ? { ...row, content }
          : { ...row, liked: !row.liked, likes_count: row.likes_count + (row.liked ? -1 : 1) },
    );
    try {
      await (kind === 'like'
        ? client.post(path + '/like')
        : kind === 'edit'
          ? client.put(path, { content })
          : client.delete(path));
      refresh();
    } catch {
      await reload();
      fail(true);
    }
  }
  function render(c, nested = false) {
    return (
      <ListItem disableGutters key={c.id} sx={{ display: 'block', pl: nested ? 2.5 : 0, py: 0.5 }}>
        <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Button color="inherit" onClick={() => openUserProfile(c.guest.id)} sx={{ gap: 1, p: 0 }}>
            <Avatar size="sm" name={c.guest.nickname} avatarUrl={c.guest.avatar_url} />
            {c.guest.nickname}
          </Button>
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
            {c.content}
          </Typography>
        </Box>
        {c.pending ? (
          'Sending...'
        ) : (
          <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
            <Typography variant="caption" color="text.secondary">
              {timeAgo(c.created_at)}
            </Typography>
            <Button size="small" aria-pressed={c.liked} onClick={() => act(c, 'like')}>
              {c.liked ? 'Unlike' : 'Like'} {c.likes_count}
            </Button>
            {!nested && (
              <Button size="small" onClick={() => target(reply === c.id ? null : c.id)}>
                Reply
              </Button>
            )}
            {guest.id === c.guest.id && (
              <Button size="small" onClick={() => setEditing({ comment: c, value: c.content })}>
                Edit
              </Button>
            )}
            {(guest.is_admin || guest.id === c.guest.id) && (
              <Button color="error" size="small" onClick={() => setDeleting(c)}>
                Delete
              </Button>
            )}
          </Stack>
        )}
        {c.replies?.length > 0 && <List disablePadding>{c.replies.map((r) => render(r, true))}</List>}
        {reply === c.id && (
          <CommentForm
            postId={postId}
            parentId={c.id}
            placeholder="Write a reply"
            onPending={pending}
            onCommentAdded={refresh}
          />
        )}
      </ListItem>
    );
  }
  return (
    <Box>
      <CommentForm postId={postId} onPending={pending} onCommentAdded={refresh} />
      {error && <Button onClick={reload}>Update failed. Retry</Button>}
      <DeleteDialog
        item="comment"
        open={!!deleting}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          setDeleting(null);
          act(deleting, 'delete');
        }}
      />
      <Dialog open={!!editing} onClose={() => setEditing(null)} aria-labelledby="edit-comment">
        <DialogTitle id="edit-comment">Edit comment</DialogTitle>
        <DialogContent>
          <TextField
            sx={{ mt: 1 }}
            autoFocus
            label="Comment"
            multiline
            minRows={2}
            value={editing?.value ?? ''}
            onChange={(e) => setEditing({ ...editing, value: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!editing?.value?.trim()}
            onClick={() => {
              act(editing.comment, 'edit', editing.value);
              setEditing(null);
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <List>{rows.map((c) => render(c))}</List>
      {cursor && (
        <Button
          onClick={() => {
            pages.current++;
            reload();
          }}
        >
          View more comments
        </Button>
      )}
    </Box>
  );
}
