import React, { useState } from 'react';
import { Copy, Check, ExternalLink, Globe } from 'lucide-react';

const URL_REGEX = /(https?:\/\/[^\s<>"']+)/g;
const CODE_BLOCK_REGEX = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;

function CodeBlock({ language, code, isOwn }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={`my-1.5 rounded-lg overflow-hidden border text-xs ${
        isOwn
          ? 'bg-indigo-950 border-indigo-400/30 text-slate-100'
          : 'bg-slate-900 border-slate-700 text-slate-100'
      }`}
    >
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950/60 border-b border-slate-800 text-[11px] text-slate-300">
        <span className="font-mono uppercase tracking-wider">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto font-mono text-xs leading-relaxed whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInlineMarkdown(text, isOwn) {
  // Split by inline code `...` first
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className={`px-1.5 py-0.5 rounded text-[12px] font-mono ${
            isOwn ? 'bg-indigo-700 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Linkify URLs inside non-code text
    const urlParts = part.split(URL_REGEX);
    return urlParts.map((segment, sIdx) => {
      if (/^https?:\/\//.test(segment)) {
        return (
          <a
            key={`${idx}-${sIdx}`}
            href={segment}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline break-all ${
              isOwn ? 'text-indigo-100 hover:text-white' : 'text-indigo-600 dark:text-indigo-400 hover:text-indigo-700'
            }`}
          >
            {segment}
          </a>
        );
      }

      // Bold **text** and italic *text*
      const boldParts = segment.split(/(\*\*[^*]+\*\*)/g);
      return boldParts.map((bp, bIdx) => {
        if (bp.startsWith('**') && bp.endsWith('**') && bp.length > 4) {
          return <strong key={`${idx}-${sIdx}-${bIdx}`}>{bp.slice(2, -2)}</strong>;
        }
        return <React.Fragment key={`${idx}-${sIdx}-${bIdx}`}>{bp}</React.Fragment>;
      });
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
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) });
    }
    segments.push({
      type: 'code',
      language: match[1] || '',
      value: match[2].replace(/^\n+|\n+$/g, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < content.length) {
    segments.push({ type: 'text', value: content.slice(lastIndex) });
  }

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
    <div className="space-y-1 text-sm leading-relaxed break-words">
      {segments.map((seg, idx) =>
        seg.type === 'code' ? (
          <CodeBlock key={idx} language={seg.language} code={seg.value} isOwn={isOwn} />
        ) : (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInlineMarkdown(seg.value, isOwn)}
          </p>
        )
      )}

      {firstUrl && hostname && (
        <a
          href={firstUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-2 flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors ${
            isOwn
              ? 'bg-indigo-700 border-indigo-500 text-white hover:bg-indigo-800'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              isOwn ? 'bg-indigo-600 text-white' : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            <Globe size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{hostname}</p>
            <p className={`text-[11px] truncate ${isOwn ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
              {firstUrl}
            </p>
          </div>
          <ExternalLink size={14} className="shrink-0 opacity-75" />
        </a>
      )}
    </div>
  );
}
