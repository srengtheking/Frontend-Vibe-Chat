import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  BottomNavigation,
  BottomNavigationAction,
  Stack,
  Snackbar,
} from '@mui/material';
import Home from '@mui/icons-material/HomeOutlined';
import Flame from '@mui/icons-material/LocalFireDepartmentOutlined';
import MessageSquare from '@mui/icons-material/ChatBubbleOutlined';
import User from '@mui/icons-material/PersonOutlined';
import Shield from '@mui/icons-material/ShieldOutlined';
import useRealtime from '../useRealtime';
import Rail from '../components/Rail';
import { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';

import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

import useAuthStore from '../store/useAuthStore';
import inbox from '../store/inbox';
import CallHost from '../components/CallOverlay';
import Push from '../components/Push';
import getEcho from '../utils/echo';

export default function DefaultLayout() {
  const { guest, token } = useAuthStore();
  useRealtime(guest?.id, token);
  const count = inbox((s) => s.count);
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/chat');

  const [toasts, setToasts] = useState([]);
  const [isOffline, setIsOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [socketDown, setSocketDown] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  // Sync document title with unread count
  useEffect(() => {
    document.title = count ? '(' + count + ') VibeChat' : 'VibeChat';
    return () => {
      document.title = 'VibeChat';
    };
  }, [count]);

  // Network online/offline listeners + auto-reconnect
  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      setReconnecting(true);
      const echo = getEcho(token);
      if (echo?.connector?.pusher) {
        try {
          echo.connector.pusher.connect();
        } catch {
          // ignore
        }
      }
      setTimeout(() => setReconnecting(false), 1200);
    };

    const status = (e) => setSocketDown(e.detail);
    window.addEventListener('realtime-status', status);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('realtime-status', status);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [token]);

  const handleManualReconnect = () => {
    setReconnecting(true);
    const echo = getEcho(token);
    if (echo?.connector?.pusher) {
      try {
        echo.connector.pusher.connect();
      } catch {
        // ignore
      }
    }
    setTimeout(() => {
      setIsOffline(!navigator.onLine);
      setReconnecting(false);
    }, 1000);
  };

  const showNotification = (notification) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, ...notification }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // App-level toast events
  useEffect(() => {
    const handler = (e) => {
      if (e.detail) showNotification(e.detail);
    };
    window.addEventListener('app-toast', handler);
    return () => window.removeEventListener('app-toast', handler);
  }, []);

  const mobileLinks = [
    { to: '/', label: 'Feed', icon: Home, exact: true },
    { to: '/trending', label: 'Trending', icon: Flame },
    { to: '/chat', label: 'Chat', icon: MessageSquare },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  if (guest?.is_admin) {
    mobileLinks.push({ to: '/admin', label: 'Admin', icon: Shield });
  }

  return (
    <Box
      sx={
        isChatRoute
          ? { height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }
          : { minHeight: '100dvh' }
      }
    >
      {(isOffline || socketDown) && (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" onClick={handleManualReconnect} disabled={reconnecting}>
              Retry
            </Button>
          }
        >
          {isOffline
            ? 'You are offline. Messages will retry when your connection returns.'
            : 'Live updates disconnected. Reconnecting...'}
        </Alert>
      )}
      <Box
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1100,
          display: isChatRoute ? { xs: 'none', sm: 'block' } : 'block',
        }}
      >
        <Navbar links={mobileLinks} />
      </Box>
      <Container
        maxWidth={false}
        disableGutters
        sx={{
          width: 1,
          maxWidth: 1320,
          display: 'grid',
          gridTemplateColumns: isChatRoute
            ? { xs: 'minmax(0,1fr)', lg: '196px minmax(0,1fr)' }
            : { xs: 'minmax(0,680px)', md: '210px minmax(0,680px)', lg: '1fr 680px 1fr' },
          justifyContent: 'center',
          alignItems: isChatRoute ? 'stretch' : 'start',
          gap: { xs: 0, md: 2, lg: 2.5 },
          px: { xs: isChatRoute ? 0 : 1.5, sm: 2, lg: 3 },
          pt: { xs: isChatRoute ? 0 : 2, sm: 2.5 },
          pb: isChatRoute ? { xs: 0, sm: 1.5 } : { xs: 'calc(80px + env(safe-area-inset-bottom))', md: 3 },
          ...(isChatRoute && { minHeight: 0, flex: 1, gridTemplateRows: 'minmax(0,1fr)' }),
        }}
      >
        <Box
          sx={{
            display: isChatRoute ? { xs: 'none', lg: 'block' } : { xs: 'none', md: 'block' },
            position: 'sticky',
            top: 88,
            alignSelf: 'start',
          }}
        >
          <Sidebar />
        </Box>
        <Box
          component="main"
          sx={{ minWidth: 0, minHeight: 0, ...(isChatRoute && { display: 'flex', flexDirection: 'column' }) }}
        >
          <CallHost key={guest?.id} />
          <Push prompt />
          <Outlet />
        </Box>
        {!isChatRoute && <Rail />}
      </Container>
      <Snackbar open={!!toasts.length} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Stack spacing={1}>
          {toasts.map((t) => (
            <Alert key={t.id} severity={t.type === 'error' ? 'error' : 'success'}>
              {t.commenter_nickname
                ? t.commenter_nickname + ' commented on your post'
                : t.title || 'Notification'}
              <br />
              {t.content || t.message}
            </Alert>
          ))}
        </Stack>
      </Snackbar>
      {!isChatRoute && (
        <Paper
          square
          sx={{
            display: { md: 'none' },
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 1100,
            pb: 'env(safe-area-inset-bottom)',
          }}
        >
          <BottomNavigation showLabels value={location.pathname} aria-label="Mobile navigation">
            {mobileLinks.map((l) => (
              <BottomNavigationAction
                key={l.to}
                value={l.to}
                component={NavLink}
                to={l.to}
                end={l.exact}
                label={l.label}
                icon={<l.icon />}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}
