import { Badge, Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import Groups from '@mui/icons-material/GroupsOutlined';

import ChevronLeft from '@mui/icons-material/ChevronLeft';
import Call from '@mui/icons-material/Call';
import Videocam from '@mui/icons-material/Videocam';
import Search from '@mui/icons-material/Search';
import PushPin from '@mui/icons-material/PushPinOutlined';
import Notifications from '@mui/icons-material/NotificationsNone';
import NotificationsOff from '@mui/icons-material/NotificationsOffOutlined';
import LinkIcon from '@mui/icons-material/Link';

import Tag from '@mui/icons-material/Tag';

import Avatar from '../Avatar';

export default function ConversationHeader({
  setMobileView,
  isDmMode,
  activeDmRecipient,
  activeRoomName,
  onlineUsers,
  setSearchPinnedModal,
  pinnedIds,
  setShowInviteModal,
  notificationsMuted,
  toggleNotificationsMuted,
  startCall,
  setShowMembersDrawer,
  pendingRequests,
}) {
  return (
    <Stack
      component="header"
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1}
      sx={{
        justifyContent: 'space-between',
        alignItems: { xs: 'stretch', sm: 'center' },
        px: 1,
        py: 1,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
        <IconButton
          aria-label="Back to conversations"
          onClick={() => setMobileView('list')}
          sx={{ display: { xs: 'inline-flex', md: 'none' } }}
        >
          <ChevronLeft />
        </IconButton>
        {isDmMode && activeDmRecipient ? (
          <Avatar
            name={activeDmRecipient.nickname}
            avatarUrl={activeDmRecipient.avatar_url}
            size="md"
            status="online"
          />
        ) : (
          <Tag color="primary" />
        )}
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h1" variant="subtitle1" noWrap>
            {activeRoomName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {isDmMode ? 'Direct message' : `${onlineUsers.length} online`}
          </Typography>
        </Box>
      </Stack>
      <Stack direction="row" spacing={0}>
        <Tooltip title="Search messages">
          <IconButton
            aria-label="Search messages"
            onClick={() => setSearchPinnedModal({ open: true, mode: 'search' })}
          >
            <Search />
          </IconButton>
        </Tooltip>
        <Tooltip title="Pinned messages">
          <IconButton
            aria-label="Pinned messages"
            onClick={() => setSearchPinnedModal({ open: true, mode: 'pinned' })}
          >
            <Badge variant="dot" color="primary" invisible={!pinnedIds.length}>
              <PushPin />
            </Badge>
          </IconButton>
        </Tooltip>
        {!isDmMode && (
          <Tooltip title="Invite link">
            <IconButton aria-label="Copy room invite link" onClick={() => setShowInviteModal(true)}>
              <LinkIcon />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip title={notificationsMuted ? 'Unmute message notifications' : 'Mute message notifications'}>
          <IconButton
            aria-label={notificationsMuted ? 'Unmute message notifications' : 'Mute message notifications'}
            onClick={toggleNotificationsMuted}
          >
            {notificationsMuted ? <NotificationsOff /> : <Notifications />}
          </IconButton>
        </Tooltip>
        {isDmMode ? (
          <>
            <Tooltip title="Voice call">
              <IconButton aria-label="Start voice call" color="success" onClick={() => startCall('voice')}>
                <Call />
              </IconButton>
            </Tooltip>
            <Tooltip title="Video call">
              <IconButton aria-label="Start video call" color="primary" onClick={() => startCall('video')}>
                <Videocam />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <Tooltip title="View online members">
            <IconButton aria-label="View online members" onClick={() => setShowMembersDrawer(true)}>
              <Badge variant="dot" color="error" invisible={!pendingRequests.length}>
                <Groups />
              </Badge>
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Stack>
  );
}
