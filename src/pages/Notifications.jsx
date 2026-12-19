import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import inbox from '../store/inbox';
import Avatar from '../components/Avatar';
import { timeAgo } from '../utils/timeAgo';
export default function Notifications({ compact = false, close }) {
  const { read, load, items, cursor, error, busy } = inbox();
  const end = useRef();
  useEffect(() => {
    if (!cursor || compact || busy || error) return;
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) load(true);
    });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [cursor, compact, busy, error, load]);
  return (
    <section className="surface-card p-4 rounded-2xl space-y-2">
      <div className="flex flex-wrap justify-between items-center">
        <h1 className="text-lg font-bold">Notifications</h1>
        <button className="text-sm text-[var(--accent-text)]" onClick={() => read()}>
          Mark all as read
        </button>
      </div>
      {error ? (
        <button onClick={() => load()}>Could not load updates. Retry</button>
      ) : (
        !items.length && !busy && <p>No notifications yet</p>
      )}
      {items.slice(0, compact ? 6 : items.length).map((n) => (
        <Link
          key={n.id}
          to={n.data.url}
          onClick={() => {
            if (!n.read_at) read(n.id);
            close?.();
          }}
          className="flex gap-3 items-center p-2 rounded-xl hover:bg-[var(--bg-hover)]"
        >
          <Avatar name={n.data.name} avatarUrl={n.data.avatar} size="sm" />
          <span className="flex-1 text-sm">
            {n.data.body}
            <small className="block text-[var(--text-secondary)]">{timeAgo(n.created_at)}</small>
          </span>
          {!n.read_at && (
            <span aria-label="Unread" className="size-3 rounded-full bg-indigo-600 dark:bg-indigo-400" />
          )}
        </Link>
      ))}
      {busy && <p>Loading...</p>}
      {compact ? (
        <Link className="tool" onClick={close} to="/notifications">
          See all
        </Link>
      ) : (
        <div ref={end} />
      )}
    </section>
  );
}
