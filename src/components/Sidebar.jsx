import { NavLink } from 'react-router-dom';
import { Home, Flame, MessageSquare, User, Shield } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import Avatar from './Avatar';

export default function Sidebar() {
  const { guest } = useAuthStore();

  const links = [
    { to: '/', label: 'Feed', icon: Home, exact: true },
    { to: '/trending', label: 'Trending', icon: Flame },
    { to: '/chat', label: 'Chat', icon: MessageSquare },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  if (guest?.is_admin) {
    links.push({ to: '/admin', label: 'Admin', icon: Shield });
  }

  return (
    <aside className="surface-card rounded-2xl overflow-hidden h-fit">
      {guest && (
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <NavLink to="/profile" className="flex items-center gap-3">
            <Avatar name={guest.nickname} avatarUrl={guest.avatar_url} size="md" status="online" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate leading-tight">
                {guest.nickname}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">
                Online
              </p>
            </div>
          </NavLink>
        </div>
      )}

      <nav aria-label="Main navigation" className="p-2.5 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.exact}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`
            }
          >
            <link.icon size={16} className="shrink-0" />
            <span className="truncate">{link.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
