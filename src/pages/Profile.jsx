import { useEffect, useState, lazy } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Grid,
  Stack,
  Switch,
  Tabs,
  Tab,
  TextField,
  Typography,
} from '@mui/material';
import AdminPanelSettings from '@mui/icons-material/AdminPanelSettingsOutlined';
import Edit from '@mui/icons-material/EditOutlined';
import LightMode from '@mui/icons-material/LightModeOutlined';
import DarkMode from '@mui/icons-material/DarkModeOutlined';
import useAuthStore from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';
import client from '../api/client';
import PostCard from '../components/PostCard';
import Avatar from '../components/Avatar';
import ColorPicker from '../components/ColorPicker';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import { parseAvatarColor } from '../utils/avatarColors';

const Settings = lazy(() => import('./Settings'));

function Timeline({ id, photos }) {
  const items = usePostStore((s) => s.profilePosts);
  const [page, advance] = useState(1);
  const [more, next] = useState(false);
  const [state, status] = useState('Loading...');

  useEffect(() => {
    const controller = new AbortController();
    client
      .get('/guests/' + id + '/posts', {
        params: { page, photos: Number(photos) },
        signal: controller.signal,
      })
      .then(({ data }) => {
        usePostStore.setState((s) => ({
          profilePosts: page === 1 ? data.data : [...s.profilePosts, ...data.data],
        }));
        next(page < data.meta.last_page);
        status(data.data.length ? '' : 'Nothing shared yet');
      })
      .catch(() => {
        if (!controller.signal.aborted) status('Could not load profile posts');
      });
    return () => controller.abort();
  }, [id, photos, page]);

  return (
    <Stack spacing={2}>
      {state ? (
        state === 'Loading...' ? (
          <LoadingSkeleton />
        ) : (
          <EmptyState title={state} message="" />
        )
      ) : (
        items.map((post) => <PostCard post={post} key={post.id} />)
      )}
      {more && <Button onClick={() => advance((current) => current + 1)}>View more</Button>}
    </Stack>
  );
}

export default function Profile() {
  const { guest, updateProfile, promoteToAdmin, darkMode, toggleDarkMode, error, loading } = useAuthStore();
  const [tab, select] = useState('Posts');
  const [bio, describe] = useState(guest?.bio || '');
  const initialColor = parseAvatarColor(guest?.avatar_url, guest?.nickname);
  const [nickname, setNickname] = useState(guest?.nickname || '');
  const [avatarColor, setAvatarColor] = useState(initialColor);
  const [adminKey, setAdminKey] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [adminSuccess, setAdminSuccess] = useState(false);
  const [adminError, setAdminError] = useState('');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSuccess(false);
    if (!nickname.trim()) return;

    const success = await updateProfile(nickname.trim(), `solid:${avatarColor}`, bio);
    if (success) {
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    }
  };

  const handlePromoteAdmin = async (e) => {
    e.preventDefault();
    setAdminSuccess(false);
    setAdminError('');
    if (!adminKey.trim()) return;

    const success = await promoteToAdmin(adminKey);
    if (success) {
      setAdminSuccess(true);
      setAdminKey('');
    } else {
      setAdminError(error || 'Failed to verify admin key.');
    }
  };

  const hasChanges =
    nickname.trim() !== (guest?.nickname || '') || avatarColor !== initialColor || bio !== (guest?.bio || '');

  return (
    <Stack spacing={2} sx={{ maxWidth: 680, mx: 'auto', pb: 6 }}>
      <Card>
        <Box aria-hidden="true" sx={{ height: 112, bgcolor: 'primary.main' }} />
        <Box sx={{ px: 2.5, pb: 2.5, mt: { xs: -5, sm: -2 } }}>
          <Stack sx={{ alignItems: 'center' }} direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
            <Avatar
              name={nickname || guest?.nickname}
              color={avatarColor}
              size="xl"
              status="online"
              sx={{ border: 3, borderColor: 'background.paper' }}
            />
            <Box
              sx={{
                pt: { sm: 3 },
                overflowWrap: 'anywhere',
                textAlign: { xs: 'center', sm: 'left' },
                minWidth: 0,
                flex: 1,
              }}
            >
              <Stack
                sx={{
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  justifyContent: { xs: 'center', sm: 'flex-start' },
                }}
                direction="row"
                spacing={1}
              >
                <Typography component="h1" variant="h5">
                  {guest?.nickname}
                </Typography>
                {guest?.is_admin && (
                  <Chip icon={<AdminPanelSettings />} label="Admin" size="small" color="primary" />
                )}
              </Stack>
              <Typography color="text.secondary">
                {guest?.bio || 'Active and visible in chat rooms'}
              </Typography>
            </Box>
          </Stack>
        </Box>
        <Tabs
          variant="fullWidth"
          value={tab}
          onChange={(_, value) => select(value)}
          aria-label="Profile sections"
        >
          {['Posts', 'About', 'Photos'].map((value) => (
            <Tab key={value} value={value} label={value} />
          ))}
        </Tabs>
      </Card>
      {tab !== 'About' ? (
        guest && <Timeline key={tab} id={guest.id} photos={tab === 'Photos'} />
      ) : (
        <Stack spacing={2}>
          <Settings />
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ p: 3 }}>
                <Stack component="form" spacing={2} onSubmit={handleUpdateProfile}>
                  <Typography variant="h6">
                    <Edit sx={{ verticalAlign: 'middle', mr: 1 }} />
                    Profile Settings
                  </Typography>
                  <TextField
                    label="Bio"
                    multiline
                    minRows={3}
                    maxRows={6}
                    slotProps={{ htmlInput: { maxLength: 200 } }}
                    value={bio}
                    onChange={(e) => describe(e.target.value)}
                  />
                  <TextField
                    id="profile-nickname"
                    label="Display Name"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Choose display name..."
                    slotProps={{ htmlInput: { maxLength: 20 } }}
                    required
                  />
                  <Typography variant="subtitle2">Avatar Color</Typography>
                  <ColorPicker value={avatarColor} onChange={setAvatarColor} />
                  {profileSuccess && <Alert severity="success">Profile updated.</Alert>}
                  {error && <Alert severity="error">{error}</Alert>}
                  <Button type="submit" variant="contained" disabled={loading || !hasChanges}>
                    {loading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </Stack>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={2}>
                <Card sx={{ p: 3 }}>
                  <Stack spacing={1.5}>
                    <Typography variant="h6">
                      {darkMode ? (
                        <DarkMode sx={{ verticalAlign: 'middle', mr: 1 }} />
                      ) : (
                        <LightMode sx={{ verticalAlign: 'middle', mr: 1 }} />
                      )}
                      Appearance
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Defaults to your system preference. Toggle manually at any time.
                    </Typography>
                    <Stack sx={{ alignItems: 'center', justifyContent: 'space-between' }} direction="row">
                      <Typography>{darkMode ? 'Dark Mode' : 'Light Mode'}</Typography>
                      <Switch
                        slotProps={{ input: { 'aria-label': 'Toggle dark mode' } }}
                        checked={darkMode}
                        onChange={toggleDarkMode}
                      />
                    </Stack>
                  </Stack>
                </Card>
                {!guest?.is_admin && (
                  <Card sx={{ p: 3 }}>
                    <Stack component="form" spacing={2} onSubmit={handlePromoteAdmin}>
                      <Typography variant="h6">
                        <AdminPanelSettings sx={{ verticalAlign: 'middle', mr: 1 }} />
                        Admin Access
                      </Typography>
                      <TextField
                        type="password"
                        value={adminKey}
                        onChange={(e) => setAdminKey(e.target.value)}
                        placeholder="Enter admin secret key"
                        label="Admin secret key"
                      />
                      {adminSuccess && <Alert severity="success">Admin access granted.</Alert>}
                      {adminError && <Alert severity="error">{adminError}</Alert>}
                      <Button type="submit" disabled={!adminKey.trim() || loading}>
                        Verify Key
                      </Button>
                    </Stack>
                  </Card>
                )}
              </Stack>
            </Grid>
          </Grid>
        </Stack>
      )}
    </Stack>
  );
}
