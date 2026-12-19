import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import usePostStore from '../store/usePostStore';
import Avatar from './Avatar';

export default function Rail() {
  const { trendingPosts, fetchTrending, online = [] } = usePostStore();
  useEffect(() => {
    fetchTrending();
  }, [fetchTrending]);
  return (
    <aside className="hidden min-[1200px]:block sticky top-24 space-y-4 min-w-0">
      <section className="surface-card rounded-2xl p-4">
        <Link className="font-bold" to="/trending">
          Trending
        </Link>
        {trendingPosts.map((p, i) => (
          <Link key={p.id} className="flex items-center gap-3 py-3 text-sm" to={'/posts/' + p.id}>
            <strong className="text-[var(--accent-text)]">0{i + 1}</strong>
            <span className="line-clamp-2 break-words min-w-0">{p.content || 'Media post'}</span>
          </Link>
        ))}
      </section>
      <section className="surface-card rounded-2xl p-4 space-y-3 max-h-[40vh] overflow-auto">
        <h2 className="font-bold">Who's online</h2>
        {!online.length && <p className="text-sm text-[var(--text-secondary)]">No one is online yet</p>}
        {online.map((u) => (
          <div key={u.id} className="flex gap-2 items-center">
            <Avatar size="sm" name={u.nickname} avatarUrl={u.avatar_url} />
            {u.nickname}
            <span className="ml-auto size-3 rounded-full bg-green-700 dark:bg-green-400" />
          </div>
        ))}
      </section>
    </aside>
  );
}
