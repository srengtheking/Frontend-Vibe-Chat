import { Avatar as MuiAvatar, Badge } from '@mui/material';
import { getInitials, parseAvatarColor } from '../utils/avatarColors';
const sizes = { xs: 24, sm: 32, md: 40, lg: 56, xl: 80 };
export default function Avatar({ name, avatarUrl, color, size = 'md', status, sx }) {
  const n = sizes[size] || 40;
  const image = avatarUrl && !avatarUrl.startsWith('solid:') && !avatarUrl.includes('dicebear.com');
  const fill = color || parseAvatarColor(avatarUrl, name);
  const face = (
    <MuiAvatar
      variant="circular"
      alt={name || 'User'}
      src={image ? avatarUrl : undefined}
      sx={{
        width: n,
        height: n,
        fontSize: Math.max(11, n * 0.35),
        fontWeight: 700,
        bgcolor: fill,
        color: (t) => t.palette.getContrastText(fill),
        ...sx,
      }}
    >
      {getInitials(name)}
    </MuiAvatar>
  );
  return status ? (
    <Badge
      variant="dot"
      color={status === 'online' ? 'success' : 'default'}
      aria-label={status}
      overlap="circular"
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      sx={{
        '& .MuiBadge-badge': {
          border: 2,
          borderColor: 'background.paper',
          width: 12,
          height: 12,
          bgcolor: status === 'online' ? 'success.main' : 'text.secondary',
        },
      }}
    >
      {face}
    </Badge>
  ) : (
    face
  );
}
