import React, { useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import Copy from '@mui/icons-material/ContentCopy';
import Check from '@mui/icons-material/Check';
import ExternalLink from '@mui/icons-material/OpenInNew';
import Public from '@mui/icons-material/Public';

const URL_REGEX = /(https?:\/\/[^\s<>"']+)/g;
const CODE_BLOCK_REGEX = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access may be unavailable outside a secure context.
    }
  };

  return (
    <Paper sx={{ my: 1, overflow: 'hidden', bgcolor: '#0f172a', color: '#f1f5f9', borderColor: '#334155' }}>
      <Stack
        direction="row"
        sx={{
          justifyContent: 'space-between',
          alignItems: 'center',
          px: 1.5,
          py: 0.5,
          borderBottom: 1,
          borderColor: '#334155',
          bgcolor: '#020617',
        }}
      >
        <Typography
          variant="caption"
          sx={{ fontFamily: 'monospace', textTransform: 'uppercase', color: '#cbd5e1' }}
        >
          {language || 'code'}
        </Typography>
        <Button
          size="small"
          onClick={handleCopy}
          startIcon={copied ? <Check /> : <Copy />}
          sx={{ color: '#e2e8f0' }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </Stack>
      <Box
        component="pre"
        sx={{ m: 0, p: 1.5, overflowX: 'auto', fontSize: 12, fontFamily: 'monospace', whiteSpace: 'pre' }}
      >
        <code>{code}</code>
      </Box>
    </Paper>
  );
}

function renderInlineMarkdown(text, isOwn) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <Box
          component="code"
          key={idx}
          sx={{
            px: 0.75,
            py: 0.25,
            borderRadius: 0.75,
            fontSize: 12,
            fontFamily: 'monospace',
            bgcolor: isOwn ? 'primary.dark' : 'action.selected',
            color: isOwn ? 'common.white' : 'text.primary',
          }}
        >
          {part.slice(1, -1)}
        </Box>
      );
    }

    return part.split(URL_REGEX).map((segment, segmentIndex) => {
      if (/^https?:\/\//.test(segment)) {
        return (
          <Box
            component="a"
            key={`${idx}-${segmentIndex}`}
            href={segment}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              color: isOwn ? '#e0e7ff' : 'primary.main',
              textDecoration: 'underline',
              overflowWrap: 'anywhere',
            }}
          >
            {segment}
          </Box>
        );
      }

      const boldParts = segment.split(/(\*\*[^*]+\*\*)/g);
      return boldParts.map((bold, boldIndex) =>
        bold.startsWith('**') && bold.endsWith('**') && bold.length > 4 ? (
          <strong key={`${idx}-${segmentIndex}-${boldIndex}`}>{bold.slice(2, -2)}</strong>
        ) : (
          <React.Fragment key={`${idx}-${segmentIndex}-${boldIndex}`}>{bold}</React.Fragment>
        ),
      );
    });
  });
}

function extractFirstUrl(text) {
  if (!text) return null;
  const match = text.match(/https?:\/\/[^\s<>"']+/);
  return match ? match[0] : null;
}

export default function MessageContent({ content, isOwn }) {
  if (!content) return null;

  const segments = [];
  let lastIndex = 0;
  let match;
  const regex = new RegExp(CODE_BLOCK_REGEX.source, 'g');

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex)
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) });
    segments.push({ type: 'code', language: match[1] || '', value: match[2].replace(/^\n+|\n+$/g, '') });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < content.length) segments.push({ type: 'text', value: content.slice(lastIndex) });

  const firstUrl = extractFirstUrl(content);
  let hostname = '';
  if (firstUrl) {
    try {
      hostname = new URL(firstUrl).hostname.replace(/^www\./, '');
    } catch {
      hostname = '';
    }
  }

  return (
    <Stack spacing={0.5} sx={{ fontSize: 14, lineHeight: 1.6, overflowWrap: 'anywhere' }}>
      {segments.map((segment, idx) =>
        segment.type === 'code' ? (
          <CodeBlock key={idx} language={segment.language} code={segment.value} />
        ) : (
          <Typography
            key={idx}
            component="p"
            variant="body2"
            sx={{ m: 0, whiteSpace: 'pre-wrap', color: 'inherit' }}
          >
            {renderInlineMarkdown(segment.value, isOwn)}
          </Typography>
        ),
      )}
      {firstUrl && hostname && (
        <Paper
          component="a"
          href={firstUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{
            mt: 1,
            p: 1.25,
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            color: isOwn ? 'common.white' : 'text.primary',
            bgcolor: isOwn ? 'primary.dark' : 'action.hover',
          }}
        >
          <Public color={isOwn ? 'inherit' : 'primary'} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700, display: 'block' }} variant="caption" noWrap>
              {hostname}
            </Typography>
            <Typography
              sx={{ display: 'block' }}
              variant="caption"
              color={isOwn ? 'inherit' : 'text.secondary'}
              noWrap
            >
              {firstUrl}
            </Typography>
          </Box>
          <ExternalLink fontSize="small" />
        </Paper>
      )}
    </Stack>
  );
}
