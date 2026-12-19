import Reactions, { Summary } from './Reactions';
import client from '../api/client';
import { Link } from 'react-router-dom';
import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Edit3, Trash2, Shield, MoreHorizontal, Check, X, Share2 } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';
import CommentList from './CommentList';
import Avatar from './Avatar';
import { timeAgo, fullDate } from '../utils/timeAgo';

export default function PostCard({ post, defaultShowComments = false }) {
  const { guest, openUserProfile } = useAuthStore();
  const { deletePost, updatePost } = usePostStore();
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [loading, setLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const isOwner = post.mine || guest?.id === post.guest?.id;
  const isAdmin = guest?.is_admin;
  const canModify = isOwner || isAdmin;

  const light = useRef(null);
  const url = location.origin + '/posts/' + post.id;
  const gallery = [post.media_url, ...(post.gallery || [])];
  const [slide, move] = useState(0);
  async function report() {
    setShowMenu(false);
    try {
      await client.post('/posts/' + post.id + '/report');
      window.alert('Report received');
    } catch {
      window.alert('Could not report post');
    }
  }
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editContent.trim() || loading) return;

    setLoading(true);
    const success = await updatePost(post.id, editContent);
    setLoading(false);

    if (success) {
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this post?')) {
      await deletePost(post.id);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/posts/${post.id}`;
    const shareTitle = `Post by ${post.guest?.nickname || 'Anonymous'} | VibeChat`;
    const shareText = post.content ? post.content.substring(0, 100) : 'Check out this post on VibeChat!';

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          copyToClipboard(shareUrl);
        }
      }
    } else {
      copyToClipboard(shareUrl);
    }
  };

  const copyToClipboard = (url) => {
    navigator.clipboard.writeText(url).then(
      () => {
        window.dispatchEvent(
          new CustomEvent('app-toast', {
            detail: {
              type: 'success',
              message: 'Link copied to clipboard!',
              title: 'Shared!',
            },
          }),
        );
      },
      () => {
        window.dispatchEvent(
          new CustomEvent('app-toast', {
            detail: {
              type: 'error',
              message: 'Failed to copy link.',
              title: 'Error',
            },
          }),
        );
      },
    );
  };

  return (
    <motion.div layout className="surface-card rounded-2xl p-5 relative">
      {/* Card Header */}
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => post.guest?.id && openUserProfile(post.guest.id)}
            aria-label={`View ${post.guest?.nickname || 'guest'} profile`}
            className="rounded-xl cursor-pointer hover:opacity-80 transition-opacity"
          >
            <Avatar name={post.guest?.nickname} avatarUrl={post.guest?.avatar_url} size="md" />
          </button>
          <div>
            <h4
              onClick={() => post.guest?.id && openUserProfile(post.guest.id)}
              className="font-bold text-[var(--text-primary)] text-sm flex items-center gap-1.5 cursor-pointer hover:text-[var(--accent-text)] transition-colors"
            >
              {post.guest?.nickname || 'Anonymous Guest'}
              {post.guest?.is_admin && (
                <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-text)]">
                  <Shield size={10} /> Staff
                </span>
              )}
            </h4>
            <time
              dateTime={post.created_at}
              title={fullDate(post.created_at)}
              className="text-xs text-[var(--text-muted)]"
            >
              {timeAgo(post.created_at)}
            </time>
          </div>
        </div>

        {/* Options Menu */}
        {!isEditing && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              aria-label="Post options"
              aria-expanded={showMenu}
              className="w-10 h-10 flex items-center justify-center hover:bg-[var(--bg-hover)] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <MoreHorizontal size={16} />
            </button>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 mt-1 w-40 surface-elevated rounded-xl overflow-hidden z-20 py-1">
                  <button
                    className="tool w-full"
                    onClick={() => {
                      copyToClipboard(url);
                      setShowMenu(false);
                    }}
                  >
                    Copy link
                  </button>
                  <button className="tool w-full" onClick={report}>
                    Report
                  </button>
                  {isOwner && (
                    <button
                      onClick={() => {
                        setEditContent(post.content || '');
                        setIsEditing(true);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Edit3 size={14} /> Edit Status
                    </button>
                  )}
                  {canModify && (
                    <button
                      onClick={() => {
                        handleDelete();
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2.5 text-sm font-semibold text-[var(--error)] hover:bg-[var(--error-subtle)] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="mt-4">
        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="space-y-3">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              maxLength={1000}
              required
              className="w-full px-4 py-3 rounded-2xl input-base resize-none rounded-2xl"
              rows={3}
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                aria-label="Cancel edit"
                className="w-10 h-10 rounded-xl border border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
              <button
                type="submit"
                disabled={loading || !editContent.trim()}
                aria-label="Save edit"
                className="w-10 h-10 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                <Check size={14} />
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            {post.content && (
              <p className="text-[var(--text-primary)] text-base break-words leading-relaxed whitespace-pre-wrap">
                {post.content}
              </p>
            )}
            {post.media_url && (
              <div className="-mx-5">
                <button
                  className="block w-full"
                  onClick={() => light.current.showModal()}
                  aria-label="Open media"
                >
                  {post.media_type === 'video' ? (
                    <video className="w-full" src={post.media_url} />
                  ) : (
                    <img className="w-full" loading="lazy" alt="Post attachment" src={post.media_url} />
                  )}{' '}
                  {gallery.length > 1 && <span className="block p-2">{gallery.length} photos</span>}
                </button>
                <dialog
                  aria-label="Post media"
                  ref={light}
                  onClose={() => light.current.querySelector('video')?.pause()}
                  onKeyDown={(e) => {
                    if (['ArrowLeft', 'ArrowRight'].includes(e.key))
                      move((slide + gallery.length + (e.key === 'ArrowLeft' ? -1 : 1)) % gallery.length);
                  }}
                >
                  <button className="tool ml-auto" aria-label="Close" onClick={() => light.current.close()}>
                    <X />
                  </button>
                  {post.media_type === 'video' ? (
                    <video controls src={post.media_url} />
                  ) : (
                    <img className="max-h-[80dvh]" alt="Post attachment" src={gallery[slide]} />
                  )}
                  {gallery.length > 1 && (
                    <div className="flex justify-around items-center">
                      <button onClick={() => move((slide + gallery.length - 1) % gallery.length)}>
                        Previous
                      </button>
                      {slide + 1} / {gallery.length}
                      <button onClick={() => move((slide + 1) % gallery.length)}>Next</button>
                    </div>
                  )}
                </dialog>
              </div>
            )}
          </div>
        )}
      </div>
      <Summary post={post} />
      <div className="flex items-center justify-between mt-3 border-t border-[var(--border-subtle)]">
        <Reactions post={post} />
        {/* Comment toggle button */}
        <button
          onClick={() => setShowComments(!showComments)}
          aria-label="Toggle comments"
          aria-expanded={showComments}
          className={`flex items-center gap-2 min-h-10 px-3 -ml-1 rounded-xl hover:bg-[var(--bg-hover)] text-sm font-semibold transition-colors cursor-pointer ${
            showComments
              ? 'text-[var(--accent-text)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--accent-text)]'
          }`}
        >
          <MessageSquare size={18} aria-hidden="true" />
          <span>{post.comments_count}</span>
        </button>

        <details className="relative">
          <summary className="tool text-sm">
            <Share2 size={18} />
            Share
          </summary>
          <div className="popup">
            <button onClick={() => copyToClipboard(url)}>Copy link</button>
            {navigator.share && <button onClick={handleShare}>Share via device</button>}
            <Link to={'/chat?share=' + encodeURIComponent(url)}>Share to chat</Link>
          </div>
        </details>
      </div>
      {/* Comments Panel */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-5 pt-5 border-t border-[var(--border-subtle)]">
              <CommentList postId={post.id} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
