/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import { describe, expect, it } from 'vitest';
import {
  computeOverflow,
  type OverflowCalculatorInput,
  type OverflowCalculatorItem,
} from '../overflow-calculator';

function createItems(
  ...items: (number | Partial<OverflowCalculatorItem>)[]
): OverflowCalculatorItem[] {
  return items.map((item, index) => ({
    index,
    size: 100,
    priority: 0,
    pinned: false,
    ...(typeof item === 'number' ? { size: item } : item),
  }));
}

function compute(input: Partial<OverflowCalculatorInput>) {
  return computeOverflow({
    availableSize: 1000,
    gap: 0,
    hasMenuSlot: true,
    menuSize: 50,
    overflowDirection: 'end',
    minimumVisible: 0,
    unmarkedCount: 0,
    unmarkedSize: 0,
    items: createItems(100, 100, 100, 100, 100),
    ...input,
  });
}

describe('computeOverflow', () => {
  describe('fitting', () => {
    it('hides nothing when all items fit without the menu', () => {
      expect(compute({ availableSize: 500 })).toEqual({
        visibleIndices: [0, 1, 2, 3, 4],
        hiddenIndices: [],
        hasOverflow: false,
      });
    });

    it('hides trailing items until the rest and the menu fit', () => {
      expect(compute({ availableSize: 350 })).toEqual({
        visibleIndices: [0, 1, 2],
        hiddenIndices: [3, 4],
        hasOverflow: true,
      });
    });

    it('reserves space for the menu only while something is hidden', () => {
      const items = createItems(100, 20);

      expect(compute({ items, availableSize: 120 }).hiddenIndices).toEqual([]);
      expect(compute({ items, availableSize: 119 }).hiddenIndices).toEqual([
        0, 1,
      ]);
    });

    it('keeps hiding when the menu is larger than the hidden item', () => {
      const items = createItems(100, 100, 10);

      expect(compute({ items, availableSize: 200 }).hiddenIndices).toEqual([
        1, 2,
      ]);
    });

    it('counts the gaps between items', () => {
      const items = createItems(100, 100, 100);
      const input = { items, gap: 10, hasMenuSlot: false };

      expect(compute({ ...input, availableSize: 320 }).hiddenIndices).toEqual(
        []
      );
      expect(compute({ ...input, availableSize: 319 }).hiddenIndices).toEqual([
        2,
      ]);
    });

    it('counts the gap in front of the menu', () => {
      const input = { gap: 10, items: createItems(100, 100, 100) };

      // 2 items, 1 menu and 2 gaps need 270
      expect(compute({ ...input, availableSize: 270 }).hiddenIndices).toEqual([
        2,
      ]);
      expect(compute({ ...input, availableSize: 269 }).hiddenIndices).toEqual([
        1, 2,
      ]);
    });

    it('counts the size and gaps of elements which can not be hidden', () => {
      const input = {
        items: createItems(100, 100),
        unmarkedCount: 1,
        unmarkedSize: 80,
        gap: 10,
        hasMenuSlot: false,
      };

      expect(compute({ ...input, availableSize: 300 }).hiddenIndices).toEqual(
        []
      );
      expect(compute({ ...input, availableSize: 299 }).hiddenIndices).toEqual([
        1,
      ]);
    });

    it('does not reserve space for a menu which is not provided', () => {
      expect(
        compute({ availableSize: 300, hasMenuSlot: false, gap: 0 })
      ).toEqual({
        visibleIndices: [0, 1, 2],
        hiddenIndices: [3, 4],
        hasOverflow: true,
      });
    });

    it('does not hide items because of fractional sizes', () => {
      const items = createItems(33.4, 33.4, 33.4);

      // 0.2 too wide
      expect(compute({ items, availableSize: 100 }).hiddenIndices).toEqual([]);
      // 0.6 too wide
      expect(
        compute({ items, availableSize: 99.6, hasMenuSlot: false })
          .hiddenIndices
      ).toEqual([2]);
    });

    it('handles an empty list', () => {
      expect(compute({ items: [], availableSize: 0 })).toEqual({
        visibleIndices: [],
        hiddenIndices: [],
        hasOverflow: false,
      });
    });
  });

  describe('priority and direction', () => {
    it('hides items of lower priority first', () => {
      // Save (pinned), Edit (1), Duplicate (0), Archive (2)
      const items = createItems(
        { pinned: true },
        { priority: 1 },
        { priority: 0 },
        { priority: 2 }
      );
      const hidden = (availableSize: number) =>
        compute({ items, availableSize }).hiddenIndices;

      expect(hidden(350)).toEqual([2]);
      expect(hidden(250)).toEqual([1, 2]);
      expect(hidden(150)).toEqual([1, 2, 3]);
      expect(hidden(0)).toEqual([1, 2, 3]);
    });

    it('hides leading items first with direction start', () => {
      expect(
        compute({ availableSize: 350, overflowDirection: 'start' })
          .hiddenIndices
      ).toEqual([0, 1]);
    });

    it('applies the priority before the direction', () => {
      const items = createItems({ priority: 1 }, {}, {});

      expect(
        compute({ items, availableSize: 250, overflowDirection: 'start' })
          .hiddenIndices
      ).toEqual([1]);
    });

    it.each([NaN, Infinity, -Infinity])(
      'treats a priority of %s as 0',
      (priority) => {
        const first = createItems({ priority }, {}, {});
        const last = createItems({}, {}, { priority });

        for (const items of [first, last]) {
          expect(compute({ items, availableSize: 250 }).hiddenIndices).toEqual([
            2,
          ]);
        }
      }
    );
  });

  describe('pinned items', () => {
    it('never hides a pinned item, whatever its priority', () => {
      const items = createItems({}, { pinned: true, priority: -1 });

      expect(compute({ items, availableSize: 0 }).hiddenIndices).toEqual([0]);
    });

    it('reports no overflow when nothing can be hidden', () => {
      const items = createItems({ pinned: true }, { pinned: true });

      expect(compute({ items, availableSize: 10 })).toEqual({
        visibleIndices: [0, 1],
        hiddenIndices: [],
        hasOverflow: false,
      });
    });
  });

  describe('minimum visible', () => {
    it('keeps the minimum number of items visible', () => {
      expect(
        compute({ availableSize: 0, minimumVisible: 2 }).visibleIndices
      ).toEqual([0, 1]);
    });

    it('counts pinned items towards the minimum', () => {
      const items = createItems({}, {}, { pinned: true });

      expect(
        compute({ items, availableSize: 0, minimumVisible: 2 }).visibleIndices
      ).toEqual([0, 2]);
    });

    it('does not count elements which can not be hidden', () => {
      expect(
        compute({
          availableSize: 0,
          minimumVisible: 1,
          unmarkedCount: 2,
          unmarkedSize: 200,
        }).visibleIndices
      ).toEqual([0]);
    });

    it.each([
      [-1, 0],
      [NaN, 0],
      [1.5, 2],
      [10, 5],
      [Infinity, 5],
    ])('keeps %s as %s visible items', (minimumVisible, expected) => {
      expect(
        compute({ availableSize: 0, minimumVisible }).visibleIndices
      ).toHaveLength(expected);
    });
  });

  it('returns indices in DOM order without changing the input', () => {
    const items = createItems(100, 100, 100, 100).reverse();
    const snapshot = structuredClone(items);

    expect(compute({ items, availableSize: 250 })).toEqual({
      visibleIndices: [0, 1],
      hiddenIndices: [2, 3],
      hasOverflow: true,
    });
    expect(items).toEqual(snapshot);
  });
});
