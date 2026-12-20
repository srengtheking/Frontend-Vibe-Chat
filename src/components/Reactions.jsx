import { Button, Box, Stack, Typography, Popover, IconButton, Tooltip } from '@mui/material';
import ThumbsUp from '@mui/icons-material/ThumbUpOutlined';
import Heart from '@mui/icons-material/Favorite';
import HandHeart from '@mui/icons-material/VolunteerActivism';
import Laugh from '@mui/icons-material/SentimentVerySatisfied';
import CircleAlert from '@mui/icons-material/AutoAwesome';
import Frown from '@mui/icons-material/SentimentDissatisfied';
import Angry from '@mui/icons-material/SentimentVeryDissatisfied';
import { useState, useRef } from 'react';

import client from '../api/client';
import usePostStore from '../store/usePostStore';
const choices = {
  Like: [ThumbsUp, '#1d4ed8'],
  Love: [Heart, '#be123c'],
  Care: [HandHeart, '#9a3412'],
  Haha: [Laugh, '#854d0e'],
  Wow: [CircleAlert, '#6b21a8'],
  Sad: [Frown, '#0369a1'],
  Angry: [Angry, '#b91c1c'],
};
function Badge({ name }) {
  const [Icon, color] = Object.hasOwn(choices, name) ? choices[name] : choices.Like;
  return (
    <Box
      component="span"
      title={name}
      sx={{
        display: 'inline-grid',
        placeItems: 'center',
        height: 28,
        width: 28,
        borderRadius: '50%',
        bgcolor: color,
        color: 'white',
      }}
    >
      <Icon sx={{ fontSize: 17 }} />
    </Box>
  );
}
export default function Reactions({ post }) {
  const [open, set] = useState(false),
    timer = useRef(),
    held = useRef(false);
  const [busy, lock] = useState(false);
  async function choose(name) {
    if (busy) return;
    lock(true);
    set(false);
    try {
      const res = await client.post('/posts/' + post.id + '/like', {
        reaction: name === post.reaction ? null : name,
      });
      usePostStore.getState().syncPost(res.data.data);
    } catch {
      window.dispatchEvent(
        new CustomEvent('app-toast', { detail: { type: 'error', message: 'Could not update reaction' } }),
      );
    } finally {
      lock(false);
    }
  }
  const firstChoice = useRef(null);
  const keyboard = useRef(false);
  const trigger = useRef(null),
    leave = useRef();
  const show = () => {
    clearTimeout(leave.current);
    set(true);
  };
  const hide = () => {
    leave.current = setTimeout(() => set(false), 140);
  };
  return (
    <>
      <Button
        ref={trigger}
        disabled={busy}
        aria-expanded={open}
        aria-haspopup="true"
        color={post.reaction ? 'primary' : 'inherit'}
        startIcon={post.reaction ? <Badge name={post.reaction} /> : <ThumbsUp />}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') show();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') hide();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          show();
        }}
        onPointerDown={() => {
          held.current = false;
          timer.current = setTimeout(() => {
            held.current = true;
            show();
          }, 420);
        }}
        onPointerCancel={() => clearTimeout(timer.current)}
        onPointerUp={() => clearTimeout(timer.current)}
        onTouchEnd={() => clearTimeout(timer.current)}
        onKeyDown={(e) => {
          if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            keyboard.current = true;
            show();
            firstChoice.current?.focus();
          }
          if (e.key === 'Escape') set(false);
        }}
        onClick={() => {
          if (!held.current) choose(post.reaction || 'Like');
        }}
      >
        {post.reaction || 'Like'}
      </Button>
      <Popover
        disableAutoFocus
        disableEnforceFocus
        disableRestoreFocus
        disableScrollLock
        open={open}
        anchorEl={() => trigger.current}
        onClose={() => set(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        sx={{ pointerEvents: 'none' }}
        slotProps={{
          transition: {
            onEntered: () => {
              if (keyboard.current) firstChoice.current?.focus();
            },
            onExited: () => {
              if (keyboard.current) trigger.current?.focus();
              keyboard.current = false;
            },
          },
          paper: {
            onMouseEnter: show,
            onMouseLeave: () => {
              if (!keyboard.current) hide();
            },
            sx: {
              pointerEvents: 'auto',
              display: 'flex',
              flexWrap: 'wrap',
              p: 0.25,
              borderRadius: 4,
              boxShadow: '0 4px 20px #0002',
            },
          },
        }}
      >
        {Object.keys(choices).map((name) => (
          <Tooltip key={name} title={name}>
            <IconButton
              ref={name === 'Like' ? firstChoice : undefined}
              aria-label={name}
              sx={{ p: 0.5 }}
              onClick={() => choose(name)}
            >
              <Badge name={name} />
            </IconButton>
          </Tooltip>
        ))}
      </Popover>
    </>
  );
}
export function Summary({ post }) {
  return (
    post.likes_count > 0 && (
      <Stack direction="row" sx={{ gap: 0.5, mt: 1.5, alignItems: 'center' }}>
        {Object.entries(post.reactions || {})
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([name]) => (
            <Badge key={name} name={name} />
          ))}
        <Typography variant="body2" color="text.secondary">
          {post.likes_count}
        </Typography>
      </Stack>
    )
  );
}
