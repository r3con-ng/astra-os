import { describe, expect, it } from 'vitest';
import { escapeHtml, plainTextSummary, renderMarkdown } from '../core/markdown';

describe('escapeHtml', () => {
  it('escapes every HTML-significant character', () => {
    expect(escapeHtml(`<script>alert("x" & 'y')</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;',
    );
  });
});

describe('renderMarkdown: formatting', () => {
  it('renders headings, emphasis, lists, quotes, rules and fenced code', () => {
    const html = renderMarkdown(
      [
        '# Title',
        '',
        'Hello **bold** and *italic* with `code`.',
        '',
        '- one',
        '- two',
        '',
        '1. first',
        '2. second',
        '',
        '> quoted **text**',
        '',
        '---',
        '',
        '```python',
        'print("<hi>")',
        '```',
      ].join('\n'),
    );
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code>code</code>');
    expect(html).toContain('<ul><li>one</li><li>two</li></ul>');
    expect(html).toContain('<ol><li>first</li><li>second</li></ol>');
    expect(html).toContain('<blockquote><p>quoted <strong>text</strong></p></blockquote>');
    expect(html).toContain('<hr />');
    expect(html).toContain('<pre><code class="lang-python">print(&quot;&lt;hi&gt;&quot;)</code></pre>');
  });

  it('renders tables with a scroll wrapper', () => {
    const html = renderMarkdown(['| Name | Value |', '| --- | --- |', '| A | 1 |', '| B | 2 |'].join('\n'));
    expect(html).toContain('<div class="md-table-wrap"><table>');
    expect(html).toContain('<th>Name</th><th>Value</th>');
    expect(html).toContain('<td>A</td><td>1</td>');
    expect(html).toContain('<td>B</td><td>2</td>');
    expect(html).not.toContain('<p>');
  });

  it('joins consecutive paragraph lines with line breaks', () => {
    expect(renderMarkdown('line one\nline two')).toBe('<p>line one<br />line two</p>');
  });

  it('keeps inline markdown inside code spans literal', () => {
    const html = renderMarkdown('`**not bold**`');
    expect(html).toBe('<p><code>**not bold**</code></p>');
  });
});

describe('renderMarkdown: XSS safety', () => {
  it('escapes raw HTML instead of passing it through', () => {
    const html = renderMarkdown('<img src=x onerror="alert(1)">\n\n<script>alert(2)</script>');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(html).toContain('&lt;script&gt;alert(2)&lt;/script&gt;');
  });

  it('refuses javascript:, data: and vbscript: link targets', () => {
    for (const scheme of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'vbscript:msgbox(1)']) {
      const html = renderMarkdown(`[click](${scheme})`);
      expect(html).not.toContain('href');
      expect(html).not.toContain('<a ');
    }
  });

  it('renders web links as safe external anchors', () => {
    const html = renderMarkdown('[Astra](https://github.com/r3con-ng/astra-os)');
    expect(html).toContain('href="https://github.com/r3con-ng/astra-os"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });

  it('escapes quotes and angle brackets inside link labels and URLs', () => {
    const html = renderMarkdown('[a" onmouseover="x](https://example.com/?q="><script>)');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('onmouseover="x"');
    expect(html).toContain('&quot;');
  });

  it('escapes code fence language labels', () => {
    const html = renderMarkdown('```js"><img src=x onerror=alert(1)>\n1\n```');
    expect(html).not.toContain('<img');
    expect(html).toContain('class="lang-js&quot;&gt;&lt;img src=x onerror=a"');
    expect(html).toContain('>1</code></pre>');
  });
});

describe('plainTextSummary', () => {
  it('strips markdown syntax, fenced code and excess whitespace', () => {
    const summary = plainTextSummary('# Heading\n\nSome **bold** text with `code` and a [link](https://example.com).\n\n```js\nignored();\n```');
    expect(summary).not.toContain('#');
    expect(summary).not.toContain('ignored');
    expect(summary).not.toContain('https://');
    expect(summary).toContain('Heading');
    expect(summary).toContain('bold');
    expect(summary).toContain('link');
  });

  it('truncates with an ellipsis', () => {
    const result = plainTextSummary('a'.repeat(100), 20);
    expect(result).toHaveLength(20);
    expect(result.endsWith('…')).toBe(true);
  });
});
