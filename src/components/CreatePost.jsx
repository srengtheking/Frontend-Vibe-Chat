import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, AlertCircle, Image, X } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';
import Avatar from './Avatar';

const MAX_LENGTH = 1000;
const MAX_FILE_MB = 10;

export default function CreatePost() {
  const { guest } = useAuthStore();
  const { createPost, error } = usePostStore();

  const [content, setContent] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState('');
  const [loading, setLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const fileInputRef = useRef(null);
  const dialog = useRef(null);
  const [anonymous, setAnonymous] = useState(false);
  const textareaRef = useRef(null);

  // Auto-grow the textarea with its content
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [content, isFocused]);

  const toast = (type, title, message) =>
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { type, title, message } }));

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    const file = files[0];
    if (files.length > 4 || (files.length > 1 && files.some((f) => !f.type.startsWith('image/')))) {
      usePostStore.setState({ error: 'Choose up to four photos or one video.' });
      e.target.value = '';
      return;
    }
    if (!file) return;

    if (files.some((f) => f.size > MAX_FILE_MB * 1024 * 1024)) {
      usePostStore.setState({ error: 'File too large. The limit is 10 MB per item.' });
      toast('error', 'File too large', `Please choose a file under ${MAX_FILE_MB}MB.`);
      e.target.value = '';
      return;
    }

    setMediaFile(files);
    usePostStore.setState({ error: null });
    setMediaType(file.type.startsWith('video/') ? 'video' : 'image');

    setMediaPreview(files.map((f) => URL.createObjectURL(f)));
    setIsFocused(true);
  };

  useEffect(() => () => mediaPreview?.forEach((url) => URL.revokeObjectURL(url)), [mediaPreview]);
  const handleRemoveMedia = () => {
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const reset = () => {
    setContent('');
    handleRemoveMedia();
    setIsFocused(false);
    setAnonymous(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if ((!content.trim() && !mediaFile) || loading) return;

    setLoading(true);
    const success = await createPost(content, mediaFile, anonymous);
    setLoading(false);

    if (success) {
      reset();
      dialog.current.close();
    }
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleSubmit(e);
  };

  const canPost = !loading && (content.trim() || mediaFile);
  const expanded = isFocused || content.trim() || mediaFile;
  const remaining = MAX_LENGTH - content.length;
  const nearLimit = remaining <= 100;

  return (
    <div className="surface-card rounded-2xl p-4 sm:p-5">
      <button
        className="flex w-full gap-3 items-center text-[var(--text-secondary)]"
        onClick={() => {
          dialog.current.showModal();
          textareaRef.current.focus();
        }}
      >
        <Avatar name={guest?.nickname} avatarUrl={guest?.avatar_url} />
        What's on your mind?
      </button>
      <dialog aria-label="Create post" ref={dialog} className="w-lg p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <b>Create post</b>
          <button
            className="tool"
            aria-label="Close"
            onClick={() => {
              dialog.current.querySelector('video')?.pause();
              dialog.current.close();
            }}
          >
            <X />
          </button>
        </div>
        <label className="flex gap-2 items-center min-h-10">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          Post anonymously
        </label>
        <form onSubmit={handleSubmit}>
          <div className="flex gap-3 items-start">
            <Avatar name={guest?.nickname} avatarUrl={guest?.avatar_url} size="md" />

            <div className="flex-1 min-w-0">
              <label htmlFor="create-post-input" className="sr-only">
                Write a post
              </label>
              <textarea
                id="create-post-input"
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onKeyDown={handleKeyDown}
                placeholder={mediaFile ? 'Add a description (optional)' : 'Write a post'}
                rows={expanded ? 3 : 1}
                maxLength={MAX_LENGTH}
                className="w-full bg-transparent border-0 resize-none focus:outline-none text-base leading-relaxed py-2 text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />

              {mediaPreview && (
                <div className="relative mt-2 rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] max-w-md">
                  {mediaType === 'video' ? (
                    <video
                      src={mediaPreview[0]}
                      controls
                      className="w-full max-h-72 object-contain bg-black"
                    />
                  ) : (
                    mediaPreview.map((url) => (
                      <img
                        key={url}
                        src={url}
                        alt="Upload preview"
                        className="w-full max-h-72 object-cover"
                      />
                    ))
                  )}
                  <button
                    type="button"
                    onClick={handleRemoveMedia}
                    aria-label="Remove attachment"
                    className="absolute top-2 right-2 w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*,video/*"
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />

          <AnimatePresence>
            {error && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 text-[var(--error)] text-sm mt-3 px-1"
              >
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action bar is always visible so the way to post is obvious */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach image or video"
              title="Attach image or video"
              className="w-10 h-10 flex items-center justify-center rounded-xl text-[var(--accent-text)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <Image size={20} aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1 sm:gap-3">
              {expanded && (
                <span
                  className={`text-xs tabular-nums ${nearLimit ? 'text-[var(--warning)] font-semibold' : 'text-[var(--text-muted)]'}`}
                  aria-live="polite"
                >
                  {remaining}
                </span>
              )}
              {(content.trim() || mediaFile) && (
                <button
                  type="button"
                  onClick={reset}
                  className="min-h-10 px-3 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button type="submit" disabled={!canPost} className="btn-primary min-h-10 px-5">
                <Send size={14} aria-hidden="true" />
                {loading ? 'Posting' : 'Post'}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </div>
  );
}
