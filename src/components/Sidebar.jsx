import { List, ListItemButton, Paper, Typography } from '@mui/material';
import Home from '@mui/icons-material/HomeOutlined';
import Flame from '@mui/icons-material/LocalFireDepartmentOutlined';
import MessageSquare from '@mui/icons-material/ChatBubbleOutlined';
import User from '@mui/icons-material/PersonOutlined';
import Shield from '@mui/icons-material/ShieldOutlined';
import { NavLink } from 'react-router-dom';

import useAuthStore from '../store/useAuthStore';

export default function Sidebar() {
  const { guest } = useAuthStore();

  const links = [
    { to: '/', label: 'Feed', icon: Home, exact: true },
    { to: '/trending', label: 'Trending', icon: Flame },
    { to: '/chat', label: 'Chat', icon: MessageSquare },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  if (guest?.is_admin) {
    links.push({ to: '/admin', label: 'Admin', icon: Shield });
  }

  return (
    <Paper component="aside">
      <List component="nav" aria-label="Main navigation" sx={{ p: 1 }}>
        {links.map((l) => (
          <ListItemButton
            component={NavLink}
            end={l.exact}
            to={l.to}
            key={l.to}
            sx={{
              gap: 1.5,
              borderRadius: 1,
              '&.active': { bgcolor: 'action.selected', color: 'accent.main' },
            }}
          >
            <l.icon />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {l.label}
            </Typography>
          </ListItemButton>
        ))}
      </List>
    </Paper>
  );
}
