import React from 'react';
import { isSafeUrl } from '../utils/formatters.ts';

interface MarkdownTextProps {
  text: string;
}

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Matches [label](url), **bold**, *italic*, `code`, or bare https:// URLs
  const pattern =
    /(\[[^\]]+\]\(https?:\/\/[^\s)]+\))|(\*\*[^*]+\*\*)|(`[^`]+`)|(https?:\/\/[^\s,;)"]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }

    const full = match[0];
    if (match[1]) {
      const m = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(full);
      if (m && isSafeUrl(m[2])) {
        tokens.push(
          <a
            key={`${keyPrefix}-link-${partIdx++}`}
            href={m[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0d6b5f] underline decoration-[#0d6b5f]/40 underline-offset-2 hover:decoration-[#0d6b5f] font-medium break-all"
          >
            {m[1]}
          </a>
        );
      } else {
        tokens.push(full);
      }
    } else if (match[2]) {
      tokens.push(
        <strong key={`${keyPrefix}-b-${partIdx++}`} className="font-semibold text-[#111b21]">
          {full.slice(2, -2)}
        </strong>
      );
    } else if (match[3]) {
      tokens.push(
        <code
          key={`${keyPrefix}-c-${partIdx++}`}
          className="font-mono text-[12px] bg-[#f1f3f5] px-1 py-0.5 rounded text-[#111b21]"
        >
          {full.slice(1, -1)}
        </code>
      );
    } else if (match[4] && isSafeUrl(full)) {
      tokens.push(
        <a
          key={`${keyPrefix}-url-${partIdx++}`}
          href={full}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#0d6b5f] underline decoration-[#0d6b5f]/40 underline-offset-2 hover:decoration-[#0d6b5f] break-all"
        >
          {full}
        </a>
      );
    } else {
      tokens.push(full);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }
  return tokens;
}

export function MarkdownText({ text }: MarkdownTextProps) {
  const lines = text.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const flushList = (idx: number) => {
    if (!listItems.length || !listType) return;
    if (listType === 'ul') {
      blocks.push(
        <ul key={`ul-${idx}`} className="list-disc pl-5 space-y-1 my-1.5 text-[14px] leading-[1.55]">
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item, `ul-${idx}-${i}`)}</li>
          ))}
        </ul>
      );
    } else {
      blocks.push(
        <ol key={`ol-${idx}`} className="list-decimal pl-5 space-y-1 my-1.5 text-[14px] leading-[1.55]">
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item, `ol-${idx}-${i}`)}</li>
          ))}
        </ol>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
    const orderedMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);

    if (bulletMatch) {
      if (listType && listType !== 'ul') flushList(idx);
      listType = 'ul';
      listItems.push(bulletMatch[1]);
    } else if (orderedMatch) {
      if (listType && listType !== 'ol') flushList(idx);
      listType = 'ol';
      listItems.push(orderedMatch[1]);
    } else if (headingMatch) {
      flushList(idx);
      blocks.push(
        <p key={`h-${idx}`} className="font-semibold text-[14px] text-[#111b21] mt-2 mb-1">
          {renderInline(headingMatch[1], `h-${idx}`)}
        </p>
      );
    } else {
      flushList(idx);
      blocks.push(
        <p key={`p-${idx}`} className="text-[14px] leading-[1.55] text-[#111b21] my-1">
          {renderInline(trimmed, `p-${idx}`)}
        </p>
      );
    }
  });

  flushList(lines.length);

  return <div className="space-y-0.5 break-words">{blocks}</div>;
}
