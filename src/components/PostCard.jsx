import {
  Card,
  CardHeader,
  ButtonBase,
  Typography,
  Stack,
  Chip,
  Tooltip,
  IconButton,
  Menu,
  MenuItem,
  CardContent,
  Box,
  TextField,
  Dialog,
  DialogActions,
  Button,
  Divider,
  CardActions,
  Collapse,
} from '@mui/material';
import Check from '@mui/icons-material/Check';
import Close from '@mui/icons-material/Close';
import Edit from '@mui/icons-material/Edit';
import Delete from '@mui/icons-material/DeleteOutlined';
import Flag from '@mui/icons-material/OutlinedFlag';
import Share from '@mui/icons-material/ShareOutlined';
import Shield from '@mui/icons-material/ShieldOutlined';
import More from '@mui/icons-material/MoreHoriz';
import Copy from '@mui/icons-material/ContentCopy';
import Comment from '@mui/icons-material/ChatBubbleOutlined';
import Reactions, { Summary } from './Reactions';
import client from '../api/client';
import { Link } from 'react-router-dom';
import DeleteDialog from './DeleteDialog';
import { useState } from 'react';

import useAuthStore from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';
import CommentList from './CommentList';
import Avatar from './Avatar';
import { timeAgo, fullDate } from '../utils/timeAgo';

export default function PostCard({ post, defaultShowComments = false }) {
  const { guest, openUserProfile } = useAuthStore();
  const { deletePost, updatePost } = usePostStore();
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [loading, setLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const isOwner = post.mine || guest?.id === post.guest?.id;
  const isAdmin = guest?.is_admin;
  const canModify = isOwner || isAdmin;

  const [light, setLight] = useState(false);
  const url = location.origin + '/posts/' + post.id;
  const gallery = [post.media_url, ...(post.gallery || [])];
  const [slide, move] = useState(0);
  async function report() {
    setShowMenu(false);
    try {
      await client.post('/posts/' + post.id + '/report');
      window.dispatchEvent(
        new CustomEvent('app-toast', { detail: { type: 'success', message: 'Report received' } }),
      );
    } catch {
      window.dispatchEvent(
        new CustomEvent('app-toast', { detail: { type: 'error', message: 'Could not report post' } }),
      );
    }
  }
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editContent.trim() || loading) return;

    setLoading(true);
    const success = await updatePost(post.id, editContent);
    setLoading(false);

    if (success) {
      setIsEditing(false);
    }
  };

  const [deleting, setDeleting] = useState(false);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/posts/${post.id}`;
    const shareTitle = `Post by ${post.guest?.nickname || 'Anonymous'} | VibeChat`;
    const shareText = post.content ? post.content.substring(0, 100) : 'Check out this post on VibeChat!';

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          copyToClipboard(shareUrl);
        }
      }
    } else {
      copyToClipboard(shareUrl);
    }
  };

  const copyToClipboard = (url) => {
    navigator.clipboard.writeText(url).then(
      () => {
        window.dispatchEvent(
          new CustomEvent('app-toast', {
            detail: {
              type: 'success',
              message: 'Link copied to clipboard!',
              title: 'Shared!',
            },
          }),
        );
      },
      () => {
        window.dispatchEvent(
          new CustomEvent('app-toast', {
            detail: {
              type: 'error',
              message: 'Failed to copy link.',
              title: 'Error',
            },
          }),
        );
      },
    );
  };

  const [share, setShare] = useState(null);
  const name = post.guest?.nickname || 'Anonymous Guest';
  function view() {
    if (post.guest?.id) openUserProfile(post.guest.id);
  }
  const closeMenu = () => setShowMenu(false);
  const video = post.media_type === 'video';
  return (
    <Card component="article">
      <CardHeader
        avatar={
          <ButtonBase sx={{ borderRadius: 1 }} onClick={view} aria-label={'View ' + name + ' profile'}>
            <Avatar name={post.guest?.nickname} avatarUrl={post.guest?.avatar_url} />
          </ButtonBase>
        }
        title={
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <ButtonBase
              onClick={view}
              sx={{ fontWeight: 700, textAlign: 'left', minHeight: 40, overflowWrap: 'anywhere' }}
            >
              {name}
            </ButtonBase>
            {post.guest?.is_admin && (
              <Chip
                icon={<Shield />}
                size="small"
                label="Staff"
                sx={{ color: 'accent.main', bgcolor: 'action.selected' }}
              />
            )}
          </Stack>
        }
        subheader={
          <Tooltip title={fullDate(post.created_at)}>
            <Typography component="time" dateTime={post.created_at} variant="caption">
              {timeAgo(post.created_at)}
            </Typography>
          </Tooltip>
        }
        sx={{
          pb: 1,
          '& .MuiCardHeader-content': { minWidth: 0 },
          '& .MuiCardHeader-subheader': { mt: -0.75 },
        }}
        action={
          !isEditing && (
            <IconButton aria-label="Post options" onClick={(e) => setShowMenu(e.currentTarget)}>
              <More />
            </IconButton>
          )
        }
      />
      <Menu open={!!showMenu} anchorEl={showMenu || null} onClose={closeMenu} onClick={closeMenu}>
        <MenuItem onClick={() => copyToClipboard(url)}>
          <Copy />
          Copy link
        </MenuItem>
        <MenuItem onClick={report}>
          <Flag />
          Report
        </MenuItem>
        {isOwner && (
          <MenuItem
            onClick={() => {
              setEditContent(post.content || '');
              setIsEditing(true);
            }}
          >
            <Edit />
            Edit Status
          </MenuItem>
        )}
        {canModify && (
          <MenuItem sx={{ color: 'error.main' }} onClick={() => setDeleting(true)}>
            <Delete />
            Delete
          </MenuItem>
        )}
      </Menu>
      <CardContent sx={{ py: 1 }}>
        {isEditing ? (
          <Box component="form" onSubmit={handleEditSubmit}>
            <TextField
              multiline
              minRows={3}
              required
              label="Edit Status"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            <Stack direction="row" sx={{ justifyContent: 'end' }}>
              <IconButton aria-label="Cancel edit" onClick={() => setIsEditing(false)}>
                <Close />
              </IconButton>
              <IconButton
                aria-label="Save edit"
                color="primary"
                type="submit"
                disabled={loading || !editContent.trim()}
              >
                <Check />
              </IconButton>
            </Stack>
          </Box>
        ) : (
          <>
            {post.content && (
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {post.content}
              </Typography>
            )}
            {post.media_url && (
              <Box sx={{ mx: -2, mt: 1.5 }}>
                <ButtonBase
                  aria-label="Open media"
                  onClick={() => setLight(true)}
                  sx={{ width: 1, display: 'block' }}
                >
                  {video ? (
                    <Box component="video" src={post.media_url} sx={{ width: 1 }} />
                  ) : (
                    <Box
                      component="img"
                      loading="lazy"
                      alt="Post attachment"
                      src={post.media_url}
                      sx={{ width: 1, display: 'block' }}
                    />
                  )}
                  {gallery.length > 1 && <Typography variant="caption">{gallery.length} photos</Typography>}
                </ButtonBase>
                <Dialog
                  open={light}
                  maxWidth="lg"
                  onClose={() => setLight(false)}
                  aria-label="Post media"
                  onKeyDown={(e) => {
                    if (['ArrowLeft', 'ArrowRight'].includes(e.key))
                      move((slide + gallery.length + (e.key === 'ArrowLeft' ? -1 : 1)) % gallery.length);
                  }}
                >
                  <IconButton sx={{ alignSelf: 'end' }} aria-label="Close" onClick={() => setLight(false)}>
                    <Close />
                  </IconButton>
                  {video ? (
                    <Box component="video" controls src={post.media_url} sx={{ maxHeight: '76dvh' }} />
                  ) : (
                    <Box
                      component="img"
                      alt="Post attachment"
                      src={gallery[slide]}
                      sx={{ maxHeight: '76dvh', objectFit: 'contain' }}
                    />
                  )}
                  {gallery.length > 1 && (
                    <DialogActions sx={{ justifyContent: 'space-between' }}>
                      <Button onClick={() => move((slide + gallery.length - 1) % gallery.length)}>
                        Previous
                      </Button>
                      {slide + 1} / {gallery.length}
                      <Button onClick={() => move((slide + 1) % gallery.length)}>Next</Button>
                    </DialogActions>
                  )}
                </Dialog>
              </Box>
            )}
          </>
        )}
        <Summary post={post} />
      </CardContent>
      <Divider sx={{ mx: 2 }} />
      <CardActions disableSpacing sx={{ justifyContent: 'space-between', px: { xs: 1, sm: 2 } }}>
        <Reactions post={post} />
        <Button
          aria-label="Toggle comments"
          aria-expanded={showComments}
          color={showComments ? 'primary' : 'inherit'}
          startIcon={<Comment />}
          onClick={() => setShowComments(!showComments)}
        >
          {post.comments_count}
        </Button>
        <Button color="inherit" startIcon={<Share />} onClick={(e) => setShare(e.currentTarget)}>
          Share
        </Button>
        <Menu open={!!share} anchorEl={share} onClose={() => setShare(null)} onClick={() => setShare(null)}>
          <MenuItem onClick={() => copyToClipboard(url)}>Copy link</MenuItem>
          {navigator.share && <MenuItem onClick={handleShare}>Share via device</MenuItem>}
          <MenuItem component={Link} to={'/chat?share=' + encodeURIComponent(url)}>
            Share to chat
          </MenuItem>
        </Menu>
      </CardActions>
      <Collapse in={showComments} unmountOnExit>
        <Box sx={{ px: 2, pb: 2 }}>
          <CommentList postId={post.id} />
        </Box>
      </Collapse>
      <DeleteDialog
        item="post"
        open={deleting}
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          setDeleting(false);
          return deletePost(post.id);
        }}
      />
    </Card>
  );
}
