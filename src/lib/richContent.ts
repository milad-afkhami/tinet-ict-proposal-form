const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

const ALLOWED_TAGS = new Set([
  'p', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'blockquote',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'strong', 'b', 'em', 'i', 'u', 's',
  'br', 'hr', 'pre', 'code', 'a', 'figure', 'figcaption', 'span',
]);

const RICH_HTML_PATTERN =
  /<\s*\/?\s*(p|h[1-6]|ul|ol|li|blockquote|table|thead|tbody|tfoot|tr|th|td|figure|figcaption|pre|div)\b/i;

function isSafeHref(rawHref: string): boolean {
  const normalized = rawHref.trim().replace(/[\u0000-\u001F\u007F\s]+/g, '');
  if (!normalized) return false;
  return /^(https?:\/\/|mailto:|#|\/)/i.test(normalized);
}

function readAttr(attrs: string, name: string): string | null {
  const match = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`' + `]+))`, 'i'));
  if (!match) return null;
  return (match[1] ?? match[2] ?? match[3] ?? '').trim();
}

function sanitizeAttributes(tag: string, attrs: string): string {
  if (!attrs.trim()) return '';
  const kept: string[] = [];

  if (tag === 'a') {
    const href = readAttr(attrs, 'href');
    if (href && isSafeHref(href)) {
      kept.push(`href="${escapeHtml(href)}"`);
      if (/^https?:\/\//i.test(href)) {
        kept.push('target="_blank"', 'rel="noopener noreferrer"');
      }
    }
  } else if (tag === 'td' || tag === 'th') {
    const colspan = readAttr(attrs, 'colspan');
    if (colspan && /^\d+$/.test(colspan) && Number(colspan) > 1 && Number(colspan) <= 50) {
      kept.push(`colspan="${colspan}"`);
    }
    const rowspan = readAttr(attrs, 'rowspan');
    if (rowspan && /^\d+$/.test(rowspan) && Number(rowspan) > 1 && Number(rowspan) <= 50) {
      kept.push(`rowspan="${rowspan}"`);
    }
  } else if (tag === 'figure') {
    const cls = readAttr(attrs, 'class');
    if (cls && /\btable\b/.test(cls)) {
      kept.push('class="table"');
    }
  }

  return kept.length ? ` ${kept.join(' ')}` : '';
}

/** Sanitizes HTML while preserving CKEditor formatting (headings, lists, links, blockquotes, tables, spans). */
export function sanitizeRichHtml(input: string): string {
  if (!input) return '';
  let cleaned = input
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*\/?>/gi, '');

  cleaned = cleaned.replace(/<\/?([a-z0-9-]+)([^>]*)>/gi, (full, rawTag: string, attrs: string) => {
    const lower = String(rawTag).toLowerCase();
    const tag = lower === 'h1' ? 'h2' : lower;
    if (!ALLOWED_TAGS.has(tag)) return '';
    const isClosing = full.startsWith('</');
    if (isClosing) return `</${tag}>`;
    if (tag === 'br' || tag === 'hr') return `<${tag}>`;
    return `<${tag}${sanitizeAttributes(tag, attrs || '')}>`;
  });

  return cleaned.trim();
}

function formatInlineMarkdown(text: string): string {
  const codeSpans: string[] = [];
  let out = text.replace(/`([^`\n]+)`/g, (_, code: string) => {
    const token = `@@CODE${codeSpans.length}@@`;
    codeSpans.push(`<code>${code}</code>`);
    return token;
  });

  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => {
    if (!isSafeHref(url)) return label;
    const extra = /^https?:\/\//i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${url}"${extra}>${label}</a>`;
  });

  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(])\*([^*\n]+?)\*(?=[\s).,؛،:!?]|$)/g, '$1<em>$2</em>');
  out = out.replace(/&lt;br\s*\/?&gt;/gi, '<br>');

  return out.replace(/@@CODE(\d+)@@/g, (_, idx: string) => codeSpans[Number(idx)] ?? '');
}

const TABLE_SEP_LINE = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => formatInlineMarkdown(cell.trim()));
}

function markdownToHtml(input: string): string {
  const normalized = input.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return '';

  const codeBlocks: string[] = [];
  const escaped = escapeHtml(normalized).replace(/```(?:[a-zA-Z0-9_-]+)?\n?([\s\S]*?)```/g, (_, code: string) => {
    const token = `@@PRE${codeBlocks.length}@@`;
    codeBlocks.push(`<pre><code>${code.trimEnd()}</code></pre>`);
    return `\n\n${token}\n\n`;
  });

  const lines = escaped.split('\n');
  const htmlBlocks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^@@PRE\d+@@$/.test(trimmed)) {
      htmlBlocks.push(trimmed);
      i += 1;
      continue;
    }

    // Pipe table (even when immediately following a heading/label without a blank line)
    if (trimmed.includes('|') && i + 1 < lines.length && TABLE_SEP_LINE.test(lines[i + 1])) {
      const headers = parseTableRow(trimmed).map((cell) => `<th>${cell}</th>`).join('');
      i += 2;
      const bodyRows: string[] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(`<tr>${parseTableRow(lines[i]).map((cell) => `<td>${cell}</td>`).join('')}</tr>`);
        i += 1;
      }
      htmlBlocks.push(`<table><thead><tr>${headers}</tr></thead><tbody>${bodyRows.join('')}</tbody></table>`);
      continue;
    }

    // Heading
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = Math.min(4, heading[1].length + 1);
      htmlBlocks.push(`<h${level}>${formatInlineMarkdown(heading[2].trim())}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (/^&gt;\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^&gt;\s?/.test(lines[i].trim())) {
        quoteLines.push(formatInlineMarkdown(lines[i].trim().replace(/^&gt;\s?/, '')));
        i += 1;
      }
      htmlBlocks.push(`<blockquote><p>${quoteLines.join('<br>')}</p></blockquote>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(rawLine)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li>${formatInlineMarkdown(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
        i += 1;
      }
      htmlBlocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(rawLine)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(`<li>${formatInlineMarkdown(lines[i].replace(/^\s*\d+[.)]\s+/, ''))}</li>`);
        i += 1;
      }
      htmlBlocks.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (stop before blank line, heading, blockquote, list, code placeholder, or pipe table)
    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (!curTrim) break;
      if (
        /^@@PRE\d+@@$/.test(curTrim) ||
        /^(#{1,4})\s+/.test(curTrim) ||
        /^&gt;\s?/.test(curTrim) ||
        /^\s*[-*]\s+/.test(cur) ||
        /^\s*\d+[.)]\s+/.test(cur) ||
        (curTrim.includes('|') && i + 1 < lines.length && TABLE_SEP_LINE.test(lines[i + 1]))
      ) {
        break;
      }
      paragraphLines.push(formatInlineMarkdown(curTrim));
      i += 1;
    }
    if (paragraphLines.length) {
      htmlBlocks.push(`<p>${paragraphLines.join('<br>')}</p>`);
    }
  }

  return htmlBlocks
    .join('')
    .replace(/@@PRE(\d+)@@/g, (_, idx: string) => codeBlocks[Number(idx)] ?? '');
}

/** Converts Markdown or sanitizes HTML into safe, export-ready proposal HTML. */
export function sanitizeProposalHtml(input: string): string {
  if (!input || !input.trim()) return '';
  if (RICH_HTML_PATTERN.test(input)) {
    return sanitizeRichHtml(input);
  }
  return sanitizeRichHtml(markdownToHtml(input));
}

/** Returns visible plain-text character count without HTML tags. */
export function getPlainTextLength(input: string): number {
  if (!input) return 0;
  const text = input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return text.length;
}
