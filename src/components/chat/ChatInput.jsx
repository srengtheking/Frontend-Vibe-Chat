import { useEffect, useRef } from 'react';
import { Paperclip, Mic, Send, X, Reply, Pencil, FileText } from 'lucide-react';

const formatDuration = (secs) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export default function ChatInput({
  text,
  onTextChange,
  onSubmit,
  selectedFile,
  filePreview,
  fileType,
  onFileSelect,
  onClearFile,
  uploadProgress,
  isRecording,
  recordingSeconds,
  onStartRecording,
  onCancelRecording,
  onStopRecording,
  replyingTo,
  onCancelReply,
  editingMessage,
  onCancelEdit,
  disabled,
}) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  // Focus input when replying or editing
  useEffect(() => {
    if (replyingTo || editingMessage) {
      textareaRef.current?.focus();
    }
  }, [replyingTo, editingMessage]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit(e);
    }
  };

  return (
    <div className="px-3 sm:px-4 pt-2.5 pb-safe border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 space-y-2">
      {/* Reply or Edit Context Banner */}
      {replyingTo && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-l-2 border-indigo-600 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Reply size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                Replying to {(replyingTo.sender || replyingTo.guest)?.nickname || 'Message'}
              </p>
              <p className="text-slate-600 dark:text-slate-400 truncate">
                {replyingTo.content || 'Attachment'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {editingMessage && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border-l-2 border-indigo-600 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Pencil size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 dark:text-slate-100">Editing message</p>
              <p className="text-slate-600 dark:text-slate-400 truncate">{editingMessage.content}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            aria-label="Cancel edit"
            className="p-1 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900 text-slate-500 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Selected File Preview + Upload Progress */}
      {selectedFile && (
        <div className="p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 max-w-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {fileType === 'video' && filePreview ? (
                <video src={filePreview} className="w-11 h-11 object-cover rounded-lg bg-black shrink-0" />
              ) : fileType === 'image' && filePreview ? (
                <img src={filePreview} alt="Upload preview" className="w-11 h-11 object-cover rounded-lg bg-slate-200 shrink-0" />
              ) : (
                <div className="w-11 h-11 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <FileText size={20} />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {selectedFile.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {(selectedFile.size / 1024).toFixed(0)} KB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearFile}
              aria-label="Remove attachment"
              className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {typeof uploadProgress === 'number' && (
            <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Recording Bar or Standard Input */}
      {isRecording ? (
        <div className="flex items-center justify-between bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl py-2.5 px-3.5 text-red-700 dark:text-red-300">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse shrink-0" />
            <span className="text-xs font-semibold truncate">Recording voice note</span>
            <span className="text-sm font-mono font-semibold pl-1 shrink-0">
              {formatDuration(recordingSeconds)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancelRecording}
              className="px-3 py-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onStopRecording}
              className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs cursor-pointer"
            >
              Send
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex items-end gap-2">
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*,video/*,.pdf,.txt,.zip,.doc,.docx"
            onChange={onFileSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || Boolean(editingMessage)}
            aria-label="Attach file"
            title="Attach image, video, or file"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Paperclip size={18} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={onTextChange}
            onKeyDown={handleKeyDown}
            placeholder={
              editingMessage
                ? 'Edit your message...'
                : selectedFile
                ? 'Add a caption...'
                : 'Message... (Enter to send, Shift+Enter for new line)'
            }
            aria-label="Message input"
            maxLength={1000}
            disabled={disabled}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 text-sm resize-none leading-snug min-w-0 focus:outline-none focus:border-indigo-600"
          />

          {!text.trim() && !selectedFile && !editingMessage ? (
            <button
              type="button"
              onClick={onStartRecording}
              disabled={disabled}
              aria-label="Record voice message"
              title="Record voice message"
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Mic size={18} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={disabled || (!text.trim() && !selectedFile)}
              aria-label={editingMessage ? 'Save edit' : 'Send message'}
              className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          )}
        </form>
      )}
    </div>
  );
}
