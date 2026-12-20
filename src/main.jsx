import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import { ThemeProvider, CssBaseline, useMediaQuery } from '@mui/material';
import { appTheme } from './theme';
import useAuthStore from './store/useAuthStore';
import { StrictMode, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';

export function ThemedApp() {
  const dark = useAuthStore((s) => s.darkMode);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const theme = useMemo(() => appTheme(dark ? 'dark' : 'light', reduced), [dark, reduced]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  );
}
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" transition={{ duration: 0.15 }}>
      <ThemedApp />
    </MotionConfig>
  </StrictMode>,
);

if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => console.warn('Push unavailable'));
