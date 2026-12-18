import { useState, useEffect, useCallback } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Home, Flame, MessageSquare, User, Check, X, Shield, WifiOff, RefreshCw } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Avatar from '../components/Avatar';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import useDirectMessageStore from '../store/useDirectMessageStore';
import getEcho from '../utils/echo';

export default function DefaultLayout() {
  const { guest, token } = useAuthStore();
  const unreadTotal = useChatStore((s) => s.unreadTotal);
  const notificationsMuted = useChatStore((s) => s.notificationsMuted);
  const dmConversations = useDirectMessageStore((s) => s.conversations);
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/chat');

  const [toasts, setToasts] = useState([]);
  const [isOffline, setIsOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [reconnecting, setReconnecting] = useState(false);

  // Sync document title with unread count
  useEffect(() => {
    const dmUnread = dmConversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);
    const total = unreadTotal + dmUnread;
    document.title = total > 0 ? `(${total > 99 ? '99+' : total}) VibeChat` : 'VibeChat';
  }, [unreadTotal, dmConversations]);

  // Network online/offline listeners + auto-reconnect
  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      setReconnecting(true);
      const echo = getEcho(token);
      if (echo?.connector?.pusher) {
        try {
          echo.connector.pusher.connect();
        } catch {
          // ignore
        }
      }
      setTimeout(() => setReconnecting(false), 1200);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [token]);

  const handleManualReconnect = () => {
    setReconnecting(true);
    const echo = getEcho(token);
    if (echo?.connector?.pusher) {
      try {
        echo.connector.pusher.connect();
      } catch {
        // ignore
      }
    }
    setTimeout(() => {
      setIsOffline(!navigator.onLine);
      setReconnecting(false);
    }, 1000);
  };

  // Request native notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => { });
    }
  }, []);

  const showNotification = (notification) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, ...notification }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const triggerNativeNotification = useCallback(
    (notification) => {
      if (notificationsMuted) return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      if (document.hidden) {
        try {
          if (notification.commenter_nickname) {
            new Notification(`${notification.commenter_nickname} commented`, {
              body: notification.content || 'Tap to view.',
              icon: '/favicon.ico',
            });
          }
        } catch {
          // ignore
        }
      }
    },
    [notificationsMuted]
  );

  // App-level toast events
  useEffect(() => {
    const handler = (e) => {
      if (e.detail) showNotification(e.detail);
    };
    window.addEventListener('app-toast', handler);
    return () => window.removeEventListener('app-toast', handler);
  }, []);

  // Real-time comment notifications
  useEffect(() => {
    if (!guest || !token) return;
    const echo = getEcho(token);
    if (!echo) return;

    echo.private(`guest-notifications.${guest.id}`).listen('CommentNotification', (e) => {
      if (!notificationsMuted) {
        showNotification(e);
      }
      triggerNativeNotification(e);
    });

    return () => {
      echo.leave(`guest-notifications.${guest.id}`);
    };
  }, [guest, token, notificationsMuted, triggerNativeNotification]);

  const mobileLinks = [
    { to: '/', label: 'Feed', icon: Home, exact: true },
    { to: '/trending', label: 'Explore', icon: Flame },
    { to: '/chat', label: 'Chat', icon: MessageSquare },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  if (guest?.is_admin) {
    mobileLinks.push({ to: '/admin', label: 'Admin', icon: Shield });
  }

  return (
    <div
      className={`min-h-[100dvh] bg-slate-50 dark:bg-slate-950 transition-colors duration-150 ${isChatRoute
          ? 'h-[100dvh] overflow-hidden flex flex-col px-0 sm:px-4 lg:px-6 sm:py-3'
          : 'px-3 sm:px-5 lg:px-8 py-4 pb-20 sm:pb-6'
        }`}
    >
      {/* Offline Banner */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="w-full bg-amber-100 dark:bg-amber-950 border-b border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 px-4 py-2 text-xs font-medium flex items-center justify-center gap-3 z-50 shrink-0"
        >
          <WifiOff size={14} className="shrink-0" />
          <span>You are offline. Messages will retry automatically when your connection returns.</span>
          <button
            type="button"
            onClick={handleManualReconnect}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 hover:bg-amber-300 dark:hover:bg-amber-800 font-semibold cursor-pointer"
          >
            <RefreshCw size={12} className={reconnecting ? 'animate-spin' : ''} />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className={`max-w-7xl w-full mx-auto ${isChatRoute ? 'flex-1 flex flex-col min-h-0' : ''}`}>
        <div className={isChatRoute ? 'hidden sm:block shrink-0' : ''}>
          <Navbar />
        </div>

        <div
          className={
            isChatRoute
              ? 'flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 min-h-0'
              : 'grid grid-cols-1 md:grid-cols-4 gap-5 items-start'
          }
        >
          {/* Desktop Sidebar */}
          <div className={isChatRoute ? 'hidden lg:block lg:col-span-2' : 'hidden md:block md:col-span-1 sticky top-4'}>
            <Sidebar />
          </div>

          {/* Main Content */}
          <main className={isChatRoute ? 'col-span-1 md:col-span-12 lg:col-span-10 min-w-0 min-h-0 flex flex-col' : 'col-span-1 md:col-span-3 min-w-0'}>
            <Outlet />
          </main>
        </div>
      </div>

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none w-full max-w-[320px]"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto surface-elevated rounded-xl p-3 flex items-start gap-3 animate-slide-up"
          >
            {toast.commenter_avatar_url || toast.commenter_nickname ? (
              <>
                <Avatar
                  name={toast.commenter_nickname}
                  avatarUrl={toast.commenter_avatar_url}
                  size="sm"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    {toast.commenter_nickname}
                    <span className="font-normal text-slate-600 dark:text-slate-400"> commented on your post</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {toast.content}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${toast.type === 'error'
                      ? 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400'
                      : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                    }`}
                >
                  {toast.type === 'error' ? <X size={14} /> : <Check size={14} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    {toast.title || 'Notification'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {toast.message}
                  </p>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Mobile Bottom Tab Bar (hidden on /chat so chat input bar has full safe-area bottom) */}
      {!isChatRoute && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800"
        >
          <div className="flex justify-around items-center px-2 pt-2 pb-safe">
            {mobileLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.exact}
                className="flex-1"
              >
                {({ isActive }) => (
                  <div className="flex flex-col items-center gap-0.5 py-1">
                    <div
                      className={`flex items-center justify-center w-10 h-7 rounded-lg transition-colors ${isActive
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                      <link.icon size={18} />
                    </div>
                    <span
                      className={`text-[11px] font-semibold ${isActive
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-600 dark:text-slate-400'
                        }`}
                    >
                      {link.label}
                    </span>
                  </div>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
