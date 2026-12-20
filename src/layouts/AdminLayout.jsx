import { Outlet, Navigate, Link, NavLink } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Container,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import Shield from '@mui/icons-material/ShieldOutlined';
import Dashboard from '@mui/icons-material/DashboardOutlined';
import Article from '@mui/icons-material/ArticleOutlined';
import Forum from '@mui/icons-material/ForumOutlined';
import ArrowBack from '@mui/icons-material/ArrowBack';
import useAuthStore from '../store/useAuthStore';
import ThemeToggle from '../components/ThemeToggle';

export default function AdminLayout() {
  const { guest } = useAuthStore();
  if (!guest || !guest.is_admin) return <Navigate to="/" replace />;

  const items = [
    { to: '/admin', label: 'Dashboard', icon: <Dashboard /> },
    { to: '/admin/posts', label: 'Manage Posts', icon: <Article /> },
    { to: '/admin/comments', label: 'Manage Comments', icon: <Forum /> },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack spacing={2}>
        <AppBar position="static" color="inherit">
          <Toolbar sx={{ gap: 1.5 }}>
            <Shield color="primary" />
            <Typography variant="subtitle1" sx={{ flex: 1 }}>
              VibeChat Admin
            </Typography>
            <ThemeToggle />
            <Button component={Link} to="/" startIcon={<ArrowBack />}>
              Exit Panel
            </Button>
          </Toolbar>
        </AppBar>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0,1fr)', md: '240px minmax(0, 1fr)' },
            gap: 2,
            alignItems: 'start',
          }}
        >
          <Paper component="nav" aria-label="Admin navigation">
            <List>
              {items.map((item) => (
                <ListItemButton
                  key={item.to}
                  component={NavLink}
                  end
                  to={item.to}
                  sx={{
                    '&.active': {
                      bgcolor: 'action.selected',
                      color: 'accent.main',
                      '& .MuiListItemIcon-root': { color: 'inherit' },
                    },
                  }}
                >
                  <ListItemIcon>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.label} />
                </ListItemButton>
              ))}
            </List>
          </Paper>
          <Box component="main" sx={{ minWidth: 0 }}>
            <Outlet />
          </Box>
        </Box>
      </Stack>
    </Container>
  );
}
