/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {
  FootnoteDefinition,
  FootnoteReference,
  Nodes,
  PhrasingContent,
  Root,
  Text,
} from 'mdast';
import type {
  ChatSource,
  ChatSourceDescriptionPart,
  ChatSourceWithLinks,
} from '../chat-source-chip/chat-source-chip.types';
import { normalizeIdentifier } from './markdown-identifier';
import type { MarkdownSource } from './markdown.types';
import { textOf } from './markdown-text';
import { isSafeLinkUrl } from './markdown-url';

const NUMERIC_LABEL = /^\d+$/;

const collapse = (value: string) => value.replace(/\s+/g, ' ');

/**
 * Flattens a node into text and links. Unsafe links become text.
 */
const descriptionParts = (node: Nodes): ChatSourceDescriptionPart[] => {
  if (node.type === 'link') {
    const text = collapse(textOf(node)).trim();
    return isSafeLinkUrl(node.url) && text ? [{ text, url: node.url }] : [text];
  }
  if ('children' in node) {
    return (node.children as Nodes[]).flatMap(descriptionParts);
  }
  return [textOf(node)];
};

const normalizeParts = (parts: ChatSourceDescriptionPart[]) => {
  const result: ChatSourceDescriptionPart[] = [];
  for (const part of parts) {
    const previous = result[result.length - 1];
    if (typeof part === 'string' && typeof previous === 'string') {
      result[result.length - 1] = previous + part;
    } else {
      result.push(part);
    }
  }
  const last = result.length - 1;
  return result
    .map((part, index) => {
      if (typeof part !== 'string') {
        return part;
      }
      let text = collapse(part);
      text = index === 0 ? text.trimStart() : text;
      return index === last ? text.trimEnd() : text;
    })
    .filter((part) => part !== '');
};

/**
 * Converts a footnote definition into a source. The label is the title
 * (numeric labels like `[^1]` have none) and the text the description, whose
 * links stay links, e.g. `[^manual]: Manual at [ix](https://ix.siemens.io)`.
 */
export const footnoteSource = (
  definition: FootnoteDefinition
): ChatSourceWithLinks => {
  const label = definition.label ?? definition.identifier;
  const parts = normalizeParts(descriptionParts(definition));
  const description = parts
    .map((part) => (typeof part === 'string' ? part : part.text))
    .join('');
  return {
    ...(NUMERIC_LABEL.test(label) ? {} : { title: label }),
    ...(description ? { description } : {}),
    ...(parts.some((part) => typeof part !== 'string')
      ? { descriptionParts: parts }
      : {}),
  };
};

/**
 * Indexes sources provided via the `sources` property by footnote id.
 */
export const providedSources = (sources: MarkdownSource[] = []) => {
  const map = new Map<string, ChatSource>();
  for (const { id, ...source } of sources) {
    const key = id && normalizeIdentifier(id);
    if (key && !map.has(key) && (source.title || source.description)) {
      map.set(key, source);
    }
  }
  return map;
};

export type FootnoteInfo = {
  id: string;
  source: ChatSource;
};

const TEXT_REFERENCE = /\[\^([^\]\s]+)\]/g;

/**
 * References without definition parse as text. Splits those with a provided
 * source into footnote references.
 */
const splitProvidedReferences = (
  node: Text,
  provided: Map<string, ChatSource>
): PhrasingContent[] | undefined => {
  const parts: PhrasingContent[] = [];
  let last = 0;
  for (const match of node.value.matchAll(TEXT_REFERENCE)) {
    if (!provided.has(normalizeIdentifier(match[1]))) {
      continue;
    }
    if (match.index > last) {
      parts.push({ type: 'text', value: node.value.slice(last, match.index) });
    }
    parts.push({
      type: 'footnoteReference',
      identifier: normalizeIdentifier(match[1]),
      label: match[1],
    });
    last = match.index + match[0].length;
  }
  if (last === 0) {
    return undefined;
  }
  if (last < node.value.length) {
    parts.push({ type: 'text', value: node.value.slice(last) });
  }
  return parts;
};

/**
 * Resolves footnote references to provided sources, otherwise to their
 * definitions. Unresolved references are left out. Mutates `root`: text
 * references with a provided source become footnote references.
 */
export const collectFootnotes = (
  root: Root,
  provided: Map<string, ChatSource> = new Map()
) => {
  const footnotes = new Map<string, FootnoteInfo>();
  const references = new WeakMap<FootnoteReference, FootnoteInfo>();
  const definitions = new Map<string, FootnoteDefinition>();
  const found: FootnoteReference[] = [];
  const visit = (node: Nodes) => {
    if (node.type === 'footnoteDefinition') {
      const id = normalizeIdentifier(node.identifier);
      if (!definitions.has(id)) {
        definitions.set(id, node);
      }
    } else if (node.type === 'footnoteReference') {
      found.push(node);
    }
    if (!('children' in node)) {
      return;
    }
    const children = node.children as Nodes[];
    if (provided.size > 0 && node.type !== 'link') {
      for (let i = children.length - 1; i >= 0; i--) {
        const child = children[i];
        const parts =
          child.type === 'text' && splitProvidedReferences(child, provided);
        if (parts) {
          children.splice(i, 1, ...parts);
        }
      }
    }
    children.forEach(visit);
  };
  visit(root);

  for (const reference of found) {
    const id = normalizeIdentifier(reference.identifier);
    let info = footnotes.get(id);
    if (!info) {
      const definition = definitions.get(id);
      const source =
        provided.get(id) ?? (definition && footnoteSource(definition));
      if (!source) {
        continue;
      }
      info = { id, source };
      footnotes.set(id, info);
    }
    references.set(reference, info);
  }
  return { footnotes, references };
};
