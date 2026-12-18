/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * Inline notification layout size.
 *
 * @since 6.2.0
 */
export type InlineNotificationSize = 'small' | 'large';

/**
 * Inline notification action, rendered as a link-style button
 * (or as a link when `href` is set).
 *
 * @since 6.2.0
 */
export type InlineNotificationAction = {
  /** Identifier passed back in the `actionClick` event. */
  id: string;
  /** Visible action text. */
  label: string;
  /** Renders the action as a link to this URL. */
  href?: string;
  /** Link target, only used together with `href`. */
  target?: '_self' | '_blank' | '_parent' | '_top';
};
