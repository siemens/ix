/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// highlight.js emits `hljs-*` scopes plus sub-scope modifiers like `function_`.
const HLJS_CLASS = /^hljs-[\w-]+$|^[a-z][\w-]*_$/;

function copySafeNodes(source: Node, target: Node) {
  source.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      target.appendChild(document.createTextNode(child.textContent ?? ''));
      return;
    }

    if (child.nodeType !== Node.ELEMENT_NODE) {
      return;
    }

    const element = child as Element;
    if (element.tagName !== 'SPAN') {
      // Keep the text of unexpected elements, drop the element itself.
      target.appendChild(document.createTextNode(element.textContent ?? ''));
      return;
    }

    const span = document.createElement('span');
    const classes = Array.from(element.classList).filter((name) =>
      HLJS_CLASS.test(name)
    );
    if (classes.length > 0) {
      span.className = classes.join(' ');
    }
    copySafeNodes(element, span);
    target.appendChild(span);
  });
}

/**
 * Converts highlighter HTML (highlight.js `hljs-*` classes) into sanitized
 * DOM for a `CodeBlockHighlight`. The HTML is parsed in an inert document;
 * only text and `span` elements are kept, and only `hljs-*` and sub-scope
 * classes (e.g. `function_`) on them. Everything else is reduced to text.
 */
export function toSafeHighlightFragment(html: string): DocumentFragment {
  // Parsing into the body of a document without a browsing context runs no
  // scripts, loads no resources and keeps leading whitespace of the code.
  const inert = document.implementation.createHTMLDocument('');
  inert.body.innerHTML = html;
  const fragment = document.createDocumentFragment();
  copySafeNodes(inert.body, fragment);
  return fragment;
}
