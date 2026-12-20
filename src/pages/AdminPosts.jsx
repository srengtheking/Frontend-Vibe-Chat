import DeleteDialog from '../components/DeleteDialog';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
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
import Favorite from '@mui/icons-material/FavoriteBorder';
import Forum from '@mui/icons-material/ForumOutlined';
import usePostStore from '../store/usePostStore';
import { adminService, postService } from '../services/api';

export default function AdminPosts() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const loadPosts = async (currentPage = 1, currentSearch = '') => {
    setLoading(true);
    try {
      const res = await adminService.getPosts(currentPage, currentSearch);
      setPosts(res.data.data);
      setPage(res.data.meta.current_page);
      setLastPage(res.data.meta.last_page);
      setError('');
    } catch (err) {
      console.error('Failed to load posts', err);
      setError('Could not load posts. Try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadPosts(page, search), 300);
    return () => clearTimeout(timer);
  }, [page, search]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    loadPosts(1, search);
  };

  const handleDeletePost = async (id) => {
    setDeletingId(id);
    try {
      await postService.delete(id);
      setPosts((current) => current.filter((post) => post.id !== id));
      usePostStore.setState((state) => ({ posts: state.posts.filter((post) => post.id !== id) }));
    } catch {
      setError('Failed to delete post.');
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
          Post Moderation
        </Typography>
        <Button component={Link} to="/admin">
          Back to Dashboard
        </Button>
      </Stack>
      <Box component="form" onSubmit={handleSearchSubmit} sx={{ display: 'flex', gap: 1 }}>
        <TextField
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by post content or author nickname..."
          slotProps={{
            htmlInput: { 'aria-label': 'Search posts' },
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
      </Box>
      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => loadPosts(page, search)}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}
      <TableContainer component={Card}>
        <Table aria-label="Posts for moderation">
          <TableHead>
            <TableRow>
              <TableCell>Post</TableCell>
              <TableCell>Activity</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={3}>Loading posts...</TableCell>
              </TableRow>
            ) : posts.length ? (
              posts.map((post) => (
                <TableRow key={post.id} hover>
                  <TableCell sx={{ minWidth: 200, maxWidth: 520 }}>
                    <Typography variant="subtitle2">{post.guest?.nickname || 'Unknown Guest'}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      ID: {post.id} · {new Date(post.created_at).toLocaleDateString()}
                    </Typography>
                    {post.content && (
                      <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                        {post.content}
                      </Typography>
                    )}
                    {post.media_url &&
                      (post.media_type === 'video' ? (
                        <Box
                          component="video"
                          src={post.media_url}
                          controls
                          sx={{ mt: 1, width: 1, maxWidth: 320, maxHeight: 192, bgcolor: 'common.black' }}
                        />
                      ) : (
                        <Box
                          component="img"
                          src={post.media_url}
                          alt="Post media attachment"
                          sx={{ mt: 1, maxWidth: 320, maxHeight: 192, objectFit: 'contain' }}
                        />
                      ))}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Stack sx={{ alignItems: 'center' }} direction="row" spacing={1}>
                      <Favorite fontSize="small" />
                      {post.likes_count}
                    </Stack>
                    <Stack sx={{ alignItems: 'center' }} direction="row" spacing={1}>
                      <Forum fontSize="small" />
                      {post.comments_count}
                    </Stack>
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      color="error"
                      aria-label={`Delete post ${post.id}`}
                      onClick={() => setPendingId(post.id)}
                      disabled={deletingId === post.id}
                    >
                      <Delete />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} align="center">
                  No posts found.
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
        item="post"
        open={pendingId !== null}
        onCancel={() => setPendingId(null)}
        onConfirm={() => {
          setPendingId(null);
          handleDeletePost(pendingId);
        }}
      />
    </Stack>
  );
}
