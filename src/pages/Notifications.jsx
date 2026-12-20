import { useEffect, useRef } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import NotificationsNone from '@mui/icons-material/NotificationsNone';
import { Link } from 'react-router-dom';
import inbox from '../store/inbox';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import { timeAgo } from '../utils/timeAgo';

export default function Notifications({ compact = false, close }) {
  const { read, load, items, cursor, error, busy } = inbox();
  const end = useRef(null);

  useEffect(() => {
    if (!cursor || compact || busy || error) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) load(true);
    });
    if (end.current) observer.observe(end.current);
    return () => observer.disconnect();
  }, [cursor, compact, busy, error, load]);

  return (
    <Card component="section" sx={{ p: compact ? 1 : 2 }}>
      <Stack
        sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
        direction="row"
      >
        <Typography component={compact ? 'h2' : 'h1'} variant={compact ? 'h6' : 'h5'}>
          Notifications
        </Typography>
        <Button size="small" onClick={() => read()}>
          Mark all as read
        </Button>
      </Stack>
      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => load()}>
              Retry
            </Button>
          }
        >
          Could not load updates.
        </Alert>
      )}
      {!error && !items.length && !busy && (
        <EmptyState
          icon={NotificationsNone}
          title="No notifications yet"
          message="Activity on your posts will appear here."
        />
      )}
      <List disablePadding>
        {items.slice(0, compact ? 6 : items.length).map((notification) => (
          <ListItem
            key={notification.id}
            disablePadding
            secondaryAction={
              !notification.read_at && <Badge color="primary" variant="dot" aria-label="Unread" />
            }
          >
            <ListItemButton
              component={Link}
              to={notification.data.url}
              onClick={() => {
                if (!notification.read_at) read(notification.id);
                close?.();
              }}
              sx={{
                gap: 1.5,
                borderRadius: 1,
                overflowWrap: 'anywhere',
                bgcolor: notification.read_at ? 'transparent' : 'action.selected',
              }}
            >
              <Avatar name={notification.data.name} avatarUrl={notification.data.avatar} size="sm" />
              <ListItemText
                slotProps={{ primary: { variant: 'body2' } }}
                primary={notification.data.body}
                secondary={timeAgo(notification.created_at)}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      {busy && (
        <Stack spacing={1} sx={{ p: 1 }}>
          <Skeleton height={48} />
          <Skeleton height={48} />
        </Stack>
      )}
      {compact ? (
        <Button component={Link} onClick={close} to="/notifications" fullWidth>
          See all
        </Button>
      ) : (
        <div ref={end} />
      )}
    </Card>
  );
}
