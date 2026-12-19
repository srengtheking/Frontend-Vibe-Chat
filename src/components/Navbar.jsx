import Notifications from '../pages/Notifications';
import inbox from '../store/inbox';
import { useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bell, MessageCircle, LogOut } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import ThemeToggle from './ThemeToggle';
import Avatar from './Avatar';
import SearchBar from './SearchBar';

export default function Navbar({ links }) {
  const menu = useRef(),
    count = inbox((s) => s.count);
  const { guest, logout } = useAuthStore();
  return (
    <header className="surface-card rounded-2xl flex items-center gap-1 sm:gap-4 px-2 py-2 mb-3">
      <Link
        to="/"
        aria-label="VibeChat home"
        className="flex items-center gap-2 font-extrabold text-xl text-[var(--accent-text)]"
      >
        <MessageCircle />
        <span className="hidden lg:block">VibeChat</span>
      </Link>
      <div className="min-w-0 flex-1 max-w-sm mx-auto">
        <SearchBar />
      </div>
      <nav className="hidden md:flex flex-1 justify-center">
        {links.map((l) => (
          <NavLink
            key={l.to}
            end={l.exact}
            aria-label={l.label}
            title={l.label}
            to={l.to}
            className="tool flex-1 aria-[current=page]:border-b-4 aria-[current=page]:border-indigo-600 aria-[current=page]:text-[var(--accent-text)]"
          >
            <l.icon />
          </NavLink>
        ))}
      </nav>
      <Link to="/chat" className="tool" aria-label="Messages">
        <MessageCircle />
      </Link>
      <details
        ref={menu}
        onKeyDown={(e) => {
          if (e.key === 'Escape') menu.current.open = false;
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
        }}
      >
        <summary className="tool relative" aria-label={'Notifications, ' + count + ' unread'}>
          <Bell />
          {count > 0 && (
            <b className="absolute top-0 right-0 bg-red-700 text-white rounded-full text-xs px-1">{count}</b>
          )}
        </summary>
        <div className="absolute top-full right-0 max-h-[72dvh] overflow-auto w-96 max-w-full shadow-xl rounded-2xl">
          <Notifications compact close={() => (menu.current.open = false)} />
        </div>
      </details>
      <details
        className="relative"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
        }}
      >
        <summary aria-label="Account" className="tool">
          <Avatar name={guest?.nickname} avatarUrl={guest?.avatar_url} size="sm" />
        </summary>
        <div className="popup">
          <Link to="/profile">Profile</Link>
          <Link to="/settings">Settings</Link>
          <div className="flex items-center justify-between">
            Theme <ThemeToggle />
          </div>
          <button onClick={logout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </details>
    </header>
  );
}
