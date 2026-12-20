import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Button, Card, Stack, Typography } from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import ErrorOutline from '@mui/icons-material/ErrorOutlineOutlined';
import usePostStore from '../store/usePostStore';
import PostCard from '../components/PostCard';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function PostDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentPost, fetchPostById, loading, error } = usePostStore();

  useEffect(() => {
    if (id) fetchPostById(id);
  }, [id, fetchPostById]);

  return (
    <Stack spacing={2} sx={{ maxWidth: 680, mx: 'auto', pb: 6 }}>
      <Button startIcon={<ArrowBack />} onClick={() => navigate('/')}>
        Back to Feed
      </Button>
      {loading ? (
        <LoadingSkeleton />
      ) : error ? (
        <Card sx={{ p: 4 }}>
          <Stack sx={{ alignItems: 'center', textAlign: 'center' }} spacing={1.5}>
            <ErrorOutline color="error" sx={{ fontSize: 36 }} />
            <Typography variant="h6">Post Unavailable</Typography>
            <Typography color="text.secondary">
              {error || 'This post has been deleted or does not exist.'}
            </Typography>
            <Button variant="contained" onClick={() => navigate('/')}>
              Go back to feed
            </Button>
          </Stack>
        </Card>
      ) : currentPost ? (
        <Box>
          <PostCard post={currentPost} defaultShowComments />
        </Box>
      ) : (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">Loading post...</Typography>
        </Card>
      )}
    </Stack>
  );
}
