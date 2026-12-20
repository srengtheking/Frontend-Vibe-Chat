import { Card, List, ListItem, ListItemAvatar, ListItemText, Stack, Typography } from '@mui/material';
import People from '@mui/icons-material/PeopleOutlined';
import Admin from '@mui/icons-material/ShieldOutlined';
import useChatStore from '../store/useChatStore';
import useAuthStore from '../store/useAuthStore';
import Avatar from './Avatar';

export default function OnlineUsers() {
  const { onlineUsers } = useChatStore();
  const { guest } = useAuthStore();

  return (
    <Card sx={{ p: 2.5, height: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
        <People color="primary" fontSize="small" />
        <Typography variant="subtitle1">Online Users ({onlineUsers.length})</Typography>
      </Stack>
      <List dense sx={{ flex: 1, overflowY: 'auto' }}>
        {onlineUsers.map((user) => {
          const isSelf = user.id === guest?.id;
          return (
            <ListItem
              key={user.id}
              sx={{ borderRadius: 1, bgcolor: isSelf ? 'action.selected' : 'transparent' }}
              secondaryAction={user.is_admin && <Admin fontSize="small" color="primary" aria-label="Admin" />}
            >
              <ListItemAvatar sx={{ minWidth: 40 }}>
                <Avatar name={user.nickname} avatarUrl={user.avatar_url} size="xs" status="online" />
              </ListItemAvatar>
              <ListItemText
                slotProps={{ primary: { variant: 'body2', noWrap: true } }}
                primary={`${user.nickname}${isSelf ? ' (You)' : ''}`}
              />
            </ListItem>
          );
        })}
      </List>
    </Card>
  );
}
