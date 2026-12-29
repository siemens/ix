/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export type OverflowOrientation = 'horizontal' | 'vertical';

export type OverflowDirection = 'end' | 'start';

export type OverflowChangeEvent = {
  visibleItems: HTMLIxOverflowItemElement[];
  hiddenItems: HTMLIxOverflowItemElement[];
  /** IDs of the visible items which have an **itemId** or `id` */
  visibleIds: string[];
  /** IDs of the hidden items which have an **itemId** or `id` */
  hiddenIds: string[];
  hiddenCount: number;
  hasOverflow: boolean;
};
