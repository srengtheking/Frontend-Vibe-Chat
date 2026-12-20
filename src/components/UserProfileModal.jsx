import { useEffect } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import Close from '@mui/icons-material/Close';
import Chat from '@mui/icons-material/ForumOutlined';
import Calendar from '@mui/icons-material/CalendarMonthOutlined';
import Sparkles from '@mui/icons-material/AutoAwesomeOutlined';
import Book from '@mui/icons-material/ArticleOutlined';
import useAuthStore from '../store/useAuthStore';
import useDirectMessageStore from '../store/useDirectMessageStore';
import { useNavigate } from 'react-router-dom';
import PostCard from './PostCard';
import Avatar from './Avatar';
import EmptyState from './EmptyState';

export default function UserProfileModal() {
  const navigate = useNavigate();
  const {
    guest: currentAuthGuest,
    showUserProfileModal,
    viewedGuestId,
    viewedGuestProfile,
    viewedGuestPosts,
    viewedGuestPostsHasMore,
    viewedGuestPostsPage,
    viewedGuestLoading,
    fetchViewedGuestPosts,
    closeUserProfile,
  } = useAuthStore();
  const { fetchMessages, fetchConversations } = useDirectMessageStore();

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeUserProfile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeUserProfile]);

  const handleMessageClick = () => {
    if (!viewedGuestProfile) return;
    closeUserProfile();
    fetchMessages(viewedGuestProfile.id);
    fetchConversations();
    navigate('/chat');
  };

  const formatMemberSince = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleScroll = (event) => {
    const { scrollTop, scrollHeight, clientHeight } = event.target;
    if (
      scrollHeight - scrollTop <= clientHeight + 50 &&
      viewedGuestPostsHasMore &&
      viewedGuestId &&
      !viewedGuestLoading
    ) {
      fetchViewedGuestPosts(viewedGuestId, viewedGuestPostsPage + 1);
    }
  };

  const isSelf = currentAuthGuest?.id === viewedGuestId;

  return (
    <Dialog
      open={showUserProfileModal}
      onClose={closeUserProfile}
      maxWidth="md"
      aria-labelledby="guest-profile-title"
      scroll="paper"
    >
      <DialogTitle
        sx={{
          position: 'relative',
          p: { xs: 2, sm: 3 },
          pr: 7,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        <IconButton
          aria-label="Close profile"
          onClick={closeUserProfile}
          sx={{ position: 'absolute', top: 8, right: 8, color: 'inherit' }}
        >
          <Close />
        </IconButton>
        <Stack sx={{ alignItems: 'center' }} direction={{ xs: 'column', md: 'row' }} spacing={2.5}>
          <Avatar size="xl" name={viewedGuestProfile?.nickname} avatarUrl={viewedGuestProfile?.avatar_url} />
          <Box sx={{ flex: 1, minWidth: 0, textAlign: { xs: 'center', md: 'left' } }}>
            <Stack
              sx={{ alignItems: { xs: 'center', md: 'center' } }}
              direction={{ xs: 'column', md: 'row' }}
              spacing={1}
            >
              <Typography id="guest-profile-title" variant="h5" noWrap>
                {viewedGuestProfile?.nickname || 'Anonymous Guest'}
              </Typography>
              {isSelf && (
                <Chip
                  icon={<Sparkles />}
                  label="You"
                  size="small"
                  sx={{ color: 'inherit', bgcolor: 'rgba(255,255,255,.16)' }}
                />
              )}
            </Stack>
            {viewedGuestProfile?.bio && (
              <Typography sx={{ mt: 0.5, overflowWrap: 'anywhere' }}>{viewedGuestProfile.bio}</Typography>
            )}
            <Stack
              direction="row"
              spacing={2}
              sx={{ justifyContent: { xs: 'center', md: 'flex-start' }, flexWrap: 'wrap', mt: 1 }}
            >
              <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Calendar fontSize="inherit" />
                Member since {formatMemberSince(viewedGuestProfile?.created_at)}
              </Typography>
              <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Book fontSize="inherit" />
                {viewedGuestProfile?.posts_count || 0} posts
              </Typography>
            </Stack>
          </Box>
          {!isSelf && (
            <Button
              onClick={handleMessageClick}
              variant="contained"
              color="inherit"
              startIcon={<Chat />}
              sx={{
                flexShrink: 0,
                bgcolor: 'background.paper',
                color: 'accent.main',
                '&:hover': { bgcolor: 'background.default' },
              }}
            >
              Chat Personal
            </Button>
          )}
        </Stack>
      </DialogTitle>
      <DialogContent
        onScroll={handleScroll}
        sx={{ p: { xs: 2, sm: 3 }, bgcolor: 'background.default', minHeight: 240 }}
      >
        <Stack spacing={2}>
          <Typography sx={{ fontWeight: 700 }} variant="overline">
            Posts Timeline
          </Typography>
          {viewedGuestLoading && viewedGuestPosts.length === 0 ? (
            <Stack spacing={1}>
              <Skeleton height={120} />
              <Skeleton height={120} />
            </Stack>
          ) : viewedGuestPosts.length > 0 ? (
            <Stack spacing={2}>
              {viewedGuestPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
              {viewedGuestPostsHasMore && <Skeleton height={48} />}
            </Stack>
          ) : (
            <EmptyState icon={Book} title="No posts shared by this guest yet" message="" />
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
