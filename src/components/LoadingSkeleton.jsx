import { Card, Stack, Skeleton } from '@mui/material';
export default function LoadingSkeleton() {
  return (
    <Card aria-label="Loading post">
      <Stack spacing={2} sx={{ p: 2 }}>
        <Skeleton width={40} height={40} />
        <Skeleton height={18} />
        <Skeleton width="68%" height={18} />
        <Skeleton height={100} />
      </Stack>
    </Card>
  );
}
