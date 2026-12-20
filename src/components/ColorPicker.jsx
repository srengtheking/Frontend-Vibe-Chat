import { Box, IconButton } from '@mui/material';
import Check from '@mui/icons-material/Check';
import { AVATAR_COLORS } from '../utils/avatarColors';
export default function ColorPicker({ value, onChange }) {
  return (
    <Box
      role="radiogroup"
      aria-label="Avatar color"
      sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(40px,1fr))', gap: 0.5 }}
    >
      {AVATAR_COLORS.map((c) => (
        <IconButton
          key={c.id}
          role="radio"
          aria-checked={value === c.hex}
          aria-label={c.label}
          onClick={() => onChange(c.hex)}
          sx={{
            width: 40,
            height: 40,
            bgcolor: c.hex,
            color: 'white',
            '&:hover': { bgcolor: c.hex },
            '&:focus-visible': { outlineOffset: 1 },
          }}
        >
          {value === c.hex && <Check />}
        </IconButton>
      ))}
    </Box>
  );
}
