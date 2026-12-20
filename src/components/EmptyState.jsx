import { Stack, Card, Typography } from '@mui/material';
import Inbox from '@mui/icons-material/InboxOutlined';

export default function EmptyState({
  title = 'Nothing here yet',
  message = 'There is nothing to display right now.',
  icon: Icon = Inbox,
  action,
}) {
  return (
    <Card>
      <Stack spacing={1} sx={{ p: 4, textAlign: 'center', alignItems: 'center' }}>
        <Icon sx={{ fontSize: 40, color: 'accent.main' }} />
        <Typography variant="subtitle1">{title}</Typography>
        <Typography color="text.secondary" variant="body2">
          {message}
        </Typography>
        {action}
      </Stack>
    </Card>
  );
}
