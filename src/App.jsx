import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MessageSquare, AlertCircle, Check } from 'lucide-react';

// Eager Pages
import Home from './pages/Home';
const Chat = lazy(() => import('./pages/Chat'));
const Trending = lazy(() => import('./pages/Trending'));
const Profile = lazy(() => import('./pages/Profile'));

// Lazy Pages (Route-level code splitting)
const Settings = lazy(() => import('./pages/Settings'));
import Notifications from './pages/Notifications';
const PostDetails = lazy(() => import('./pages/PostDetails'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminPosts = lazy(() => import('./pages/AdminPosts'));
const AdminComments = lazy(() => import('./pages/AdminComments'));

// Layouts
import DefaultLayout from './layouts/DefaultLayout';

// Store
import useAuthStore from './store/useAuthStore';

// Components
import UserProfileModal from './components/UserProfileModal';
import Avatar from './components/Avatar';
import { AVATAR_COLORS } from './utils/avatarColors';
import ThemeToggle from './components/ThemeToggle';

function RouteFallback() {
  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4 animate-pulse" aria-label="Loading page">
      <div className="h-8 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="surface-card rounded-2xl p-6 space-y-3">
        <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

export default function App() {
  const { isAuthenticated, register, login, initAuth, initDarkMode, error, setError } = useAuthStore();

  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0].hex);
  const [nickname, setNickname] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    initAuth();
    const cleanupTheme = initDarkMode();
    return () => {
      if (typeof cleanupTheme === 'function') cleanupTheme();
    };
  }, [initAuth, initDarkMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || joining) return;

    setJoining(true);
    setError(null);

    if (authMode === 'register') {
      const displayName = nickname.trim() || username.trim();
      const avatarToken = `solid:${avatarColor}`;
      await register(username.trim(), password, displayName, avatarToken);
    } else {
      await login(username.trim(), password);
    }
    setJoining(false);
  };

  if (!isAuthenticated) {
    const previewName =
      authMode === 'register'
        ? nickname.trim() || username.trim() || 'VibeChat'
        : username.trim() || 'VibeChat';

    return (
      <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 transition-colors duration-150">
        <div className="w-full max-w-md flex justify-end mb-3">
          <ThemeToggle />
        </div>

        <main className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              {authMode === 'register' ? (
                <Avatar name={previewName} color={avatarColor} size="xl" />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center">
                  <MessageSquare size={28} />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">VibeChat</h1>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                {authMode === 'register'
                  ? 'Pick a username and avatar color to start chatting.'
                  : 'Sign in to join rooms and direct messages.'}
              </p>
            </div>

            {/* Auth Mode Tabs */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                onClick={() => {
                  setAuthMode('login');
                  setError(null);
                }}
                className={`py-2 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => {
                  setAuthMode('register');
                  setError(null);
                }}
                className={`py-2 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-1 text-left">
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-username"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Username
                </label>
                <input
                  id="auth-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. alex_dev"
                  maxLength={20}
                  autoComplete="username"
                  required
                  className="input-base"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                  required
                  className="input-base"
                />
              </div>

              {authMode === 'register' && (
                <div className="space-y-4 pt-1">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-nickname"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300 block"
                    >
                      Display Name
                    </label>
                    <input
                      id="auth-nickname"
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="How others see you"
                      maxLength={20}
                      className="input-base"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Avatar Color
                    </span>
                    <div
                      className="grid grid-cols-8 gap-2"
                      role="radiogroup"
                      aria-label="Choose avatar color"
                    >
                      {AVATAR_COLORS.map((color) => {
                        const selected = avatarColor === color.hex;
                        return (
                          <button
                            key={color.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={color.label}
                            onClick={() => setAvatarColor(color.hex)}
                            style={{ backgroundColor: color.hex }}
                            className={`w-9 h-9 rounded-lg flex items-center justify-center text-white transition-transform cursor-pointer ${
                              selected
                                ? 'ring-2 ring-offset-2 ring-indigo-600 dark:ring-offset-slate-900 scale-105'
                                : 'opacity-85 hover:opacity-100'
                            }`}
                          >
                            {selected && <Check size={16} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={joining || !username.trim() || !password.trim()}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {joining ? 'Please wait...' : authMode === 'register' ? 'Join VibeChat' : 'Sign In'}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<DefaultLayout />}>
            <Route index element={<Home />} />
            <Route path="trending" element={<Trending />} />
            <Route path="chat" element={<Chat />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="posts/:id" element={<PostDetails />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="posts" element={<AdminPosts />} />
            <Route path="comments" element={<AdminComments />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <UserProfileModal />
    </BrowserRouter>
  );
}
