/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Nodes } from 'mdast';
import type { Pluggable } from 'unified';
import type { ChatSource } from '../chat-source-chip/chat-source-chip.types';
import type { CodeBlockHighlight } from '../code-block/code-block.types';

/**
 * Source of a footnote, e.g. `[^manual]`, matched by its `id` (case-insensitive).
 */
export type MarkdownSource = ChatSource & {
  /** Footnote label without `[^` and `]`, e.g. `manual`. */
  id: string;
};

/**
 * Syntax node (mdast) of the parsed Markdown.
 */
export type MdastNode = Nodes;

/**
 * Remark plugin (or `[plugin, options]` tuple). Plugins run after the
 * built-in parser setup.
 */
export type MarkdownPlugin = Pluggable;

export type MarkdownComponentContext = {
  /** Node type or Directive name. */
  name: string;
  /** Directive attributes, as strings. */
  attributes: Record<string, string>;
  /** Label / plain text content. */
  text: string;
  /** Inner Markdown source. */
  markdown: string;
  /** Read-only syntax node. */
  node: Readonly<MdastNode>;
  /** Reports an action to the app via the `actionClick` event. */
  emitAction(name: string, attributes?: Record<string, string>): void;
};

export type MarkdownComponentInstance = {
  element: HTMLElement;
  /**
   * Called when the open block changes and mapping and node type are
   * unchanged. Otherwise the component is remounted.
   */
  update?(ctx: MarkdownComponentContext): void;
  /** Called when the block disappears or the Markdown view disconnects. */
  destroy?(): void;
};

export type MarkdownComponentFactory = (
  ctx: MarkdownComponentContext
) => MarkdownComponentInstance;

/**
 * A custom-element tag name or a factory.
 */
export type MarkdownComponentMapping = string | MarkdownComponentFactory;

/**
 * Keys are Markdown node types (also plugin-produced ones, and built-in ones
 * to override them) or Directive names.
 */
export type MarkdownComponents = Record<string, MarkdownComponentMapping>;

export type MarkdownExtension = {
  plugins?: MarkdownPlugin[];
  components?: MarkdownComponents;
};

export type MarkdownOptions = {
  /** Remark plugins, run after the built-in parser setup. */
  plugins?: MarkdownPlugin[];
  /** Mappings from node types or Directive names to Custom components. */
  components?: MarkdownComponents;
  /** Extensions, merged into the options. Own `components` win. */
  extensions?: MarkdownExtension[];
  /**
   * Syntax highlighter for fenced code blocks. Must return a DOM node,
   * never an HTML string. IX ships no highlighter; see `CodeBlockHighlight`
   * for a highlight.js recipe using `toSafeHighlightFragment`.
   */
  highlight?: CodeBlockHighlight;
  /**
   * Closes unfinished Markdown syntax in the open (last) block while
   * `streaming` is true. Receives the source of that block only and must
   * return the repaired source. Not called when `streaming` is false.
   * Compatible with `remend`: `{ repair: remend }`. IX ships no repair
   * library; without it the open block renders as-is.
   */
  repair?: MarkdownRepair;
};

/**
 * Closes unfinished Markdown syntax of the open block while streaming.
 */
export type MarkdownRepair = (source: string) => string;

export type ResolvedMarkdownOptions = {
  plugins: MarkdownPlugin[];
  components: MarkdownComponents;
  highlight?: CodeBlockHighlight;
  repair?: MarkdownRepair;
};

/**
 * Merges extensions into the options: extension plugins run first, then the
 * own plugins; own components override extension components. `highlight`
 * and `repair` are taken from the options only.
 */
export const resolveMarkdownOptions = (
  options?: MarkdownOptions
): ResolvedMarkdownOptions => {
  const extensions = options?.extensions ?? [];
  return {
    plugins: [
      ...extensions.flatMap((ext) => ext.plugins ?? []),
      ...(options?.plugins ?? []),
    ],
    components: Object.assign(
      {},
      ...extensions.map((ext) => ext.components),
      options?.components
    ),
    highlight: options?.highlight,
    repair: options?.repair,
  };
};
