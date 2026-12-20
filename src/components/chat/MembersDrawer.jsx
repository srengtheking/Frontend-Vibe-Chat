import {
  Alert,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Tabs,
  Tab,
  Typography,
} from '@mui/material';

import Shield from '@mui/icons-material/ShieldOutlined';

import Close from '@mui/icons-material/Close';
import Check from '@mui/icons-material/Check';

import Avatar from '../Avatar';

export default function MembersDrawer({
  showMembersDrawer,
  isDmMode,
  setShowMembersDrawer,
  onlineUsers,
  showModerationTab,
  activeRightTab,
  setActiveRightTab,
  pendingRequests,
  openUserProfile,
  guest,
  resolveRequest,
  activeGroupId,
}) {
  return (
    <Drawer
      slotProps={{ paper: { sx: { width: { xs: 'min(320px, 90vw)', sm: 360 }, p: 2 } } }}
      anchor="right"
      open={showMembersDrawer && !isDmMode}
      onClose={() => setShowMembersDrawer(false)}
    >
      <Stack spacing={1} sx={{ height: 1 }}>
        <Stack sx={{ justifyContent: 'space-between', alignItems: 'center' }} direction="row">
          <Typography variant="h6">Online Members ({onlineUsers.length})</Typography>
          <IconButton aria-label="Close members drawer" onClick={() => setShowMembersDrawer(false)}>
            <Close />
          </IconButton>
        </Stack>
        {showModerationTab && (
          <Tabs
            value={activeRightTab}
            onChange={(_, value) => setActiveRightTab(value)}
            variant="fullWidth"
            aria-label="Room member management"
          >
            <Tab value="members" label="Members" />
            <Tab value="requests" label={`Requests (${pendingRequests.length})`} />
          </Tabs>
        )}
        <Box sx={{ flex: 1, overflowY: 'auto' }}>
          {activeRightTab === 'members' ? (
            <List>
              {onlineUsers.map((user) => (
                <ListItem key={user.id} disablePadding>
                  <ListItemButton
                    onClick={() => {
                      setShowMembersDrawer(false);
                      openUserProfile(user.id);
                    }}
                    sx={{ borderRadius: 1, gap: 1 }}
                  >
                    <Avatar name={user.nickname} avatarUrl={user.avatar_url} size="sm" status="online" />
                    <ListItemText
                      slotProps={{ primary: { noWrap: true } }}
                      primary={`${user.nickname}${user.id === guest?.id ? ' (You)' : ''}`}
                    />
                    {user.is_admin && <Shield color="primary" fontSize="small" />}
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          ) : pendingRequests.length === 0 ? (
            <Alert severity="info">No pending requests.</Alert>
          ) : (
            <List>
              {pendingRequests.map((req) => (
                <ListItem key={req.id} sx={{ display: 'block' }}>
                  <Paper sx={{ p: 1.5 }}>
                    <Stack sx={{ alignItems: 'center' }} direction="row" spacing={1}>
                      <Avatar name={req.guest?.nickname} avatarUrl={req.guest?.avatar_url} size="xs" />
                      <Typography sx={{ fontWeight: 600 }} variant="body2">
                        {req.guest?.nickname}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<Check />}
                        onClick={() => resolveRequest(activeGroupId, req.id, 'approved')}
                      >
                        Approve
                      </Button>
                      <Button size="small" onClick={() => resolveRequest(activeGroupId, req.id, 'rejected')}>
                        Decline
                      </Button>
                    </Stack>
                  </Paper>
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Stack>
    </Drawer>
  );
}
