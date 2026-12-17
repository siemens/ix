/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { describe, expect, it } from 'vitest';
import { toSafeHighlightFragment } from '../safe-highlight-fragment';

function toHtml(node: Node) {
  const container = document.createElement('div');
  container.appendChild(node);
  return container.innerHTML;
}

describe('toSafeHighlightFragment', () => {
  it('keeps spans with highlight.js and sub-scope classes and text', () => {
    const html = toHtml(
      toSafeHighlightFragment(
        '<span class="hljs-title function_ invoke__">run</span>(<span class="hljs-number">1</span>)'
      )
    );

    expect(html).toBe(
      '<span class="hljs-title function_ invoke__">run</span>(<span class="hljs-number">1</span>)'
    );
  });

  it('drops unknown classes, attributes and elements but keeps their text', () => {
    const html = toHtml(
      toSafeHighlightFragment(
        '<span class="hljs-string evil" style="color:red" onclick="x()">a</span><img src=x onerror="x()"><a href="javascript:x()">b</a><script>c</script>'
      )
    );

    expect(html).toBe('<span class="hljs-string">a</span>bc');
  });

  it('keeps escaped markup in code as text', () => {
    const fragment = toSafeHighlightFragment(
      '<span class="hljs-tag">&lt;img src=x onerror="alert(1)"&gt;</span>'
    );

    expect(fragment.textContent).toBe('<img src=x onerror="alert(1)">');
    expect(toHtml(fragment)).not.toContain('<img');
  });

  it('keeps leading whitespace of the code', () => {
    const fragment = toSafeHighlightFragment(
      '\n  <span class="hljs-keyword">return</span>'
    );

    expect(fragment.textContent).toBe('\n  return');
  });
});
