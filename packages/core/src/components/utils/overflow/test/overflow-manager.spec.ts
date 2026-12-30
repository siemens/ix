/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OverflowManager,
  releaseOverflowElement,
  type OverflowItemElement,
  type OverflowLayout,
  type OverflowOptions,
} from '../overflow-manager';

const HIDDEN = 'data-ix-overflow-hidden';
const PROBING = 'data-ix-overflow-probing';
// Not the real tag, which the test setup registers as a component.
const ITEM_TAG = 'x-overflow-item';

class ResizeObserverMock implements ResizeObserver {
  static instances: ResizeObserverMock[] = [];

  readonly targets = new Set<Element>();
  observe = vi.fn((target: Element) => this.targets.add(target));
  unobserve = vi.fn((target: Element) => this.targets.delete(target));
  disconnect = vi.fn(() => this.targets.clear());

  constructor(private readonly callback: ResizeObserverCallback) {
    ResizeObserverMock.instances.push(this);
  }

  resize() {
    this.callback([], this);
  }
}

let frames = new Map<number, FrameRequestCallback>();
let frameId = 0;
let managers: OverflowManager[] = [];

function flushFrame() {
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach((callback) => callback(0));
}

function flushMutations() {
  return new Promise((resolve) => setTimeout(resolve));
}

function resize() {
  ResizeObserverMock.instances.forEach((observer) => observer.resize());
  flushFrame();
}

type Size = { width: number; height: number };

function mockSize(element: Element, size: Size) {
  element.getBoundingClientRect = () => {
    const hidden =
      element.hasAttribute(HIDDEN) || (element as HTMLElement).hidden;
    return (hidden ? { width: 0, height: 0 } : { ...size }) as DOMRect;
  };
}

function createElement(
  tag: string,
  width: number,
  height = 10,
  parent?: HTMLElement
) {
  const element = document.createElement(tag);
  const size = { width, height };
  mockSize(element, size);
  parent?.append(element);
  return Object.assign(element, { size });
}

function setup({
  width = 350,
  height = 10,
  itemCount = 5,
  withMenu = true,
  options = {},
  prepare,
  onBeforeApply,
}: {
  width?: number;
  height?: number;
  itemCount?: number;
  withMenu?: boolean;
  options?: Partial<OverflowOptions>;
  prepare?: (host: HTMLElement, menu: HTMLElement) => void;
  onBeforeApply?: () => void;
} = {}) {
  const host = createElement('div', width, height, document.body);
  const items = Array.from({ length: itemCount }, () =>
    createElement(ITEM_TAG, 100, 100, host)
  ) as unknown as (OverflowItemElement & { size: Size })[];
  const menu = createElement('div', 50, 50);
  menu.hidden = true;

  if (withMenu) {
    createElement('button', 50, 50, host).slot = 'overflow-menu';
  }
  prepare?.(host, menu);

  const onLayout = vi.fn<(layout: OverflowLayout) => void>();
  const manager = new OverflowManager({
    host,
    menu,
    itemSelector: ITEM_TAG,
    getOptions: () => ({
      orientation: 'horizontal',
      overflowDirection: 'end',
      minimumVisible: 0,
      ...options,
    }),
    onBeforeApply,
    onLayout,
  });
  managers.push(manager);
  manager.connect();

  const hidden = () =>
    items.flatMap((item, index) => (item.hasAttribute(HIDDEN) ? [index] : []));

  return { host, items, menu, manager, onLayout, hidden };
}

describe('OverflowManager', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(++frameId, callback);
      return frameId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  });

  afterEach(() => {
    managers.forEach((manager) => manager.disconnect());
    managers = [];
    frames = new Map();
    ResizeObserverMock.instances = [];
    document.body.replaceChildren();
    document.body.removeAttribute('data-ix-density');
    vi.unstubAllGlobals();
  });

  describe('applying the layout', () => {
    it('hides items which do not fit and shows the menu', () => {
      const { items, menu, onLayout, hidden } = setup();

      expect(hidden()).toEqual([3, 4]);
      expect(items[3].hasAttribute('inert')).toBe(true);
      expect(items[2].hasAttribute('inert')).toBe(false);
      expect(menu.hidden).toBe(false);
      expect(onLayout).toHaveBeenLastCalledWith({
        visibleItems: items.slice(0, 3),
        hiddenItems: items.slice(3),
        hasOverflow: true,
      });
    });

    it('reports the layout before anything changes', () => {
      const hiddenBefore: number[] = [];
      setup({
        onBeforeApply: () =>
          hiddenBefore.push(document.querySelectorAll(`[${HIDDEN}]`).length),
      });

      expect(hiddenBefore).toEqual([0]);
    });

    it('shows the items again when space grows', () => {
      const { host, items, menu, hidden } = setup();

      mockSize(host, { width: 500, height: 10 });
      resize();

      expect(hidden()).toEqual([]);
      expect(items[4].hasAttribute('inert')).toBe(false);
      expect(menu.hidden).toBe(true);
    });

    it('hides items without a menu and keeps the wrapper hidden', () => {
      const { menu, hidden } = setup({ withMenu: false });

      expect(hidden()).toEqual([3, 4]);
      expect(menu.hidden).toBe(true);
    });

    it('keeps the inert attribute of a consumer', () => {
      const { host, items } = setup({
        prepare: (host) => host.children[4].setAttribute('inert', ''),
      });

      mockSize(host, { width: 500, height: 10 });
      resize();

      expect(items[4].hasAttribute('inert')).toBe(true);
    });

    it('releases an element', () => {
      const { items } = setup();

      releaseOverflowElement(items[4]);

      expect(items[4].hasAttribute(HIDDEN)).toBe(false);
      expect(items[4].hasAttribute('inert')).toBe(false);
    });

    it('reads priority and pinned from the items', () => {
      const { items, hidden } = setup({
        prepare: (host) => {
          Object.assign(host.children[0], { priority: -1 });
          Object.assign(host.children[4], { pinned: true });
        },
      });

      expect(items[4].hasAttribute(HIDDEN)).toBe(false);
      expect(hidden()).toEqual([0, 3]);
    });
  });

  describe('measuring', () => {
    it('measures the height and the row gap when vertical', () => {
      const { hidden } = setup({
        width: 10,
        height: 360,
        options: { orientation: 'vertical' },
        prepare: (host) => (host.style.rowGap = '10px'),
      });

      expect(hidden()).toEqual([2, 3, 4]);
    });

    it('subtracts gaps and padding', () => {
      const { hidden } = setup({
        prepare: (host) => {
          host.style.columnGap = '10px';
          host.style.paddingLeft = '1px';
        },
      });

      expect(hidden()).toEqual([2, 3, 4]);
    });

    it('measures hidden items again', () => {
      const { items, hidden } = setup();

      items[3].size.width = 10;
      items[4].size.width = 10;
      mockSize(items[3], items[3].size);
      mockSize(items[4], items[4].size);
      resize();

      expect(hidden()).toEqual([]);
    });

    it('measures shrinkable elements at their natural size', () => {
      const { hidden } = setup({
        itemCount: 3,
        prepare: (host) => {
          const label = createElement('span', 0, 10, host);
          label.style.flexShrink = '1';
          label.getBoundingClientRect = () => {
            const width = label.hasAttribute(PROBING) ? 100 : 10;
            return { width } as DOMRect;
          };
        },
      });

      expect(hidden()).toEqual([2]);
      expect(document.querySelector(`[${PROBING}]`)).toBeNull();
    });

    it('leaves out elements hidden by a consumer', () => {
      const { onLayout, items } = setup({
        prepare: (host) =>
          ((host.children[0] as HTMLElement).style.display = 'none'),
      });

      expect(onLayout.mock.lastCall?.[0].visibleItems).toEqual(
        items.slice(1, 4)
      );
      expect(onLayout.mock.lastCall?.[0].hiddenItems).toEqual(items.slice(4));
    });

    it('ignores elements which are not part of the layout', () => {
      const { hidden } = setup({
        itemCount: 3,
        prepare: (host) => {
          createElement('span', 500, 10, host).style.position = 'absolute';
          createElement('span', 500, 10, host).slot = 'unknown';
        },
      });

      expect(hidden()).toEqual([]);
    });

    it('counts other elements, which always stay visible', () => {
      const { hidden } = setup({
        prepare: (host) => createElement('span', 100, 10, host),
      });

      expect(hidden()).toEqual([2, 3, 4]);
    });

    it('counts item margins in the horizontal item size', () => {
      const { hidden } = setup({
        prepare: (host) => {
          (host.children[0] as HTMLElement).style.marginLeft = '20px';
          (host.children[0] as HTMLElement).style.marginRight = '20px';
        },
      });

      expect(hidden()).toEqual([2, 3, 4]);
    });

    it('counts item margins in the vertical item size', () => {
      const { hidden } = setup({
        height: 300,
        options: { orientation: 'vertical' },
        prepare: (host) => {
          (host.children[0] as HTMLElement).style.marginTop = '50px';
          (host.children[0] as HTMLElement).style.marginBottom = '50px';
        },
      });

      expect(hidden()).toEqual([1, 2, 3, 4]);
    });

    it('compensates a scaled ancestor', () => {
      const { hidden } = setup({
        width: 175,
        prepare: (host, menu) => {
          Object.defineProperty(host, 'offsetWidth', { value: 350 });
          for (const child of Array.from(host.children)) {
            mockSize(child, { width: 50, height: 10 });
          }
          mockSize(menu, { width: 25, height: 10 });
        },
      });

      expect(hidden()).toEqual([3, 4]);
    });
  });

  describe('menu size', () => {
    it('keeps the largest size while the container does not change', () => {
      const { menu, hidden } = setup();

      mockSize(menu, { width: 100, height: 10 });
      resize();
      expect(hidden()).toEqual([2, 3, 4]);

      mockSize(menu, { width: 50, height: 10 });
      resize();
      expect(hidden()).toEqual([2, 3, 4]);
    });

    it.each(['container', 'recalculate'])(
      'forgets the size after a change of %s',
      async (change) => {
        const { host, menu, manager, hidden } = setup();

        mockSize(menu, { width: 100, height: 10 });
        resize();
        mockSize(menu, { width: 50, height: 10 });

        if (change === 'container') {
          mockSize(host, { width: 360, height: 10 });
          resize();
        } else {
          const done = manager.recalculate();
          flushFrame();
          await done;
        }

        expect(hidden()).toEqual([3, 4]);
      }
    );
  });

  describe('scheduling', () => {
    it('runs at most one pass per frame', () => {
      const { onLayout } = setup();
      onLayout.mockClear();

      ResizeObserverMock.instances[0].resize();
      ResizeObserverMock.instances[0].resize();
      expect(frames.size).toBe(1);
      flushFrame();

      expect(onLayout).toHaveBeenCalledTimes(1);
    });

    it('does not observe an element twice', () => {
      setup();
      const [observer] = ResizeObserverMock.instances;
      const calls = observer.observe.mock.calls.length;

      resize();

      expect(observer.observe).toHaveBeenCalledTimes(calls);
    });

    it('skips the pass while not rendered', async () => {
      const { host, manager, onLayout, hidden } = setup({ width: 0 });

      const done = manager.recalculate();
      flushFrame();
      await done;
      expect(onLayout).not.toHaveBeenCalled();

      mockSize(host, { width: 350, height: 10 });
      resize();
      expect(hidden()).toEqual([3, 4]);
    });

    it.each([
      [
        'an added element',
        (host: HTMLElement) => createElement('span', 1, 1, host),
      ],
      [
        'a change inside of a hidden item',
        (host: HTMLElement) => (host.children[4].textContent = 'New'),
      ],
      [
        'a changed density',
        () => document.body.setAttribute('data-ix-density', 'compact'),
      ],
    ])('runs again after %s', async (_, change) => {
      const { host } = setup();
      await flushMutations();
      flushFrame();

      change(host);
      await flushMutations();

      expect(frames.size).toBe(1);
    });

    it('does not run again because of its own changes', async () => {
      setup();
      resize();

      await flushMutations();

      expect(frames.size).toBe(0);
    });

    it('waits for components which did not render yet', async () => {
      let render!: () => void;
      const rendered = new Promise<void>((resolve) => (render = resolve));
      const { onLayout } = setup({
        prepare: (host) =>
          Object.assign(host.children[0], {
            componentOnReady: () => rendered,
          }),
      });
      expect(onLayout).not.toHaveBeenCalled();

      render();
      await flushMutations();

      expect(onLayout).toHaveBeenCalledTimes(1);
    });

    it('stops after disconnect', async () => {
      const { manager, onLayout } = setup();
      onLayout.mockClear();

      const done = manager.recalculate();
      manager.disconnect();
      await done;
      flushFrame();
      resize();

      expect(onLayout).not.toHaveBeenCalled();
      expect(ResizeObserverMock.instances[0].targets.size).toBe(0);
    });
  });
});
