/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { CodeBlockHighlight } from '@siemens/ix';
import type { LanguageFn } from 'highlight.js';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import scss from 'highlight.js/lib/languages/scss';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { toSafeFragment } from './safe-fragment';

export type { LanguageFn };

export interface HighlightJsOptions {
  /**
   * Additional highlight.js languages keyed by name. Overrides a default
   * language with the same name.
   */
  languages?: Record<string, LanguageFn>;
}

const DEFAULT_LANGUAGES: Record<string, LanguageFn> = {
  bash,
  css,
  javascript,
  json,
  markdown,
  python,
  scss,
  typescript,
  xml,
};

/**
 * Creates a syntax highlighter for `ix-markdown` code blocks based on
 * highlight.js. Requires the optional peer dependency `highlight.js`.
 *
 * Languages registered by default: bash, css, javascript, json, markdown,
 * python, scss, typescript and xml (including html). Unknown languages are
 * rendered as plain text.
 *
 * @example
 * import { createHighlightJs } from '@siemens/ix/code-highlight';
 *
 * markdown.options = { highlight: createHighlightJs() };
 */
export function createHighlightJs(
  options: HighlightJsOptions = {}
): CodeBlockHighlight {
  const instance = hljs.newInstance();
  const languages = { ...DEFAULT_LANGUAGES, ...options.languages };
  Object.entries(languages).forEach(([name, language]) =>
    instance.registerLanguage(name, language)
  );

  return (code, language) => {
    if (!language || !instance.getLanguage(language)) {
      return undefined;
    }

    try {
      const { value } = instance.highlight(code, {
        language,
        ignoreIllegals: true,
      });
      return toSafeFragment(value);
    } catch {
      return undefined;
    }
  };
}
