import {
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Paper,
  List,
  ListSubheader,
  ListItemButton,
  Typography,
} from '@mui/material';
import Search from '@mui/icons-material/Search';
import Close from '@mui/icons-material/Close';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

import auth from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';

export default function SearchBar() {
  const key = 'recent-' + auth((s) => s.guest?.id);
  const [recent, save] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'));
  const [focus, show] = useState(false);
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = usePostStore();
  const [localValue, setLocalValue] = useState(searchQuery);

  // Debounce search query update
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(localValue.trim());
      if (localValue.trim())
        save((old) => {
          const list = [localValue.trim(), ...old.filter((v) => v !== localValue.trim())].slice(0, 5);
          localStorage.setItem(key, JSON.stringify(list));
          return list;
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [localValue, setSearchQuery, key]);

  const handleClear = () => {
    setLocalValue('');
    setSearchQuery('');
  };

  return (
    <Box
      sx={{ position: 'relative' }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      <TextField
        type="search"
        placeholder="Search"
        value={localValue}
        onFocus={() => show(true)}
        onChange={(e) => {
          setLocalValue(e.target.value);
          navigate('/');
        }}
        slotProps={{
          htmlInput: { maxLength: 100, 'aria-label': 'Search posts or nicknames' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: localValue ? (
              <IconButton edge="end" aria-label="Clear search" onClick={handleClear}>
                <Close fontSize="small" />
              </IconButton>
            ) : null,
          },
        }}
        sx={{
          '& .MuiOutlinedInput-root': { borderRadius: 6, bgcolor: 'action.hover', pl: { xs: 1, sm: 2 } },
          '& input::-webkit-search-cancel-button': { display: 'none' },
        }}
      />
      {focus && !localValue && recent.length > 0 && (
        <Paper sx={{ position: 'absolute', top: '100%', mt: 1, width: 1, minWidth: 180, zIndex: 2 }}>
          <List subheader={<ListSubheader>Recent searches</ListSubheader>}>
            {recent.map((v) => (
              <ListItemButton
                key={v}
                onClick={() => {
                  setLocalValue(v);
                  navigate('/');
                  show(false);
                }}
              >
                <Typography noWrap>{v}</Typography>
              </ListItemButton>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
}
