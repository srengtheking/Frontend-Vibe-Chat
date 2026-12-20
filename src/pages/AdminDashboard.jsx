import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Box, Button, Card, Grid, Skeleton, Stack, Typography } from '@mui/material';
import Shield from '@mui/icons-material/ShieldOutlined';
import People from '@mui/icons-material/PeopleOutlined';
import Forum from '@mui/icons-material/ForumOutlined';
import Favorite from '@mui/icons-material/FavoriteBorder';
import Article from '@mui/icons-material/ArticleOutlined';
import ArrowForward from '@mui/icons-material/ArrowForward';
import { adminService } from '../services/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await adminService.getStats();
        setStats(res.data.stats);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) {
    return (
      <Stack spacing={2} aria-label="Loading dashboard">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} height={72} />
        ))}
      </Stack>
    );
  }
  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button component={Link} to="/profile" color="inherit">
            Go to Profile
          </Button>
        }
      >
        {error}
      </Alert>
    );
  }

  const statsCards = [
    { title: 'Total Guests', value: stats?.total_guests, icon: <People color="primary" /> },
    { title: 'Total Posts', value: stats?.total_posts, icon: <Article color="info" /> },
    { title: 'Total Comments', value: stats?.total_comments, icon: <Forum color="secondary" /> },
    { title: 'Total Likes', value: stats?.total_likes, icon: <Favorite color="error" /> },
  ];

  return (
    <Stack spacing={3}>
      <Stack sx={{ alignItems: 'center' }} direction="row" spacing={1.5}>
        <Shield color="primary" fontSize="large" />
        <Box>
          <Typography variant="h5" component="h1">
            Admin Control Center
          </Typography>
          <Typography color="text.secondary">System overview and moderation features.</Typography>
        </Box>
      </Stack>
      <Grid container spacing={2}>
        {statsCards.map((stat) => (
          <Grid key={stat.title} size={{ xs: 6, md: 3 }}>
            <Card sx={{ p: 2.5 }}>
              <Stack spacing={1}>
                {stat.icon}
                <Typography variant="body2" color="text.secondary">
                  {stat.title}
                </Typography>
                <Typography variant="h4">{stat.value}</Typography>
              </Stack>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ p: 3, height: 1 }}>
            <Stack spacing={2}>
              <Typography variant="h6">Post Moderation</Typography>
              <Typography color="text.secondary">
                Search, filter, inspect, and delete posts that violate policies.
              </Typography>
              <Button component={Link} to="/admin/posts" variant="contained" endIcon={<ArrowForward />}>
                Manage Posts
              </Button>
            </Stack>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ p: 3, height: 1 }}>
            <Stack spacing={2}>
              <Typography variant="h6">Comment Moderation</Typography>
              <Typography color="text.secondary">
                Moderate discussions and remove spam or inappropriate replies.
              </Typography>
              <Button component={Link} to="/admin/comments" variant="contained" endIcon={<ArrowForward />}>
                Manage Comments
              </Button>
            </Stack>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
