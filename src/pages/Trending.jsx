import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Box, Card, Stack, Typography } from '@mui/material';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Flame from '@mui/icons-material/LocalFireDepartment';
import usePostStore from '../store/usePostStore';
import PostCard from '../components/PostCard';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function Trending() {
  const { trendingPosts, fetchTrending, loading } = usePostStore();

  useEffect(() => {
    fetchTrending();
  }, [fetchTrending]);

  return (
    <Stack component={motion.div} spacing={2} sx={{ maxWidth: 680, mx: 'auto' }}>
      <Card sx={{ p: 3 }}>
        <Stack sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2 }} direction="row">
          <Box>
            <Typography variant="h5" component="h1">
              <Flame color="error" sx={{ verticalAlign: 'middle', mr: 1 }} />
              Trending Feed
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Top interactions and discussions in the community right now.
            </Typography>
          </Box>
          <TrendingUp sx={{ fontSize: 36, color: 'text.secondary' }} aria-hidden="true" />
        </Stack>
      </Card>
      <Stack spacing={2}>
        {loading && trendingPosts.length === 0 ? (
          Array.from({ length: 3 }, (_, index) => <LoadingSkeleton key={index} />)
        ) : trendingPosts.length ? (
          trendingPosts.map((post, index) => (
            <Box key={post.id} sx={{ position: 'relative' }}>
              <Typography
                component="span"
                sx={{
                  position: 'absolute',
                  top: -4,
                  left: -4,
                  zIndex: 1,
                  display: 'grid',
                  placeItems: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: 1,
                  bgcolor: 'error.main',
                  color: 'error.contrastText',
                  fontWeight: 700,
                }}
              >
                {index + 1}
              </Typography>
              <PostCard post={post} />
            </Box>
          ))
        ) : (
          <EmptyState
            title="No Trending Posts Yet"
            message="Check back later after posts start receiving likes and comments."
          />
        )}
      </Stack>
    </Stack>
  );
}
