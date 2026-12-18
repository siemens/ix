/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * A source an AI response is based on, e.g. a document, a web page or a database.
 */
export type ChatSource = {
  /** Title of the source, e.g. the document name. A source needs a title or a description. */
  title?: string;
  /** Additional information, e.g. the section or a short excerpt. */
  description?: string;
  /** Optional link to the source. Only `http:`, `https:`, `mailto:` and relative URLs are used. */
  url?: string;
};

/**
 * Part of a description: plain text or a link.
 * @internal
 */
export type ChatSourceDescriptionPart = string | { text: string; url: string };

/**
 * Source whose description contains links, e.g. from a footnote definition
 * in `ix-markdown`.
 * @internal
 */
export type ChatSourceWithLinks = ChatSource & {
  descriptionParts?: ChatSourceDescriptionPart[];
};
