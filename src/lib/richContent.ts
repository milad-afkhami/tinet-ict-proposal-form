const escapeHtml = (value:string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

/** Safe, deliberately small Markdown/HTML input package for proposal content. */
export function sanitizeProposalHtml(input:string):string {
  const hasHtml = /<\s*(p|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|strong|em|br|pre|code)\b/i.test(input || '');
  let value = hasHtml ? sanitizeRichHtml(input || '') : escapeHtml(input || '');
  value = value.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  value = value.replace(/^###\s+(.+)$/gm, '<h4>$1</h4>');
  value = value.replace(/^##\s+(.+)$/gm, '<h3>$1</h3>');
  value = value.replace(/^#\s+(.+)$/gm, '<h2>$1</h2>');
  value = value.replace(/^\|(.+)\|\n\|\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|\n((?:\|.*\|\n?)+)/gm, (_, header:string, body:string) => {
    const cells = (line:string) => line.split('|').slice(1,-1).map(cell => `<td>${cell.trim()}</td>`).join('');
    const headings = header.split('|').slice(1,-1).map(cell => `<th>${cell.trim()}</th>`).join('');
    return `<table><thead><tr>${headings}</tr></thead><tbody>${body.trim().split('\n').map(c => `<tr>${cells(c)}</tr>`).join('')}</tbody></table>`;
  });
  value = value.replace(/^[-*]\s+(.+)$/gm, '<li>$1</li>');
  value = value.replace(/(<li>.*<\/li>\n?)+/g, match => `<ul>${match}</ul>`);
  value = value.replace(/^\d+[.)]\s+(.+)$/gm, '<li>$1</li>');
  value = value.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/__(.+?)__/g, '<strong>$1</strong>');
  value = value.replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/_(.+?)_/g, '<em>$1</em>');
  value = value.split(/\n{2,}/).map(block => /^<(h[234]|table|ul|ol|pre)/.test(block.trim()) ? block : `<p>${block.replace(/\n/g,'<br>')}</p>`).join('');
  return value;
}

export function sanitizeRichHtml(input:string):string {
  const allowed = new Set(['p','h2','h3','h4','ul','ol','li','table','thead','tbody','tr','th','td','strong','em','br','pre','code']);
  return input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi,'').replace(/\son\w+\s*=\s*(['"]).*?\1/gi,'').replace(/javascript:/gi,'').replace(/<\/?([a-z0-9-]+)([^>]*)>/gi,(full,tag,attrs)=>allowed.has(String(tag).toLowerCase())?`<${full.startsWith('</')?'/':''}${String(tag).toLowerCase()}>`:'');
}
