import { Link } from 'react-router-dom';
import {
  Badge,
  Box,
  Button,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  Skeleton,
  Stack,
  Tabs,
  Tab,
  TextField,
  Typography,
} from '@mui/material';

import Add from '@mui/icons-material/Add';

import Lock from '@mui/icons-material/LockOutlined';
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined';
import Schedule from '@mui/icons-material/Schedule';
import ChatBubble from '@mui/icons-material/ForumOutlined';

import Search from '@mui/icons-material/Search';

import Tag from '@mui/icons-material/Tag';
import HomeIcon from '@mui/icons-material/HomeOutlined';

import Avatar from '../Avatar';

export default function ConversationList({
  mobileView,
  setShowCreateModal,
  activeLeftTab,
  setActiveLeftTab,
  conversations,
  sidebarQuery,
  setSidebarQuery,
  activeGroupId,
  isDmMode,
  handleRoomClick,
  filteredGroups,
  conversationsLoading,
  filteredConversations,
  activeChatReceiverId,
  fetchDmMessages,
  setMobileView,
  resetConversationUi,
}) {
  return (
    <Paper
      component="aside"
      aria-label="Conversations"
      sx={{
        display: { xs: mobileView === 'list' ? 'flex' : 'none', md: 'flex' },
        flexDirection: 'column',
        minHeight: 0,
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <Stack
        direction="row"
        sx={{
          justifyContent: 'space-between',
          alignItems: 'center',
          p: 1,
          display: { xs: 'flex', md: 'none' },
        }}
      >
        <Stack sx={{ alignItems: 'center' }} direction="row" spacing={1}>
          <IconButton component={Link} to="/" aria-label="Back to Feed">
            <HomeIcon />
          </IconButton>
          <Typography variant="h6">Chats</Typography>
        </Stack>
        <Button startIcon={<Add />} onClick={() => setShowCreateModal(true)}>
          New Room
        </Button>
      </Stack>
      <Stack spacing={1} sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <Stack direction="row" spacing={1}>
          <Tabs
            value={activeLeftTab}
            onChange={(_, value) => setActiveLeftTab(value)}
            variant="fullWidth"
            aria-label="Chat list type"
            sx={{ flex: 1 }}
          >
            <Tab value="channels" label="Rooms" />
            <Tab
              value="dms"
              label={
                <Badge
                  color="error"
                  variant="dot"
                  invisible={!conversations.some((conversation) => conversation.unread_count > 0)}
                >
                  Direct
                </Badge>
              }
            />
          </Tabs>
          <IconButton
            aria-label="Create new room"
            onClick={() => setShowCreateModal(true)}
            sx={{ display: { xs: 'none', md: 'inline-flex' } }}
          >
            <Add />
          </IconButton>
        </Stack>
        <TextField
          type="search"
          size="small"
          value={sidebarQuery}
          onChange={(e) => setSidebarQuery(e.target.value)}
          placeholder={activeLeftTab === 'channels' ? 'Filter rooms...' : 'Filter direct messages...'}
          slotProps={{
            htmlInput: { 'aria-label': 'Filter conversations' },
            input: { startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} /> },
          }}
        />
      </Stack>
      <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 0, p: 1 }}>
        {activeLeftTab === 'channels' ? (
          <List disablePadding>
            <ListItemButton
              selected={activeGroupId === null && !isDmMode}
              onClick={() => handleRoomClick(null)}
              sx={{ borderRadius: 1 }}
            >
              <Tag sx={{ mr: 1 }} />
              <ListItemText primary="Global Room" />
            </ListItemButton>
            {filteredGroups.map((group) => (
              <ListItem key={group.id} disablePadding>
                <ListItemButton
                  selected={activeGroupId === group.id && !isDmMode}
                  onClick={() => handleRoomClick(group.id)}
                  sx={{ borderRadius: 1 }}
                >
                  <Tag sx={{ mr: 1 }} />
                  <ListItemText primary={group.name} />
                  {!group.is_member &&
                    group.type !== 'public' &&
                    (group.type === 'passcode' ? (
                      <Lock fontSize="small" />
                    ) : group.request_status === 'pending' ? (
                      <Schedule fontSize="small" />
                    ) : (
                      <VisibilityOff fontSize="small" />
                    ))}
                  <Chip size="small" label={group.members_count || 1} sx={{ ml: 1 }} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        ) : conversationsLoading ? (
          <Stack spacing={1}>
            <Skeleton height={52} />
            <Skeleton height={52} />
            <Skeleton height={52} />
          </Stack>
        ) : !filteredConversations.length ? (
          <Stack spacing={1} sx={{ alignItems: 'center', py: 5, px: 2, textAlign: 'center' }}>
            <ChatBubble color="action" />
            <Typography variant="body2" color="text.secondary">
              No direct messages yet. Click a member&apos;s name to start a conversation.
            </Typography>
          </Stack>
        ) : (
          <List disablePadding>
            {filteredConversations.map((conv) => {
              const selected = activeChatReceiverId === conv.id;
              const last = conv.last_message;
              const preview = last
                ? last.content ||
                  (last.media_type === 'image'
                    ? 'Image attachment'
                    : last.media_type === 'video'
                      ? 'Video attachment'
                      : last.media_type === 'voice'
                        ? 'Voice message'
                        : 'File attachment')
                : 'No messages yet';
              return (
                <ListItem key={conv.id} disablePadding>
                  <ListItemButton
                    selected={selected}
                    onClick={() => {
                      fetchDmMessages(conv.id);
                      setMobileView('chat');
                      resetConversationUi();
                    }}
                    sx={{ borderRadius: 1, gap: 1 }}
                  >
                    <Avatar name={conv.nickname} avatarUrl={conv.avatar_url} size="sm" status="online" />
                    <ListItemText
                      slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
                      primary={conv.nickname}
                      secondary={preview}
                    />
                    {conv.unread_count > 0 && !selected && (
                      <Chip
                        size="small"
                        color="error"
                        label={conv.unread_count > 99 ? '99+' : conv.unread_count}
                      />
                    )}
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        )}
      </Box>
    </Paper>
  );
}
