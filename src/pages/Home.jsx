import client from '../api/client';
import useAuthStore from '../store/useAuthStore';
import Avatar from '../components/Avatar';
import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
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
    <section className="surface-card p-4 rounded-xl">
      {people === null
        ? 'Searching...'
        : people === false
          ? 'Search failed'
          : !people.length
            ? 'No people found'
            : people.map((p) => (
                <button key={p.id} className="flex gap-3 items-center p-2" onClick={() => open(p.id)}>
                  <Avatar name={p.nickname} avatarUrl={p.avatar_url} />
                  {p.nickname} @{p.username}
                </button>
              ))}
    </section>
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
    <motion.div
      onTouchStart={(e) => {
        start.current = window.scrollY <= 0 ? e.touches[0].clientY : null;
      }}
      onTouchEnd={(e) => {
        if (start.current !== null && e.changedTouches[0].clientY - start.current > 90 && !loading) refresh();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-5 mx-auto pb-12"
    >
      {/* Search and Filters */}

      {/* Write Post Section */}
      {searchQuery ? (
        <div className="flex gap-4">
          {['Posts', 'People'].map((t) => (
            <button
              key={t}
              className="font-bold aria-pressed:border-b-4 border-indigo-600"
              aria-pressed={tab === t}
              onClick={() => choose(t)}
            >
              {t}
            </button>
          ))}
        </div>
      ) : (
        <CreatePost />
      )}
      {searchQuery && tab === 'People' ? (
        <People key={searchQuery} q={searchQuery} />
      ) : (
        <>
          {!!pending?.length && (
            <div className="fixed left-1/2 -translate-x-1/2 top-24 z-30 text-center">
              <button className="btn-primary shadow-lg" onClick={refresh}>
                New posts ({pending.length})
              </button>
            </div>
          )}
          {error && (
            <button role="alert" className="surface-card rounded-xl p-4 w-full" onClick={refresh}>
              {error} Retry
            </button>
          )}

          {/* Feed List */}
          <div className="space-y-4">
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
              <div className="space-y-4">
                {Array.from({ length: posts.length > 0 ? 1 : 3 }).map((_, i) => (
                  <LoadingSkeleton key={i} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </motion.div>
  );
}
