import { useState, useRef } from 'react';
import { ThumbsUp, Heart, HandHeart, Laugh, Frown, Angry, CircleAlert } from 'lucide-react';
import client from '../api/client';
import usePostStore from '../store/usePostStore';
const choices = {
  Like: [ThumbsUp, '#1d4ed8'],
  Love: [Heart, '#be123c'],
  Care: [HandHeart, '#9a3412'],
  Haha: [Laugh, '#854d0e'],
  Wow: [CircleAlert, '#6b21a8'],
  Sad: [Frown, '#0369a1'],
  Angry: [Angry, '#b91c1c'],
};
function Badge({ name }) {
  const [Icon, color] = choices[name];
  return (
    <span title={name} className="rounded-full text-white p-1.5" style={{ background: color }}>
      <Icon size={16} />
    </span>
  );
}
export default function Reactions({ post }) {
  const [open, set] = useState(false),
    timer = useRef(),
    held = useRef(false);
  const [busy, lock] = useState(false);
  async function choose(name) {
    if (busy) return;
    lock(true);
    set(false);
    try {
      const res = await client.post('/posts/' + post.id + '/like', {
        reaction: name === post.reaction ? null : name,
      });
      usePostStore.getState().syncPost(res.data.data);
    } catch {
      window.dispatchEvent(
        new CustomEvent('app-toast', { detail: { type: 'error', message: 'Could not update reaction' } }),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <div
      className="relative"
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') set(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false);
      }}
    >
      <button
        className="tool text-sm font-semibold"
        disabled={busy}
        aria-expanded={open}
        onContextMenu={(e) => {
          e.preventDefault();
          set(true);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') set(true);
        }}
        onPointerDown={() => {
          held.current = false;
          timer.current = setTimeout(() => {
            held.current = true;
            set(true);
          }, 420);
        }}
        onPointerCancel={() => clearTimeout(timer.current)}
        onTouchEnd={() => clearTimeout(timer.current)}
        onPointerUp={() => clearTimeout(timer.current)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            set(true);
          }
        }}
        onClick={() => {
          if (!held.current) choose(post.reaction || 'Like');
        }}
      >
        {post.reaction ? <Badge name={post.reaction} /> : <ThumbsUp size={18} />}
        {post.reaction || 'Like'}
      </button>
      {open && (
        <div className="absolute bottom-full -left-4 flex surface-card rounded-full shadow-lg z-20">
          {Object.keys(choices).map((name) => (
            <button className="tool" key={name} aria-label={name} title={name} onClick={() => choose(name)}>
              <Badge name={name} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Summary({ post }) {
  return (
    post.likes_count > 0 && (
      <div className="flex items-center gap-1 mt-3 text-sm">
        {Object.entries(post.reactions || {})
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([name]) => (
            <Badge key={name} name={name} />
          ))}{' '}
        {post.likes_count}
      </div>
    )
  );
}
