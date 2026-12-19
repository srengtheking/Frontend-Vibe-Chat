import { useState, useEffect, useCallback, useRef } from 'react';
import client from '../api/client';
import useAuthStore from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';
import CommentForm from './CommentForm';
import Avatar from './Avatar';
import { timeAgo } from '../utils/timeAgo';

export default function CommentList({ postId }) {
  const { guest, openUserProfile } = useAuthStore();
  const [rows, set] = useState([]),
    [cursor, next] = useState(null),
    [reply, target] = useState(null),
    [error, fail] = useState(false);
  const pages = useRef(1),
    version = useRef(0);
  const reload = useCallback(async () => {
    const key = ++version.current;
    try {
      let cursor = null,
        items = [];
      for (let i = 0; i < pages.current; i++) {
        const { data } = await client.get('/comments/' + postId, { params: { cursor } });
        items.push(...data.data);
        cursor = data.meta.next_cursor;
        if (!cursor) break;
      }
      if (key === version.current) {
        set(items);
        next(cursor);
        fail(false);
      }
    } catch {
      fail(true);
    }
  }, [postId]);
  useEffect(() => {
    const refresh = (e) => {
      if (e.detail === postId) reload();
    };
    window.addEventListener('thread', refresh);
    Promise.resolve().then(reload);
    return () => window.removeEventListener('thread', refresh);
  }, [postId, reload]);
  function change(id, fn) {
    set((rows) =>
      rows
        .map((c) => ({ ...c, replies: c.replies?.map((r) => (r.id === id ? fn(r) : r)).filter(Boolean) }))
        .map((c) => (c.id === id ? fn(c) : c))
        .filter(Boolean),
    );
  }
  function pending(content, parent) {
    const id = crypto.randomUUID(),
      draft = { id, content, guest, pending: true };
    if (parent) change(parent, (c) => ({ ...c, replies: [...(c.replies || []), draft] }));
    else set((rows) => [draft, ...rows]);
    return () => change(id, () => null);
  }
  async function refresh() {
    target(null);
    reload();
    try {
      usePostStore.getState().syncPost((await client.get('/posts/' + postId)).data.data);
    } catch {
      fail(true);
    }
  }
  async function act(c, kind) {
    const path = '/comments/' + c.id;
    const content = kind === 'edit' ? prompt('Edit comment', c.content) : null;
    if ((kind === 'edit' && !content?.trim()) || (kind === 'delete' && !confirm('Delete comment?'))) return;
    change(c.id, (row) =>
      kind === 'delete'
        ? null
        : kind === 'edit'
          ? { ...row, content }
          : { ...row, liked: !row.liked, likes_count: row.likes_count + (row.liked ? -1 : 1) },
    );
    try {
      await (kind === 'like'
        ? client.post(path + '/like')
        : kind === 'edit'
          ? client.put(path, { content })
          : client.delete(path));
      refresh();
    } catch {
      await reload();
      fail(true);
    }
  }
  function render(c, nested = false) {
    return (
      <div className={nested ? 'ml-6 mt-2' : 'mt-3'} key={c.id}>
        <div className="rounded-2xl bg-[var(--bg-surface-muted)] p-3">
          <button className="flex items-center gap-2 font-bold" onClick={() => openUserProfile(c.guest.id)}>
            <Avatar size="sm" name={c.guest.nickname} avatarUrl={c.guest.avatar_url} />
            {c.guest.nickname}
          </button>
          <p className="break-words whitespace-pre-wrap">{c.content}</p>
        </div>
        {c.pending ? (
          'Sending...'
        ) : (
          <div className="flex flex-wrap gap-3 items-center text-xs font-semibold">
            {timeAgo(c.created_at)}
            <button aria-pressed={c.liked} onClick={() => act(c, 'like')}>
              {c.liked ? 'Unlike' : 'Like'} {c.likes_count}
            </button>
            {!nested && <button onClick={() => target(reply === c.id ? null : c.id)}>Reply</button>}
            {guest.id === c.guest.id && <button onClick={() => act(c, 'edit')}>Edit</button>}
            {(guest.is_admin || guest.id === c.guest.id) && (
              <button onClick={() => act(c, 'delete')}>Delete</button>
            )}
          </div>
        )}
        {c.replies?.map((r) => render(r, true))}
        {reply === c.id && (
          <CommentForm
            postId={postId}
            parentId={c.id}
            placeholder="Write a reply"
            onPending={pending}
            onCommentAdded={refresh}
          />
        )}
      </div>
    );
  }
  return (
    <section className="text-sm">
      <CommentForm postId={postId} onPending={pending} onCommentAdded={refresh} />
      {error && <button onClick={reload}>Update failed. Retry</button>}
      {rows.map((c) => render(c))}
      {cursor && (
        <button
          onClick={() => {
            pages.current++;
            reload();
          }}
        >
          View more comments
        </button>
      )}
    </section>
  );
}
