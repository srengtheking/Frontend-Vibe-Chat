import { NavLink } from 'react-router-dom';
import { Home, Flame, MessageSquare, User, Shield } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';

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

      <nav aria-label="Main navigation" className="p-2.5 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.exact}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 min-h-11 rounded-xl text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`
            }
          >
            <link.icon size={18} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{link.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
