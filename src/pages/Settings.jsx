import { useEffect, useState } from 'react';
import { Alert, Card, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import Button from '@mui/material/Button';
import client from '../api/client';
import Push from '../components/Push';

const labels = {
  mute_all: 'Mute all',
  reactions: 'Reactions',
  comments: 'Comments and replies',
  mentions: 'Mentions',
  messages: 'Messages',
};

export default function Settings() {
  const [prefs, set] = useState(null);
  const [error, fail] = useState(false);
  const [busy, lock] = useState(false);

  async function load() {
    try {
      set((await client.get('/notifications/settings')).data);
      fail(false);
    } catch {
      fail(true);
    }
  }

  useEffect(() => {
    Promise.resolve().then(load);
  }, []);

  async function toggle(name) {
    lock(true);
    try {
      set((await client.put('/notifications/settings', { [name]: !prefs[name] })).data);
      fail(false);
    } catch {
      fail(true);
    } finally {
      lock(false);
    }
  }

  return (
    <Card component="section" sx={{ p: 2.5 }}>
      <Stack spacing={1}>
        <Typography variant="h6">Notification settings</Typography>
        {error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={load}>
                Retry
              </Button>
            }
          >
            Settings unavailable.
          </Alert>
        )}
        {prefs &&
          Object.entries(labels).map(([name, label]) => (
            <FormControlLabel
              key={name}
              label={label}
              labelPlacement="start"
              sx={{ m: 0, minHeight: 48, justifyContent: 'space-between' }}
              control={
                <Switch
                  slotProps={{ input: { 'aria-label': label } }}
                  disabled={busy || (name !== 'mute_all' && prefs.mute_all)}
                  checked={!!prefs[name]}
                  onChange={() => toggle(name)}
                />
              }
            />
          ))}
        <Push />
      </Stack>
    </Card>
  );
}
