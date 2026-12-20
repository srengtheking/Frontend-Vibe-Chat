import { useState } from 'react';
import { Box, Button, IconButton, Menu, MenuItem, Paper, Stack, Tooltip, Typography } from '@mui/material';
import Admin from '@mui/icons-material/ShieldOutlined';
import Volume from '@mui/icons-material/VolumeUp';
import Schedule from '@mui/icons-material/Schedule';
import Check from '@mui/icons-material/Check';
import DoneAll from '@mui/icons-material/DoneAll';
import ErrorOutline from '@mui/icons-material/ErrorOutlineOutlined';
import Replay from '@mui/icons-material/Replay';
import Reply from '@mui/icons-material/Reply';
import PushPin from '@mui/icons-material/PushPinOutlined';
import Edit from '@mui/icons-material/EditOutlined';
import Delete from '@mui/icons-material/DeleteOutlined';
import InsertDriveFile from '@mui/icons-material/InsertDriveFileOutlined';
import CloudOff from '@mui/icons-material/CloudOff';
import More from '@mui/icons-material/MoreVert';
import Avatar from '../Avatar';
import MessageContent from './MessageContent';

const formatMsgTime = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

function StatusIcon({ status, isOwn }) {
  if (!isOwn) return null;
  if (status === 'queued')
    return (
      <Tooltip title="Queued offline">
        <CloudOff fontSize="inherit" />
      </Tooltip>
    );
  if (status === 'sending')
    return (
      <Tooltip title="Sending">
        <Schedule fontSize="inherit" />
      </Tooltip>
    );
  if (status === 'sent')
    return (
      <Tooltip title="Sent">
        <Check fontSize="inherit" />
      </Tooltip>
    );
  if (status === 'delivered')
    return (
      <Tooltip title="Delivered">
        <DoneAll fontSize="inherit" />
      </Tooltip>
    );
  if (status === 'read')
    return (
      <Tooltip title="Read">
        <DoneAll fontSize="inherit" sx={{ color: 'success.light' }} />
      </Tooltip>
    );
  if (status === 'failed')
    return (
      <Tooltip title="Failed to send">
        <ErrorOutline fontSize="inherit" color="error" />
      </Tooltip>
    );
  return null;
}

export default function MessageBubble({
  msg,
  isOwn,
  isFirstInGroup,
  isLastInGroup,
  isPinned,
  highlight,
  onReply,
  onPin,
  onEdit,
  onDelete,
  onRetry,
  onDismissFailed,
  onAuthorClick,
}) {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const author = msg.sender || msg.guest;
  const authorName = author?.nickname || 'Unknown';
  const isFailed = msg.status === 'failed';
  const menuOpen = Boolean(menuAnchor);
  const closeMenu = () => setMenuAnchor(null);

  return (
    <Stack
      id={`msg-${msg.id}`}
      direction="row"
      spacing={1}
      sx={{
        alignItems: 'flex-end',
        justifyContent: isOwn ? 'flex-end' : 'flex-start',
        mt: isFirstInGroup ? 1.5 : 0.5,
        mx: highlight ? -1 : 0,
        px: highlight ? 1 : 0,
        py: highlight ? 0.5 : 0,
        borderRadius: 1.5,
        bgcolor: highlight ? 'action.selected' : 'transparent',
      }}
    >
      {!isOwn && (
        <Box sx={{ width: 40, flexShrink: 0 }}>
          {isFirstInGroup && (
            <Button
              onClick={() => author?.id && onAuthorClick?.(author.id)}
              aria-label={`View ${authorName} profile`}
              sx={{ p: 0, minWidth: 40 }}
            >
              <Avatar name={authorName} avatarUrl={author?.avatar_url} size="sm" />
            </Button>
          )}
        </Box>
      )}
      <Stack
        sx={{
          alignItems: isOwn ? 'flex-end' : 'flex-start',
          maxWidth: { xs: '82%', sm: '70%' },
          minWidth: 0,
        }}
      >
        {!isOwn && isFirstInGroup && (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', ml: 1, mb: 0.5 }}>
            <Button
              onClick={() => author?.id && onAuthorClick?.(author.id)}
              sx={{
                p: 0,
                minHeight: 40,
                minWidth: 40,
                color: 'text.secondary',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {authorName}
            </Button>
            {author?.is_admin && <Admin fontSize="small" color="primary" aria-label="Admin" />}
          </Stack>
        )}
        <Stack sx={{ alignItems: 'center' }} spacing={0.5} direction={isOwn ? 'row-reverse' : 'row'}>
          <Paper
            sx={{
              position: 'relative',
              overflow: 'hidden',
              px: msg.media_type === 'image' ? 0.75 : 1.75,
              py: msg.media_type === 'image' ? 0.75 : 1,
              borderRadius: 2,
              borderBottomRightRadius: isOwn && isLastInGroup ? 0.5 : undefined,
              borderBottomLeftRadius: !isOwn && isLastInGroup ? 0.5 : undefined,
              bgcolor: isOwn ? (isFailed ? '#991B1B' : '#4F46E5') : 'background.paper',
              color: isOwn ? 'common.white' : 'text.primary',
              borderColor: isOwn ? 'transparent' : 'divider',
              maxWidth: '100%',
            }}
          >
            {isPinned && (
              <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                <PushPin sx={{ fontSize: 14 }} />
                Pinned
              </Typography>
            )}
            {msg.reply_to && (
              <Box
                sx={{
                  mb: 1,
                  px: 1.25,
                  py: 0.75,
                  borderLeft: 2,
                  borderColor: isOwn ? 'primary.light' : 'primary.main',
                  bgcolor: isOwn ? 'primary.dark' : 'action.hover',
                  borderRadius: 1,
                }}
              >
                {msg.reply_to.deleted ? (
                  <Typography variant="caption">Message deleted</Typography>
                ) : (
                  <>
                    <Typography sx={{ fontWeight: 700, display: 'block' }} variant="caption" noWrap>
                      {msg.reply_to.author || msg.reply_to.nickname || 'Message'}
                    </Typography>
                    <Typography sx={{ display: 'block' }} variant="caption" noWrap>
                      {msg.reply_to.preview ?? msg.reply_to.content ?? 'Attachment'}
                    </Typography>
                  </>
                )}
              </Box>
            )}
            {msg.media_type === 'image' && msg.media_url && (
              <Box
                component="img"
                src={msg.media_url}
                alt="Shared image"
                loading="lazy"
                sx={{
                  display: 'block',
                  maxWidth: '100%',
                  maxHeight: 256,
                  objectFit: 'cover',
                  borderRadius: 1,
                }}
              />
            )}
            {msg.media_type === 'video' && msg.media_url && (
              <Box
                component="video"
                src={msg.media_url}
                controls
                preload="metadata"
                sx={{ maxWidth: '100%', maxHeight: 240, borderRadius: 1, bgcolor: 'common.black' }}
              />
            )}
            {msg.media_type === 'voice' && msg.media_url && (
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: 'center', minWidth: { xs: 180, sm: 220 }, maxWidth: '100%' }}
              >
                <Volume fontSize="small" />
                <Box component="audio" src={msg.media_url} controls sx={{ width: '100%', height: 36 }} />
              </Stack>
            )}
            {msg.media_type === 'file' && msg.media_url && (
              <Button
                component="a"
                href={msg.media_url}
                download={msg.media_name || 'attachment'}
                target="_blank"
                rel="noopener noreferrer"
                startIcon={<InsertDriveFile />}
                sx={{ justifyContent: 'flex-start', color: 'inherit', maxWidth: 240 }}
              >
                <Typography variant="caption" noWrap>
                  {msg.media_name || 'Download attachment'}
                </Typography>
              </Button>
            )}
            {msg.content && (
              <Box sx={{ px: msg.media_type === 'image' ? 1 : 0, pt: msg.media_type === 'image' ? 0.75 : 0 }}>
                <MessageContent content={msg.content} isOwn={isOwn} />
              </Box>
            )}
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                alignItems: 'center',
                justifyContent: 'flex-end',
                mt: 0.75,
                fontSize: 11,
                opacity: isOwn ? 0.85 : 0.75,
              }}
            >
              {(msg.edited || msg.edited_at) && <Typography variant="caption">(edited)</Typography>}
              <Typography variant="caption">{formatMsgTime(msg.created_at)}</Typography>
              <StatusIcon status={msg.status} isOwn={isOwn} />
            </Stack>
          </Paper>
          {!isFailed && msg.status !== 'sending' && msg.status !== 'queued' && (
            <>
              <Tooltip title="Message actions">
                <IconButton
                  aria-label="Message actions"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={(event) => setMenuAnchor(event.currentTarget)}
                  size="small"
                >
                  <More fontSize="small" />
                </IconButton>
              </Tooltip>
              <Menu anchorEl={menuAnchor} open={menuOpen} onClose={closeMenu}>
                <MenuItem
                  onClick={() => {
                    closeMenu();
                    onReply?.(msg);
                  }}
                >
                  <Reply sx={{ mr: 1 }} />
                  Reply
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    closeMenu();
                    onPin?.(msg.id);
                  }}
                >
                  <PushPin sx={{ mr: 1 }} />
                  {isPinned ? 'Unpin' : 'Pin'}
                </MenuItem>
                {isOwn && msg.content && (
                  <MenuItem
                    onClick={() => {
                      closeMenu();
                      onEdit?.(msg);
                    }}
                  >
                    <Edit sx={{ mr: 1 }} />
                    Edit
                  </MenuItem>
                )}
                {isOwn && (
                  <MenuItem
                    onClick={() => {
                      closeMenu();
                      onDelete?.(msg.id);
                    }}
                    sx={{ color: 'error.main' }}
                  >
                    <Delete sx={{ mr: 1 }} />
                    Delete
                  </MenuItem>
                )}
              </Menu>
            </>
          )}
        </Stack>
        {isFailed && (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.5 }}>
            <Typography variant="caption" color="error">
              {msg._error || 'Failed to send'}
            </Typography>
            <Button size="small" onClick={() => onRetry?.(msg.id)} startIcon={<Replay />}>
              Retry
            </Button>
            <IconButton
              size="small"
              aria-label="Dismiss failed message"
              onClick={() => onDismissFailed?.(msg.id)}
            >
              <Delete fontSize="small" />
            </IconButton>
          </Stack>
        )}
      </Stack>
    </Stack>
  );
}
