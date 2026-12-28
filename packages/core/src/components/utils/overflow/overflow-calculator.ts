/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Keeps rounding errors of fractional sizes from hiding an item.
const FIT_TOLERANCE_PX = 0.5;

export type OverflowCalculatorItem = {
  index: number;
  size: number;
  priority: number;
  pinned: boolean;
};

export type OverflowCalculatorInput = {
  availableSize: number;
  gap: number;
  hasMenuSlot: boolean;
  menuSize: number;
  overflowDirection: 'end' | 'start';
  minimumVisible: number;
  // Elements which are not items and therefore never hide.
  unmarkedCount: number;
  unmarkedSize: number;
  items: readonly OverflowCalculatorItem[];
};

export type OverflowCalculatorResult = {
  visibleIndices: number[];
  hiddenIndices: number[];
  hasOverflow: boolean;
};

function getPriority({ priority }: OverflowCalculatorItem) {
  return Number.isFinite(priority) ? priority : 0;
}

function getMinimumVisible(minimumVisible: number, itemCount: number) {
  if (Number.isNaN(minimumVisible)) {
    return 0;
  }

  return Math.min(Math.max(Math.ceil(minimumVisible), 0), itemCount);
}

function getHideOrder(
  items: readonly OverflowCalculatorItem[],
  overflowDirection: OverflowCalculatorInput['overflowDirection']
) {
  const direction = overflowDirection === 'start' ? 1 : -1;

  return items
    .filter((item) => !item.pinned)
    .sort(
      (a, b) =>
        getPriority(a) - getPriority(b) || (a.index - b.index) * direction
    );
}

export function computeOverflow({
  availableSize,
  gap,
  hasMenuSlot,
  menuSize,
  overflowDirection,
  minimumVisible,
  unmarkedCount,
  unmarkedSize,
  items,
}: OverflowCalculatorInput): OverflowCalculatorResult {
  const visibleItems = new Set(items);

  const fits = () => {
    const menuCount = hasMenuSlot && visibleItems.size < items.length ? 1 : 0;
    const elementCount = unmarkedCount + visibleItems.size + menuCount;

    let totalSize =
      unmarkedSize + menuCount * menuSize + Math.max(0, elementCount - 1) * gap;

    for (const item of visibleItems) {
      totalSize += item.size;
    }

    return totalSize <= availableSize + FIT_TOLERANCE_PX;
  };

  const minimum = getMinimumVisible(minimumVisible, items.length);

  for (const item of getHideOrder(items, overflowDirection)) {
    if (visibleItems.size <= minimum || fits()) {
      break;
    }

    visibleItems.delete(item);
  }

  const visibleIndices: number[] = [];
  const hiddenIndices: number[] = [];

  for (const item of [...items].sort((a, b) => a.index - b.index)) {
    const indices = visibleItems.has(item) ? visibleIndices : hiddenIndices;
    indices.push(item.index);
  }

  return {
    visibleIndices,
    hiddenIndices,
    hasOverflow: hiddenIndices.length > 0,
  };
}
