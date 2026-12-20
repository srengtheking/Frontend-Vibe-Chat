import { Stack, Card, List, ListItemButton, Typography } from '@mui/material';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import usePostStore from '../store/usePostStore';
import Avatar from './Avatar';

export default function Rail() {
  const { trendingPosts, fetchTrending, online = [] } = usePostStore();
  useEffect(() => {
    fetchTrending();
  }, [fetchTrending]);
  return (
    <Stack
      component="aside"
      spacing={2}
      sx={{ display: { xs: 'none', lg: 'flex' }, position: 'sticky', top: 88, minWidth: 0 }}
    >
      <Card sx={{ p: 2 }}>
        <Typography
          component={Link}
          to="/trending"
          variant="subtitle1"
          sx={{ display: 'inline-flex', minHeight: 40, alignItems: 'center' }}
        >
          Trending
        </Typography>
        <List disablePadding>
          {trendingPosts.map((p, i) => (
            <ListItemButton
              key={p.id}
              component={Link}
              to={'/posts/' + p.id}
              sx={{ gap: 1.5, px: 0, minHeight: 48 }}
            >
              <Typography variant="subtitle2" color="accent.main">
                0{i + 1}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  overflowWrap: 'anywhere',
                }}
              >
                {p.content || 'Media post'}
              </Typography>
            </ListItemButton>
          ))}
        </List>
      </Card>
      <Card sx={{ p: 2, maxHeight: '40vh', overflow: 'auto' }}>
        <Typography variant="subtitle1">Who's online</Typography>
        {!online.length && (
          <Typography variant="body2" color="text.secondary">
            No one is online yet
          </Typography>
        )}
        {online.map((u) => (
          <Stack key={u.id} direction="row" sx={{ gap: 1.5, mt: 1.5, alignItems: 'center' }}>
            <Avatar status="online" size="sm" name={u.nickname} avatarUrl={u.avatar_url} />
            <Typography noWrap variant="body2">
              {u.nickname}
            </Typography>
          </Stack>
        ))}
      </Card>
    </Stack>
  );
}
