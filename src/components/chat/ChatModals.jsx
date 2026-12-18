import { useState } from 'react';
import { X, Lock, EyeOff, Globe, AlertCircle, UserPlus, Copy, Check, Search, Pin, Link2 } from 'lucide-react';

export function CreateRoomModal({
  open,
  onClose,
  name,
  setName,
  visibility,
  setVisibility,
  passcode,
  setPasscode,
  onSubmit,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60" role="dialog" aria-modal="true" aria-labelledby="create-room-title">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-md">
        <div className="flex items-center justify-between mb-4">
          <h2 id="create-room-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
            Create Chat Room
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="room-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Room Name
            </label>
            <input
              id="room-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. design-critique"
              maxLength={40}
              required
              autoFocus
              className="input-base"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">Visibility</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'public', label: 'Public', icon: Globe },
                { id: 'passcode', label: 'Passcode', icon: Lock },
                { id: 'private', label: 'Private', icon: EyeOff },
              ].map((opt) => {
                const active = visibility === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVisibility(opt.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <opt.icon size={14} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {visibility === 'passcode' && (
            <div className="space-y-1.5">
              <label htmlFor="room-passcode" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Room Passcode
              </label>
              <input
                id="room-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter a passcode"
                required
                className="input-base"
              />
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={!name.trim()} className="flex-1 btn-primary">
              Create Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InviteModal({ open, onClose, roomName, roomId }) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const inviteUrl = roomId
    ? `${window.location.origin}/chat?room=${roomId}`
    : `${window.location.origin}/chat`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60" role="dialog" aria-modal="true" aria-labelledby="invite-title">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="invite-title" className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Link2 size={18} className="text-indigo-600 dark:text-indigo-400" />
            Invite to {roomName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite modal"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          Share this link with teammates or friends so they can jump straight into this room.
        </p>

        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={inviteUrl}
            aria-label="Invite URL"
            className="input-base font-mono text-xs"
          />
          <button type="button" onClick={handleCopy} className="btn-primary shrink-0">
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function PasscodeModal({ open, onClose, value, setValue, error, onSubmit }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60" role="dialog" aria-modal="true" aria-labelledby="passcode-title">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-md">
        <div className="flex justify-between items-center mb-4">
          <h2 id="passcode-title" className="font-bold text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
            <Lock size={16} className="text-indigo-600 dark:text-indigo-400" />
            Enter Passcode
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close passcode modal"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="join-passcode" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Room Passcode
            </label>
            <input
              id="join-passcode"
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Enter passcode"
              required
              autoFocus
              className="input-base"
            />
            {error && (
              <p className="text-red-700 dark:text-red-400 text-xs font-medium flex items-center gap-1 pt-1">
                <AlertCircle size={13} /> {error}
              </p>
            )}
          </div>
          <button type="submit" disabled={!value.trim()} className="w-full btn-primary">
            Join Room
          </button>
        </form>
      </div>
    </div>
  );
}

export function RequestAccessModal({ open, onClose, onConfirm }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60" role="dialog" aria-modal="true" aria-labelledby="request-title">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-md text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
          <UserPlus size={22} />
        </div>
        <div className="space-y-1">
          <h2 id="request-title" className="font-bold text-slate-900 dark:text-slate-100 text-base">
            Request Room Access
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            This room is private. Send a request and the room creator can approve your access.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 btn-ghost">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="flex-1 btn-primary">
            Send Request
          </button>
        </div>
      </div>
    </div>
  );
}

export function SearchAndPinnedModal({
  open,
  onClose,
  mode, // 'search' | 'pinned'
  messages,
  pinnedIds,
  onJumpToMessage,
  onUnpin,
}) {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const filtered =
    mode === 'pinned'
      ? messages.filter((m) => pinnedIds.includes(m.id))
      : query.trim()
      ? messages.filter((m) =>
          (m.content || '').toLowerCase().includes(query.trim().toLowerCase()) ||
          ((m.sender || m.guest)?.nickname || '').toLowerCase().includes(query.trim().toLowerCase())
        )
      : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-md flex flex-col max-h-[80dvh]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            {mode === 'pinned' ? <Pin size={16} className="text-indigo-600" /> : <Search size={16} className="text-indigo-600" />}
            <span>{mode === 'pinned' ? `Pinned Messages (${filtered.length})` : 'Search Messages'}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {mode === 'search' && (
          <div className="mb-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by keyword or sender..."
              autoFocus
              className="input-base"
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2 min-h-[120px]">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
              {mode === 'pinned'
                ? 'No pinned messages in this conversation.'
                : query.trim()
                ? 'No matching messages found.'
                : 'Type to search messages in this conversation.'}
            </p>
          ) : (
            filtered.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    onJumpToMessage(m.id);
                    onClose();
                  }}
                  className="text-left flex-1 min-w-0 cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {(m.sender || m.guest)?.nickname || 'User'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                    {m.content || 'Attachment'}
                  </p>
                </button>
                {mode === 'pinned' && (
                  <button
                    type="button"
                    onClick={() => onUnpin(m.id)}
                    className="text-xs text-slate-500 hover:text-red-600 px-2 py-1 rounded cursor-pointer"
                  >
                    Unpin
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
