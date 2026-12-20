import {
  AppBar,
  Toolbar,
  Button,
  IconButton,
  Stack,
  Box,
  Badge,
  Menu,
  MenuItem,
  Popover,
  Tooltip,
} from '@mui/material';
import Logo from '@mui/icons-material/ForumRounded';
import Messages from '@mui/icons-material/ChatBubbleOutlined';
import Bell from '@mui/icons-material/NotificationsNone';
import Person from '@mui/icons-material/PersonOutlined';
import Settings from '@mui/icons-material/SettingsOutlined';
import Logout from '@mui/icons-material/Logout';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Notifications from '../pages/Notifications';
import inbox from '../store/inbox';
import useAuthStore from '../store/useAuthStore';
import Avatar from './Avatar';
import SearchBar from './SearchBar';
import ThemeToggle from './ThemeToggle';
export default function Navbar({ links }) {
  const { guest, logout } = useAuthStore(),
    count = inbox((s) => s.count);
  const [account, setAccount] = useState(null),
    [bell, setBell] = useState(null);
  const close = () => setAccount(null);
  return (
    <AppBar color="inherit" position="sticky" sx={{ borderRadius: 0, top: 0 }}>
      <Toolbar
        disableGutters
        sx={{
          width: 1,
          maxWidth: 1320,
          mx: 'auto',
          gap: { xs: 0, sm: 1 },
          px: { xs: 1, md: 2 },
          minHeight: 64,
        }}
      >
        <Button
          component={Link}
          to="/"
          aria-label="VibeChat home"
          sx={{ p: 0, fontWeight: 700, fontSize: 21, letterSpacing: '-.04em', mr: { sm: 1 } }}
        >
          <Logo sx={{ fontSize: 31 }} />
          <Box component="span" sx={{ display: { xs: 'none', lg: 'inline' }, ml: 1 }}>
            VibeChat
          </Box>
        </Button>
        <Box sx={{ minWidth: 0, flex: 1, maxWidth: 380, mx: 'auto' }}>
          <SearchBar />
        </Box>
        <Stack
          direction="row"
          component="nav"
          sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, alignSelf: 'stretch', mx: 1 }}
        >
          {links.map((l) => (
            <Tooltip key={l.to} title={l.label}>
              <Button
                component={NavLink}
                end={l.exact}
                to={l.to}
                aria-label={l.label}
                sx={{
                  flex: 1,
                  color: 'text.secondary',
                  borderRadius: 0,
                  borderBottom: 3,
                  borderColor: 'transparent',
                  '&.active': { color: 'accent.main', borderColor: 'primary.main' },
                }}
              >
                <l.icon />
              </Button>
            </Tooltip>
          ))}
        </Stack>
        <IconButton aria-label="Messages" component={Link} to="/chat">
          <Messages />
        </IconButton>
        <IconButton
          aria-label={'Notifications, ' + count + ' unread'}
          aria-expanded={!!bell}
          onClick={(e) => setBell(e.currentTarget)}
        >
          <Badge color="error" badgeContent={count}>
            <Bell />
          </Badge>
        </IconButton>
        <Popover
          open={!!bell}
          anchorEl={bell}
          onClose={() => setBell(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{ paper: { sx: { width: 390, maxHeight: '72dvh' } } }}
        >
          <Notifications compact close={() => setBell(null)} />
        </Popover>
        <IconButton
          aria-label="Account"
          aria-haspopup="menu"
          aria-expanded={!!account}
          sx={{ p: 0.5 }}
          onClick={(e) => setAccount(e.currentTarget)}
        >
          <Avatar size="sm" name={guest?.nickname} avatarUrl={guest?.avatar_url} />
        </IconButton>
        <Menu open={!!account} anchorEl={account} onClose={close}>
          <MenuItem component={Link} to="/profile" onClick={close}>
            <Person />
            Profile
          </MenuItem>
          <MenuItem component={Link} to="/settings" onClick={close}>
            <Settings />
            Settings
          </MenuItem>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2 }}>
            Theme <ThemeToggle />
          </Stack>
          <MenuItem
            onClick={() => {
              close();
              logout();
            }}
          >
            <Logout />
            Logout
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
