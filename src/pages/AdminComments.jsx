import DeleteDialog from '../components/DeleteDialog';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  IconButton,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import Search from '@mui/icons-material/Search';
import Delete from '@mui/icons-material/DeleteOutlined';
import { adminService, commentService } from '../services/api';

export default function AdminComments() {
  const [comments, setComments] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const loadComments = async (currentPage = 1, currentSearch = '') => {
    setLoading(true);
    try {
      const res = await adminService.getComments(currentPage, currentSearch);
      setComments(res.data.data);
      setPage(res.data.meta.current_page);
      setLastPage(res.data.meta.last_page);
      setError('');
    } catch (err) {
      console.error('Failed to load comments', err);
      setError('Could not load comments. Try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadComments(page, search), 300);
    return () => clearTimeout(timer);
  }, [page, search]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    loadComments(1, search);
  };

  const handleDeleteComment = async (id) => {
    setDeletingId(id);
    try {
      await commentService.delete(id);
      setComments((current) => current.filter((comment) => comment.id !== id));
    } catch {
      setError('Failed to delete comment.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Stack spacing={2} sx={{ pb: 4 }}>
      <Stack
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1 }}
        direction={{ xs: 'column', sm: 'row' }}
      >
        <Typography variant="h5" component="h1">
          Comment Moderation
        </Typography>
        <Button component={Link} to="/admin">
          Back to Dashboard
        </Button>
      </Stack>
      <Stack component="form" direction="row" spacing={1} onSubmit={handleSearchSubmit}>
        <TextField
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by comment content or author nickname..."
          slotProps={{
            htmlInput: { 'aria-label': 'Search comments' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            },
          }}
        />
        <Button type="submit" variant="contained">
          Search
        </Button>
      </Stack>
      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => loadComments(page, search)}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}
      <TableContainer component={Card}>
        <Table aria-label="Comments for moderation">
          <TableHead>
            <TableRow>
              <TableCell>Comment</TableCell>
              <TableCell>Post</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={3}>Loading comments...</TableCell>
              </TableRow>
            ) : comments.length ? (
              comments.map((comment) => (
                <TableRow key={comment.id} hover>
                  <TableCell sx={{ minWidth: 200, maxWidth: 520 }}>
                    <Typography variant="subtitle2">{comment.guest?.nickname || 'Unknown Guest'}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      ID: {comment.id} · Post ID: {comment.post_id} ·{' '}
                      {new Date(comment.created_at).toLocaleDateString()}
                    </Typography>
                    <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                      {comment.content}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 280, overflowWrap: 'anywhere' }}>
                    {comment.post?.content || 'Post unavailable'}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      color="error"
                      aria-label={`Delete comment ${comment.id}`}
                      onClick={() => setPendingId(comment.id)}
                      disabled={deletingId === comment.id}
                    >
                      <Delete />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} align="center">
                  No comments found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {lastPage > 1 && (
        <Stack sx={{ justifyContent: 'center', alignItems: 'center' }} direction="row" spacing={2}>
          <Button disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>
            Previous
          </Button>
          <Typography>
            Page {page} of {lastPage}
          </Typography>
          <Button
            disabled={page === lastPage}
            onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
          >
            Next
          </Button>
        </Stack>
      )}
      <DeleteDialog
        item="comment"
        open={pendingId !== null}
        onCancel={() => setPendingId(null)}
        onConfirm={() => {
          setPendingId(null);
          handleDeleteComment(pendingId);
        }}
      />
    </Stack>
  );
}
