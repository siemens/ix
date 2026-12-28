/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * Turns code into highlighted DOM. Must return a DOM node, never an HTML string.
 * Return `undefined` to render the code as plain text. IX ships no
 * highlighter; pass one of your choice. Use `toSafeHighlightFragment` to
 * turn highlighter HTML into sanitized DOM.
 *
 * @example
 * // highlight.js recipe; install `highlight.js` yourself
 * import hljs from 'highlight.js/lib/core';
 * import typescript from 'highlight.js/lib/languages/typescript';
 * import { toSafeHighlightFragment, type CodeBlockHighlight } from '@siemens/ix';
 *
 * hljs.registerLanguage('typescript', typescript);
 *
 * const highlight: CodeBlockHighlight = (code, language) =>
 *   language && hljs.getLanguage(language)
 *     ? toSafeHighlightFragment(
 *         hljs.highlight(code, { language, ignoreIllegals: true }).value
 *       )
 *     : undefined;
 */
export type CodeBlockHighlight = (
  code: string,
  language?: string
) => Node | undefined;
