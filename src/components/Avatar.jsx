import { useState } from 'react';
import { getInitials, parseAvatarColor } from '../utils/avatarColors';

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[10px] rounded-md',
  sm: 'w-8 h-8 text-xs rounded-lg',
  md: 'w-10 h-10 text-sm rounded-xl',
  lg: 'w-14 h-14 text-base rounded-2xl',
  xl: 'w-20 h-20 text-2xl rounded-2xl',
};

const DOT_CLASSES = {
  xs: 'w-2 h-2 -bottom-0.5 -right-0.5',
  sm: 'w-2.5 h-2.5 -bottom-0.5 -right-0.5',
  md: 'w-3 h-3 -bottom-0.5 -right-0.5',
  lg: 'w-3.5 h-3.5 bottom-0 right-0',
  xl: 'w-4 h-4 bottom-0.5 right-0.5',
};

export default function Avatar({
  name,
  avatarUrl,
  color,
  size = 'md',
  status,
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const isSolidToken = typeof avatarUrl === 'string' && avatarUrl.startsWith('solid:');
  const isImageUrl = Boolean(avatarUrl) && !isSolidToken && !imgFailed && !avatarUrl.includes('dicebear.com');
  const bgColor = color || parseAvatarColor(avatarUrl, name);
  const initials = getInitials(name);

  return (
    <div className={`relative inline-flex shrink-0 select-none ${className}`}>
      <div
        className={`${SIZE_CLASSES[size] || SIZE_CLASSES.md} overflow-hidden flex items-center justify-center font-bold text-white tracking-tight`}
        style={isImageUrl ? undefined : { backgroundColor: bgColor }}
        aria-label={name ? `${name} avatar` : 'User avatar'}
      >
        {isImageUrl ? (
          <img
            src={avatarUrl}
            alt={name || 'Avatar'}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>

      {status && (
        <span
          aria-label={status === 'online' ? 'Online' : 'Offline'}
          className={`absolute ${DOT_CLASSES[size] || DOT_CLASSES.md} rounded-full border-2 border-white dark:border-slate-900 ${
            status === 'online' ? 'bg-emerald-600' : 'bg-slate-400'
          }`}
        />
      )}
    </div>
  );
}
