import {
  Shield,
  Volume2,
  Clock,
  Check,
  CheckCheck,
  AlertCircle,
  RotateCcw,
  Reply,
  Pin,
  Pencil,
  Trash2,
  FileText,
  X,
  CloudOff,
} from 'lucide-react';
import Avatar from '../Avatar';
import MessageContent from './MessageContent';

const formatMsgTime = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

function StatusIcon({ status, isOwn }) {
  if (!isOwn) return null;
  if (status === 'queued') {
    return (
      <span className="inline-flex items-center gap-0.5 text-amber-200" title="Queued offline">
        <CloudOff size={12} aria-label="Queued offline" className="shrink-0" />
        <span>Queued</span>
      </span>
    );
  }
  if (status === 'sending') {
    return <Clock size={12} aria-label="Sending" className="text-indigo-200 shrink-0" />;
  }
  if (status === 'sent') {
    return <Check size={12} aria-label="Sent" className="text-indigo-200 shrink-0" />;
  }
  if (status === 'delivered') {
    return <CheckCheck size={12} aria-label="Delivered" className="text-indigo-200 shrink-0" />;
  }
  if (status === 'read') {
    return <CheckCheck size={12} aria-label="Read" className="text-emerald-300 shrink-0" />;
  }
  if (status === 'failed') {
    return <AlertCircle size={12} aria-label="Failed to send" className="text-red-300 shrink-0" />;
  }
  return null;
}

export default function MessageBubble({
  msg,
  isOwn,
  isFirstInGroup,
  isLastInGroup,
  isPinned,
  highlight,
  onReply,
  onPin,
  onEdit,
  onDelete,
  onRetry,
  onDismissFailed,
  onAuthorClick,
}) {
  const author = msg.sender || msg.guest;
  const authorName = author?.nickname || 'Unknown';
  const isFailed = msg.status === 'failed';

  return (
    <div
      id={`msg-${msg.id}`}
      className={`group flex items-end gap-2 msg-enter ${
        isOwn ? 'justify-end' : 'justify-start'
      } ${isFirstInGroup ? 'mt-3' : 'mt-1'} ${
        highlight ? 'bg-indigo-50 dark:bg-indigo-950/40 -mx-2 px-2 py-1 rounded-xl' : ''
      }`}
    >
      {/* Left Avatar spacer for alignment when grouped */}
      {!isOwn && (
        <div className="w-8 shrink-0">
          {isFirstInGroup ? (
            <button
              type="button"
              onClick={() => author?.id && onAuthorClick?.(author.id)}
              aria-label={`View ${authorName} profile`}
              className="cursor-pointer rounded-lg block"
            >
              <Avatar name={authorName} avatarUrl={author?.avatar_url} size="sm" />
            </button>
          ) : null}
        </div>
      )}

      <div className={`max-w-[82%] sm:max-w-[70%] flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
        {/* Author Name */}
        {!isOwn && isFirstInGroup && (
          <div className="flex items-center gap-1.5 ml-1 mb-1">
            <button
              type="button"
              onClick={() => author?.id && onAuthorClick?.(author.id)}
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
            >
              {authorName}
            </button>
            {author?.is_admin && (
              <Shield size={12} className="text-indigo-600 dark:text-indigo-400" aria-label="Admin" />
            )}
          </div>
        )}

        <div className={`flex items-center gap-1.5 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
          {/* Message Bubble */}
          <div
            className={`rounded-2xl relative overflow-hidden ${
              isOwn
                ? isFailed
                  ? 'bg-red-700 text-white'
                  : 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
            } ${
              isOwn
                ? isLastInGroup
                  ? 'rounded-br-sm'
                  : ''
                : isLastInGroup
                ? 'rounded-bl-sm'
                : ''
            } ${msg.media_type === 'image' ? 'p-1.5' : 'px-3.5 py-2'}`}
          >
            {/* Pinned badge */}
            {isPinned && (
              <div
                className={`flex items-center gap-1 text-[10px] font-semibold mb-1 ${
                  isOwn ? 'text-indigo-100' : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                <Pin size={10} />
                <span>Pinned</span>
              </div>
            )}

            {/* Reply / Quote preview */}
            {msg.reply_to && (
              <div
                className={`mb-1.5 px-2.5 py-1.5 rounded-lg border-l-2 text-xs ${
                  isOwn
                    ? 'bg-indigo-700 border-indigo-200 text-indigo-100'
                    : 'bg-slate-100 dark:bg-slate-900 border-indigo-600 text-slate-600 dark:text-slate-300'
                }`}
              >
                {msg.reply_to.deleted ? (
                  <p className="italic opacity-80">Message deleted</p>
                ) : (
                  <>
                    <p className="font-semibold truncate">
                      {msg.reply_to.author || msg.reply_to.nickname || 'Message'}
                    </p>
                    <p className="truncate opacity-85">
                      {msg.reply_to.preview ?? msg.reply_to.content ?? 'Attachment'}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Media: Image */}
            {msg.media_type === 'image' && msg.media_url && (
              <div className="overflow-hidden rounded-xl max-w-full sm:max-w-sm">
                <img
                  src={msg.media_url}
                  alt="Shared image"
                  loading="lazy"
                  className="w-full max-h-64 object-cover rounded-xl bg-slate-200 dark:bg-slate-700"
                />
              </div>
            )}

            {/* Media: Video */}
            {msg.media_type === 'video' && msg.media_url && (
              <video
                src={msg.media_url}
                controls
                preload="metadata"
                className="max-w-full sm:max-w-xs max-h-60 rounded-xl bg-black mb-1"
              />
            )}

            {/* Media: Voice */}
            {msg.media_type === 'voice' && msg.media_url && (
              <div className="flex items-center gap-2 py-1 min-w-[180px] sm:min-w-[220px] max-w-full">
                <Volume2 size={16} className={isOwn ? 'text-indigo-100 shrink-0' : 'text-slate-500 shrink-0'} />
                <audio src={msg.media_url} controls className="w-full h-8" />
              </div>
            )}

            {/* Media: Generic File */}
            {msg.media_type === 'file' && msg.media_url && (
              <a
                href={msg.media_url}
                download={msg.media_name || 'attachment'}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-2.5 p-2 rounded-xl border mb-1 ${
                  isOwn
                    ? 'bg-indigo-700 border-indigo-500 text-white hover:bg-indigo-800'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                <FileText size={18} className="shrink-0" />
                <span className="text-xs font-medium truncate max-w-[180px]">
                  {msg.media_name || 'Download attachment'}
                </span>
              </a>
            )}

            {/* Text Content (Markdown + Code Copy + Link Preview) */}
            {msg.content && (
              <div className={msg.media_type === 'image' ? 'px-2 pt-1.5 pb-1' : ''}>
                <MessageContent content={msg.content} isOwn={isOwn} />
              </div>
            )}

            {/* Timestamp + Edited + Status */}
            <div
              className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                isOwn ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {(msg.edited || msg.edited_at) && <span>(edited)</span>}
              <span>{formatMsgTime(msg.created_at)}</span>
              <StatusIcon status={msg.status} isOwn={isOwn} />
            </div>
          </div>

          {/* Hover / Focus Action Toolbar */}
          {!isFailed && msg.status !== 'sending' && msg.status !== 'queued' && (
            <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 shadow-xs shrink-0">
              <button
                type="button"
                onClick={() => onReply?.(msg)}
                aria-label="Reply to message"
                title="Reply"
                className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Reply size={13} />
              </button>
              <button
                type="button"
                onClick={() => onPin?.(msg.id)}
                aria-label={isPinned ? 'Unpin message' : 'Pin message'}
                title={isPinned ? 'Unpin' : 'Pin'}
                className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer ${
                  isPinned ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Pin size={13} />
              </button>
              {isOwn && msg.content && (
                <button
                  type="button"
                  onClick={() => onEdit?.(msg)}
                  aria-label="Edit message"
                  title="Edit"
                  className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Pencil size={13} />
                </button>
              )}
              {isOwn && (
                <button
                  type="button"
                  onClick={() => onDelete?.(msg.id)}
                  aria-label="Delete message"
                  title="Delete"
                  className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Failed Send Retry Bar */}
        {isFailed && (
          <div className="flex items-center gap-2 mt-1 text-xs text-red-700 dark:text-red-400">
            <span>{msg._error || 'Failed to send'}</span>
            <button
              type="button"
              onClick={() => onRetry?.(msg.id)}
              className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
            >
              <RotateCcw size={12} />
              Retry
            </button>
            <button
              type="button"
              onClick={() => onDismissFailed?.(msg.id)}
              aria-label="Dismiss failed message"
              className="p-0.5 hover:text-red-900 dark:hover:text-red-200 cursor-pointer"
            >
              <X size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
