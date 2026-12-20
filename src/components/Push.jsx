import { useEffect, useState } from 'react';
import { Alert, Button, Paper, Snackbar, Stack, Typography } from '@mui/material';
import client from '../api/client';
import useAuthStore from '../store/useAuthStore';

const supported = 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
const configuredKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

export default function Push({ prompt = false }) {
  const user = useAuthStore((s) => s.guest?.id);
  const [show, set] = useState(!prompt);
  const [status, say] = useState('');
  const hide = 'push-dismissed-' + user;

  useEffect(() => {
    if (!prompt || !user || !supported) return;
    function offer() {
      if (
        !localStorage.getItem(hide) &&
        Notification.permission !== 'denied' &&
        !localStorage.getItem('push-' + user)
      )
        set(true);
    }
    function visible() {
      const endpoint = localStorage.getItem('push-' + user);
      if (endpoint)
        client
          .patch(
            '/push/visibility',
            { endpoint, visible: !document.hidden },
            { adapter: 'fetch', fetchOptions: { keepalive: true } },
          )
          .catch(() => {});
    }
    visible();
    const timer = setInterval(() => {
      if (!document.hidden) visible();
    }, 25000);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('click', offer, { once: true });
    window.addEventListener('keydown', offer, { once: true });
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('click', offer);
      window.removeEventListener('keydown', offer);
    };
  }, [user, prompt, hide]);

  async function disable() {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      const endpoint = localStorage.getItem('push-' + user) || sub?.endpoint;
      if (endpoint) await client.delete('/push/unsubscribe', { data: { endpoint } });
      await sub?.unsubscribe();
      localStorage.removeItem('push-' + user);
      say('Push disabled');
    } catch {
      say('Could not disable push. Check your connection.');
    }
  }

  function dismiss() {
    localStorage.setItem(hide, '1');
    set(false);
  }

  async function enable() {
    if (!supported)
      return say('Push is unavailable in this browser. On iOS, install VibeChat on your Home Screen.');

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted')
        return say(
          permission === 'denied'
            ? 'Allow notifications in browser settings to enable push.'
            : 'Permission was not granted.',
        );
      const key = await client
        .get('/push/key')
        .then((r) => r.data.key)
        .catch(() => configuredKey);
      if (!key) return say('Push is not configured on this site.');
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return say('The notification service is not installed. Reload and try again.');
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
        c.charCodeAt(0),
      );
      const existing = sub?.options?.applicationServerKey;
      if (
        existing &&
        (existing.byteLength !== bytes.length || new Uint8Array(existing).some((v, i) => v !== bytes[i]))
      ) {
        await client.delete('/push/unsubscribe', { data: { endpoint: sub.endpoint } });
        await sub.unsubscribe();
        sub = null;
      }
      sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
      await client.post('/push/subscribe', { ...sub.toJSON(), visible: !document.hidden });
      localStorage.setItem('push-' + user, sub.endpoint);
      say('Push enabled');
      if (prompt) dismiss();
    } catch {
      say('Could not enable push. Check your connection and browser settings.');
    }
  }

  if (!show)
    return (
      <Snackbar open={Boolean(status)} autoHideDuration={3500} onClose={() => say('')} message={status} />
    );

  return (
    <>
      {prompt ? (
        <Paper
          role="region"
          aria-label="Push notifications"
          sx={{
            position: 'fixed',
            zIndex: 1200,
            bottom: { xs: 'calc(80px + env(safe-area-inset-bottom))', sm: 16 },
            right: { xs: 12, sm: 16 },
            left: { xs: 12, sm: 'auto' },
            maxWidth: 360,
            p: 2,
          }}
        >
          <Stack spacing={1}>
            <Typography variant="body2">
              Turn on notifications to know when someone reacts or replies.
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" onClick={enable}>
                Enable push
              </Button>
              <Button onClick={dismiss}>Not now</Button>
            </Stack>
          </Stack>
        </Paper>
      ) : (
        <Stack sx={{ alignItems: 'center', flexWrap: 'wrap' }} direction="row" spacing={1}>
          <Button variant="contained" onClick={enable}>
            Enable push
          </Button>
          {supported && localStorage.getItem('push-' + user) && (
            <Button onClick={disable}>Disable push</Button>
          )}
          {status && (
            <Alert severity={status === 'Push enabled' || status === 'Push disabled' ? 'success' : 'warning'}>
              {status}
            </Alert>
          )}
        </Stack>
      )}
      {prompt && status && (
        <Snackbar open autoHideDuration={3500} onClose={() => say('')}>
          <Alert severity={status === 'Push enabled' || status === 'Push disabled' ? 'success' : 'warning'}>
            {status}
          </Alert>
        </Snackbar>
      )}
    </>
  );
}
