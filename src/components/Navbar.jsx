import { MessageSquare, LogOut } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import ThemeToggle from './ThemeToggle';
import Avatar from './Avatar';

export default function Navbar() {
  const { guest, logout } = useAuthStore();

  return (
    <header className="surface-card px-4 sm:px-5 py-2.5 rounded-2xl mb-4 flex justify-between items-center">
      {/* Brand */}
      <Link to="/" className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
          <MessageSquare size={16} />
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-bold text-slate-900 dark:text-white text-sm tracking-tight">
            Vibe<span className="text-indigo-600 dark:text-indigo-400">Chat</span>
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Real-time
          </span>
        </div>
      </Link>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        <ThemeToggle />

        {guest && (
          <>
            <NavLink
              to="/profile"
              className="hidden sm:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <Avatar name={guest.nickname} avatarUrl={guest.avatar_url} size="sm" status="online" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[100px] truncate">
                {guest.nickname}
              </span>
            </NavLink>

            <Link to="/profile" className="sm:hidden" aria-label="Profile">
              <Avatar name={guest.nickname} avatarUrl={guest.avatar_url} size="sm" status="online" />
            </Link>

            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:border-red-200 dark:hover:border-red-900 transition-colors cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
