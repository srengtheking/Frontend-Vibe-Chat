import { Tooltip, IconButton } from '@mui/material';
import Sun from '@mui/icons-material/LightModeOutlined';
import Moon from '@mui/icons-material/DarkModeOutlined';
import useAuthStore from '../store/useAuthStore';
export default function ThemeToggle() {
  const { darkMode, toggleDarkMode } = useAuthStore();
  const label = darkMode ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={toggleDarkMode}>
        {darkMode ? <Sun /> : <Moon />}
      </IconButton>
    </Tooltip>
  );
}
