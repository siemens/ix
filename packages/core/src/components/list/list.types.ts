/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export type ListItemGap = 'none' | 'sm' | 'md' | 'lg';
export type ListDragBehavior = 'dynamic' | 'separator';

export type ListItemOrderChangeEvent = {
  item: HTMLIxListItemElement;
  oldIndex: number;
  newIndex: number;
};

export type ListItemTransferEvent = {
  item: HTMLIxListItemElement;
  fromList: HTMLIxListElement;
  toList: HTMLIxListElement;
  oldIndex: number;
  newIndex: number;
};
