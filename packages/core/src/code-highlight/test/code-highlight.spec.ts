/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { describe, expect, it } from 'vitest';
import type { LanguageFn } from 'highlight.js';
import { createHighlightJs } from '../index';
import { toSafeFragment } from '../safe-fragment';

function toHtml(node: Node | undefined) {
  const container = document.createElement('div');
  if (node) {
    container.appendChild(node);
  }
  return container.innerHTML;
}

describe('createHighlightJs', () => {
  it('highlights a registered language', () => {
    const highlight = createHighlightJs();
    const html = toHtml(highlight('const answer = 42;', 'typescript'));

    expect(html).toContain('<span class="hljs-keyword">const</span>');
    expect(html).toContain('<span class="hljs-number">42</span>');
  });

  it('resolves highlight.js aliases', () => {
    const highlight = createHighlightJs();

    expect(highlight('let a = 1;', 'ts')).toBeInstanceOf(DocumentFragment);
    expect(highlight('<div></div>', 'html')).toBeInstanceOf(DocumentFragment);
  });

  it('returns undefined for a missing or unknown language', () => {
    const highlight = createHighlightJs();

    expect(highlight('fn main() {}')).toBeUndefined();
    expect(highlight('fn main() {}', 'rust')).toBeUndefined();
  });

  it('registers additional languages per instance', () => {
    const custom: LanguageFn = () => ({
      name: 'custom',
      contains: [{ scope: 'keyword', match: /\bfoo\b/ }],
    });
    const highlight = createHighlightJs({ languages: { custom } });

    expect(toHtml(highlight('foo bar', 'custom'))).toBe(
      '<span class="hljs-keyword">foo</span> bar'
    );
    expect(createHighlightJs()('foo bar', 'custom')).toBeUndefined();
  });

  it('keeps code text that looks like markup as text', () => {
    const highlight = createHighlightJs();
    const node = highlight('<img src=x onerror="alert(1)">', 'xml');

    expect(node?.textContent).toBe('<img src=x onerror="alert(1)">');
    expect(toHtml(node)).not.toContain('<img');
  });
});

describe('toSafeFragment', () => {
  it('keeps spans with highlight.js classes and text', () => {
    const html = toHtml(
      toSafeFragment(
        '<span class="hljs-title function_ invoke__">run</span>(<span class="hljs-number">1</span>)'
      )
    );

    expect(html).toBe(
      '<span class="hljs-title function_ invoke__">run</span>(<span class="hljs-number">1</span>)'
    );
  });

  it('drops unknown classes, attributes and elements but keeps their text', () => {
    const html = toHtml(
      toSafeFragment(
        '<span class="hljs-string evil" style="color:red" onclick="x()">a</span><img src=x onerror="x()"><a href="javascript:x()">b</a><script>c</script>'
      )
    );

    expect(html).toBe('<span class="hljs-string">a</span>bc');
  });
});
