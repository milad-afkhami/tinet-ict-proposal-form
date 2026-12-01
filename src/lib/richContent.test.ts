import test from 'node:test';
import assert from 'node:assert/strict';
import { getPlainTextLength, sanitizeProposalHtml, sanitizeRichHtml } from './richContent.ts';

test('returns empty string and zero length for blank input', () => {
  assert.equal(sanitizeProposalHtml(''), '');
  assert.equal(sanitizeProposalHtml('   \n\t  '), '');
  assert.equal(getPlainTextLength(''), 0);
  assert.equal(getPlainTextLength('<p>&nbsp;</p>'), 0);
});

test('preserves CKEditor semantic HTML including headings, lists, blockquotes, and emphasis', () => {
  const html = '<h2>تیتر بخش</h2><p>متن <strong>پررنگ</strong> و <em>مورب</em></p><blockquote><p>نقل‌قول رسمی</p></blockquote><ul><li>مورد اول</li></ul><ol><li>گام اول</li></ol>';
  assert.equal(sanitizeProposalHtml(html), html);
});

test('preserves safe links and strips unsafe href schemes', () => {
  const safe = sanitizeProposalHtml('<p><a href="https://example.com/docs" onclick="evil()">مستند</a> و <a href="mailto:test@example.com">ایمیل</a></p>');
  assert.match(safe, /<a href="https:\/\/example\.com\/docs" target="_blank" rel="noopener noreferrer">مستند<\/a>/);
  assert.match(safe, /<a href="mailto:test@example\.com">ایمیل<\/a>/);
  assert.doesNotMatch(safe, /onclick/);

  const unsafe = sanitizeProposalHtml('<p><a href="javascript:alert(1)">بدافزار</a><a href="data:text/html,hi">دیتا</a></p>');
  assert.doesNotMatch(unsafe, /javascript:/i);
  assert.doesNotMatch(unsafe, /data:/i);
  assert.match(unsafe, /<a>بدافزار<\/a>/);
});

test('preserves CKEditor table wrapper and colspan/rowspan while stripping unsafe attributes', () => {
  const tableHtml = '<figure class="table" style="width:100%"><table border="1"><thead><tr><th colspan="2" onclick="x()">سربرگ</th></tr></thead><tbody><tr><td rowspan="2">سلول</td><td>دوم</td></tr></tbody></table></figure>';
  const out = sanitizeProposalHtml(tableHtml);
  assert.match(out, /<figure class="table">/);
  assert.match(out, /<th colspan="2">سربرگ<\/th>/);
  assert.match(out, /<td rowspan="2">سلول<\/td>/);
  assert.doesNotMatch(out, /style=|onclick=|border=/);
});

test('does not corrupt underscores in identifiers inside HTML or Markdown', () => {
  const htmlOut = sanitizeProposalHtml('<p>پروژه forge_squad_v1 و <code>my_var_name</code></p>');
  assert.equal(htmlOut, '<p>پروژه forge_squad_v1 و <code>my_var_name</code></p>');

  const mdOut = sanitizeProposalHtml('پروژه forge_squad_v1 در مسیر tinet_ict_form');
  assert.doesNotMatch(mdOut, /<em>/);
  assert.match(mdOut, /forge_squad_v1/);
});

test('strips script, style, iframe, event handlers, and comments', () => {
  const dirty = '<!-- secret --><p>سلام</p><script>alert(1)</script><style>body{display:none}</style><iframe src="https://evil.test"></iframe><img src="x" onerror="alert(2)">';
  assert.equal(sanitizeRichHtml(dirty), '<p>سلام</p>');
});

test('normalizes h1 to h2 to preserve document heading hierarchy', () => {
  assert.equal(sanitizeProposalHtml('<h1>عنوان</h1>'), '<h2>عنوان</h2>');
});

test('converts Markdown headings, lists, blockquotes, links, code, and pipe tables cleanly', () => {
  const md = [
    '# عنوان اصلی',
    '',
    'متن **پررنگ** و *مورب* با `code_id` و [پیوند](https://tinet.ir)',
    '',
    '> یک نقل‌قول مهم',
    '',
    '- مورد اول',
    '- مورد دوم',
    '',
    '1. گام اول',
    '2. گام دوم',
    '',
    '| ستون اول | ستون دوم |',
    '| --- | --- |',
    '| مقدار ۱ | مقدار ۲ |',
  ].join('\n');

  const out = sanitizeProposalHtml(md);
  assert.match(out, /<h2>عنوان اصلی<\/h2>/);
  assert.match(out, /<strong>پررنگ<\/strong>/);
  assert.match(out, /<em>مورب<\/em>/);
  assert.match(out, /<code>code_id<\/code>/);
  assert.match(out, /<a href="https:\/\/tinet\.ir" target="_blank" rel="noopener noreferrer">پیوند<\/a>/);
  assert.match(out, /<blockquote><p>یک نقل‌قول مهم<\/p><\/blockquote>/);
  assert.match(out, /<ul><li>مورد اول<\/li><li>مورد دوم<\/li><\/ul>/);
  assert.match(out, /<ol><li>گام اول<\/li><li>گام دوم<\/li><\/ol>/);
  assert.match(out, /<table><thead><tr><th>ستون اول<\/th><th>ستون دوم<\/th><\/tr><\/thead><tbody><tr><td>مقدار ۱<\/td><td>مقدار ۲<\/td><\/tr><\/tbody><\/table>/);
  assert.doesNotMatch(out, /\| --- \|/);
});

test('converts pipe table immediately following a label line without a blank line', () => {
  const md = '1-5) پروژه‌های مرتبط\n| عنوان | مقدار |\n| --- | --- |\n| الف | ب |';
  const out = sanitizeProposalHtml(md);
  assert.match(out, /<p>1-5\) پروژه‌های مرتبط<\/p>/);
  assert.match(out, /<table><thead><tr><th>عنوان<\/th><th>مقدار<\/th><\/tr><\/thead><tbody><tr><td>الف<\/td><td>ب<\/td><\/tr><\/tbody><\/table>/);
  assert.doesNotMatch(out, /\| --- \|/);
});

test('converts Markdown table containing inline <br> tag without falling back to raw pipes', () => {
  const md = '| ستون | توضیح |\n| --- | --- |\n| مورد | خط اول<br>خط دوم |';
  const out = sanitizeProposalHtml(md);
  assert.match(out, /<table><thead><tr><th>ستون<\/th><th>توضیح<\/th><\/tr><\/thead><tbody><tr><td>مورد<\/td><td>خط اول<br>خط دوم<\/td><\/tr><\/tbody><\/table>/);
  assert.doesNotMatch(out, /\| --- \|/);
});

test('getPlainTextLength counts visible text characters without HTML tags', () => {
  assert.equal(getPlainTextLength('<p>سلام <strong>دنیا</strong></p>'), 'سلام دنیا'.length);
  assert.equal(getPlainTextLength('<p>A &amp; B</p>'), 'A & B'.length);
});
