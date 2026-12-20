import {
  Alert,
  Container,
  Stack,
  Skeleton,
  Typography,
  TextField,
  Card,
  Tabs,
  Tab,
  Button,
} from '@mui/material';
import Forum from '@mui/icons-material/ForumRounded';
import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Eager Pages
import Home from './pages/Home';
const Chat = lazy(() => import('./pages/Chat'));
const Trending = lazy(() => import('./pages/Trending'));
const Profile = lazy(() => import('./pages/Profile'));

// Lazy Pages (Route-level code splitting)
const Settings = lazy(() => import('./pages/Settings'));
import Notifications from './pages/Notifications';
const PostDetails = lazy(() => import('./pages/PostDetails'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminPosts = lazy(() => import('./pages/AdminPosts'));
const AdminComments = lazy(() => import('./pages/AdminComments'));

// Layouts
import DefaultLayout from './layouts/DefaultLayout';

// Store
import useAuthStore from './store/useAuthStore';

// Components
import UserProfileModal from './components/UserProfileModal';
import Avatar from './components/Avatar';
import { AVATAR_COLORS } from './utils/avatarColors';
import ThemeToggle from './components/ThemeToggle';

import ColorPicker from './components/ColorPicker';
function RouteFallback() {
  return (
    <Stack spacing={2} aria-label="Loading page" sx={{ maxWidth: 680, mx: 'auto', p: 2 }}>
      <Skeleton width="40%" height={36} />
      <Skeleton height={200} />
    </Stack>
  );
}
export default function App() {
  const { isAuthenticated, register, login, initAuth, initDarkMode, error, setError } = useAuthStore();

  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0].hex);
  const [nickname, setNickname] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    initAuth();
    const cleanupTheme = initDarkMode();
    return () => {
      if (typeof cleanupTheme === 'function') cleanupTheme();
    };
  }, [initAuth, initDarkMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || joining) return;

    setJoining(true);
    setError(null);

    if (authMode === 'register') {
      const displayName = nickname.trim() || username.trim();
      const avatarToken = `solid:${avatarColor}`;
      await register(username.trim(), password, displayName, avatarToken);
    } else {
      await login(username.trim(), password);
    }
    setJoining(false);
  };

  if (!isAuthenticated) {
    const previewName =
      authMode === 'register'
        ? nickname.trim() || username.trim() || 'VibeChat'
        : username.trim() || 'VibeChat';

    const registerMode = authMode === 'register';
    return (
      <Container maxWidth="sm" sx={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', py: 3 }}>
        <Stack spacing={1} sx={{ width: 'min(448px,calc(100vw - 32px))', alignItems: 'end' }}>
          <ThemeToggle />
          <Card component="main" sx={{ p: { xs: 2.5, sm: 4 }, width: 1 }}>
            <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
              {registerMode ? (
                <Avatar name={previewName} color={avatarColor} size="xl" />
              ) : (
                <Forum
                  sx={{ p: 1.5, fontSize: 64, color: 'white', bgcolor: 'primary.main', borderRadius: 1 }}
                />
              )}
              <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
                VibeChat
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {registerMode
                  ? 'Pick a username and avatar color to start chatting.'
                  : 'Sign in to join rooms and direct messages.'}
              </Typography>
            </Stack>
            <Tabs
              variant="fullWidth"
              value={authMode}
              onChange={(_, v) => {
                setAuthMode(v);
                setError(null);
              }}
              aria-label="Authentication mode"
              sx={{ my: 3 }}
            >
              <Tab value="login" label="Sign In" />
              <Tab value="register" label="Create Account" />
            </Tabs>
            <Stack component="form" spacing={2.5} onSubmit={handleSubmit}>
              <TextField
                label="Username"
                placeholder="e.g. alex_dev"
                autoComplete="username"
                required
                value={username}
                slotProps={{ htmlInput: { maxLength: 20 } }}
                onChange={(e) => setUsername(e.target.value)}
              />
              <TextField
                type="password"
                required
                label="Password"
                placeholder="Enter your password"
                autoComplete={registerMode ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {registerMode && (
                <TextField
                  label="Display Name"
                  placeholder="How others see you"
                  value={nickname}
                  slotProps={{ htmlInput: { maxLength: 20 } }}
                  onChange={(e) => setNickname(e.target.value)}
                />
              )}
              {registerMode && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Avatar Color</Typography>
                  <ColorPicker value={avatarColor} onChange={setAvatarColor} />
                </Stack>
              )}
              {error && <Alert severity="error">{error}</Alert>}
              <Button
                type="submit"
                variant="contained"
                disabled={joining || !username.trim() || !password.trim()}
              >
                {joining ? 'Please wait...' : registerMode ? 'Join VibeChat' : 'Sign In'}
              </Button>
            </Stack>
          </Card>
        </Stack>
      </Container>
    );
  }
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<DefaultLayout />}>
            <Route index element={<Home />} />
            <Route path="trending" element={<Trending />} />
            <Route path="chat" element={<Chat />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="posts/:id" element={<PostDetails />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="posts" element={<AdminPosts />} />
            <Route path="comments" element={<AdminComments />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <UserProfileModal />
    </BrowserRouter>
  );
}
