export const AVATAR_COLORS = [
  { id: 'indigo', hex: '#4F46E5', label: 'Indigo' },
  { id: 'teal', hex: '#0F766E', label: 'Teal' },
  { id: 'blue', hex: '#1D4ED8', label: 'Blue' },
  { id: 'emerald', hex: '#047857', label: 'Emerald' },
  { id: 'amber', hex: '#B45309', label: 'Amber' },
  { id: 'rose', hex: '#BE123C', label: 'Rose' },
  { id: 'slate', hex: '#334155', label: 'Slate' },
  { id: 'violet', hex: '#6D28D9', label: 'Violet' },
];

export function getInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

export function getDeterministicColor(seed) {
  const str = String(seed || 'VibeChat');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index].hex;
}

export function parseAvatarColor(avatarUrl, fallbackSeed) {
  if (typeof avatarUrl === 'string' && avatarUrl.startsWith('solid:')) {
    const hex = avatarUrl.slice(6);
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) return hex;
  }
  return getDeterministicColor(fallbackSeed);
}
