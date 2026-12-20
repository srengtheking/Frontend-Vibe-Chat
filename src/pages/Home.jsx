import client from '../api/client';
import useAuthStore from '../store/useAuthStore';
import Avatar from '../components/Avatar';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, List, ListItemButton, ListItemText, Stack, Tabs, Tab, Button, Alert } from '@mui/material';
import usePostStore from '../store/usePostStore';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';

import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

function People({ q }) {
  const [people, set] = useState(null);
  const open = useAuthStore((s) => s.openUserProfile);
  useEffect(() => {
    const controller = new AbortController();
    client
      .get('/people', { params: { q }, signal: controller.signal })
      .then((r) => set(r.data))
      .catch(() => {
        if (!controller.signal.aborted) set(false);
      });
    return () => controller.abort();
  }, [q]);
  return (
    <Card>
      <List>
        {people === null
          ? 'Searching...'
          : people === false
            ? 'Search failed'
            : !people.length
              ? 'No people found'
              : people.map((p) => (
                  <ListItemButton key={p.id} onClick={() => open(p.id)} sx={{ gap: 1.5 }}>
                    <Avatar name={p.nickname} avatarUrl={p.avatar_url} />
                    <ListItemText primary={p.nickname} secondary={'@' + p.username} />
                  </ListItemButton>
                ))}
      </List>
    </Card>
  );
}
export default function Home() {
  const [tab, choose] = useState('Posts');
  const { posts, fetchPosts, currentPage, hasMore, searchQuery, loading } = usePostStore();

  const pending = usePostStore((s) => s.pending),
    error = usePostStore((s) => s.error);
  const start = useRef(null);
  function refresh() {
    usePostStore.setState({ pending: [] });
    fetchPosts(1, searchQuery, false);
    window.scrollTo(0, 0);
  }
  const observer = useRef();

  // Last element callback for infinite scroll detection
  const lastPostElementRef = useCallback(
    (node) => {
      if (observer.current) observer.current.disconnect();
      if (loading || error || !node || !hasMore) return;

      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          fetchPosts(currentPage, searchQuery, true);
        }
      });

      if (node) observer.current.observe(node);
    },
    [error, loading, hasMore, currentPage, searchQuery, fetchPosts],
  );

  // Fetch posts on mount and when search changes
  useEffect(() => {
    usePostStore.setState({ pending: [] });
    fetchPosts(1, searchQuery, false);
  }, [fetchPosts, searchQuery]);

  return (
    <Stack
      onTouchStart={(e) => {
        start.current = window.scrollY <= 0 ? e.touches[0].clientY : null;
      }}
      onTouchEnd={(e) => {
        if (start.current !== null && e.changedTouches[0].clientY - start.current > 90 && !loading) refresh();
      }}
      spacing={2}
    >
      {searchQuery ? (
        <Tabs value={tab} onChange={(_, v) => choose(v)}>
          {['Posts', 'People'].map((t) => (
            <Tab key={t} label={t} value={t} />
          ))}
        </Tabs>
      ) : (
        <CreatePost />
      )}
      {searchQuery && tab === 'People' ? (
        <People key={searchQuery} q={searchQuery} />
      ) : (
        <>
          {!!pending?.length && (
            <Button
              variant="contained"
              sx={{
                position: 'fixed',
                left: '50%',
                transform: 'translateX(-50%)',
                top: 90,
                zIndex: 1000,
                borderRadius: 5,
              }}
              onClick={refresh}
            >
              New posts ({pending.length})
            </Button>
          )}
          {error && (
            <Alert severity="error" action={<Button onClick={refresh}>Retry</Button>}>
              {error}
            </Alert>
          )}
          <Stack spacing={2}>
            {posts.length > 0 ? (
              posts.map((post, index) => {
                const isLast = posts.length === index + 1;
                return (
                  <div ref={isLast ? lastPostElementRef : null} key={post.id}>
                    <PostCard post={post} />
                  </div>
                );
              })
            ) : !loading && !error ? (
              <EmptyState
                title={searchQuery ? 'No search results' : 'Your Feed is Empty'}
                message={
                  searchQuery
                    ? 'Try searching for a different keyword.'
                    : 'Share the first post with the community.'
                }
              />
            ) : null}

            {/* Loading Indicator */}
            {loading && (
              <Stack spacing={2}>
                {Array.from({ length: posts.length > 0 ? 1 : 3 }).map((_, i) => (
                  <LoadingSkeleton key={i} />
                ))}
              </Stack>
            )}
          </Stack>
        </>
      )}
    </Stack>
  );
}
