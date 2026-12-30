/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { waitForComponentReady } from '../component-ready';
import { requestAnimationFrameNoNgZone } from '../requestAnimationFrame';
import { computeOverflow } from './overflow-calculator';

const HIDDEN_ATTRIBUTE = 'data-ix-overflow-hidden';
const PROBING_ATTRIBUTE = 'data-ix-overflow-probing';
export const MENU_SLOT = 'overflow-menu';

export type OverflowItemElement = HTMLElement & {
  priority?: number;
  pinned?: boolean;
};

export type OverflowOptions = {
  orientation: 'horizontal' | 'vertical';
  overflowDirection: 'end' | 'start';
  minimumVisible: number;
};

export type OverflowLayout = {
  visibleItems: OverflowItemElement[];
  hiddenItems: OverflowItemElement[];
  hasOverflow: boolean;
};

export type OverflowManagerConfig = {
  host: HTMLElement;
  // Wrapper of the menu slot. The manager owns its `hidden` property.
  menu: HTMLElement;
  itemSelector: string;
  getOptions: () => OverflowOptions;
  onBeforeApply?: (layout: OverflowLayout) => void;
  onLayout: (layout: OverflowLayout) => void;
};

type MenuReservation = {
  availableSize: number;
  revision: number;
  items: OverflowItemElement[];
  size: number;
};

// Remembers who was made inert here, to never remove the `inert` of a consumer.
const inertElements = new WeakSet<Element>();

function hideElement(element: Element) {
  element.toggleAttribute(HIDDEN_ATTRIBUTE, true);

  if (!element.hasAttribute('inert')) {
    element.setAttribute('inert', '');
    inertElements.add(element);
  }
}

export function isOverflowHidden(element: Element) {
  return element.hasAttribute(HIDDEN_ATTRIBUTE);
}

export function releaseOverflowElement(element: Element) {
  element.removeAttribute(HIDDEN_ATTRIBUTE);

  if (inertElements.delete(element)) {
    element.removeAttribute('inert');
  }
}

export class OverflowManager {
  private resizeObserver?: ResizeObserver;
  private contentObserver?: MutationObserver;
  private densityObserver?: MutationObserver;
  private observedElements = new Set<Element>();

  private connected = false;
  private ready = false;
  private frame?: ReturnType<typeof requestAnimationFrameNoNgZone>;
  // Changes on every disconnect, so that outdated callbacks do nothing.
  private generation = 0;
  // Changes whenever sizes can differ for the same content and container.
  private revision = 0;
  private menuReservation?: MenuReservation;
  private recalculations: (() => void)[] = [];

  constructor(private readonly config: OverflowManagerConfig) {}

  connect() {
    const view = this.config.host.ownerDocument.defaultView;

    if (this.connected || !view?.ResizeObserver || !view.MutationObserver) {
      return;
    }

    this.connected = true;
    this.resizeObserver = new view.ResizeObserver(this.schedule);
    this.contentObserver = new view.MutationObserver(this.schedule);
    this.densityObserver = new view.MutationObserver(this.invalidate);

    this.observeDensity();
    this.observeElements(this.getChildren());
    this.waitForFonts();
    this.runFirstPass();
  }

  disconnect() {
    this.connected = false;
    this.ready = false;
    this.generation++;
    this.menuReservation = undefined;
    this.cancelFrame();

    this.resizeObserver?.disconnect();
    this.contentObserver?.disconnect();
    this.densityObserver?.disconnect();
    this.observedElements.clear();

    this.resolveRecalculations();
  }

  readonly schedule = () => {
    if (!this.ready || this.frame !== undefined) {
      return;
    }

    const generation = this.generation;
    this.frame = requestAnimationFrameNoNgZone(() => {
      if (generation === this.generation) {
        this.frame = undefined;
        this.run();
      }
    });
  };

  recalculate(): Promise<void> {
    if (!this.connected) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      this.recalculations.push(resolve);
      // A layout option can change while a regular resize pass is already
      // pending. Replace that pass so the option change is measured with the
      // reflected CSS and without stale one-frame layout state.
      this.cancelFrame();
      this.invalidate();
    });
  }

  private readonly invalidate = () => {
    this.revision++;
    this.schedule();
  };

  private cancelFrame() {
    if (this.frame === undefined) {
      return;
    }

    if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.frame as number);
    } else {
      clearTimeout(this.frame);
    }

    this.frame = undefined;
  }

  private getChildren() {
    return Array.from(this.config.host.children) as HTMLElement[];
  }

  private runFirstPass() {
    const generation = this.generation;
    const pending = this.getChildren()
      .flatMap((child) =>
        child.matches(this.config.itemSelector)
          ? [child, ...(Array.from(child.children) as HTMLElement[])]
          : [child]
      )
      .filter(
        (element) =>
          'componentOnReady' in element &&
          !element.classList.contains('hydrated')
      );

    const start = () => {
      if (generation === this.generation) {
        this.ready = true;
        this.run();
      }
    };

    if (pending.length === 0) {
      start();
    } else {
      Promise.all(pending.map(waitForComponentReady)).then(start);
    }
  }

  private waitForFonts() {
    const fonts = this.config.host.ownerDocument.fonts;

    if (fonts?.status !== 'loading') {
      return;
    }

    const generation = this.generation;
    fonts.ready.then(() => {
      if (generation === this.generation) {
        this.invalidate();
      }
    });
  }

  private observeDensity() {
    const { documentElement, body } = this.config.host.ownerDocument;
    const targets = new Set<Element>([documentElement, body]);

    let element: Element | undefined = this.config.host;
    while (element) {
      targets.add(element);
      element =
        element.assignedSlot ??
        element.parentElement ??
        (element.getRootNode() as Partial<ShadowRoot>).host;
    }

    for (const target of targets) {
      this.densityObserver?.observe(target, {
        attributeFilter: ['data-ix-density', 'data-ix-sizing'],
      });
    }
  }

  private observeElements(children: HTMLElement[]) {
    const { host, menu } = this.config;
    const elements = new Set<Element>([host, menu, ...children]);

    // Observing an element again would report it again and never settle.
    for (const element of this.observedElements) {
      if (!elements.has(element)) {
        this.resizeObserver?.unobserve(element);
      }
    }
    for (const element of elements) {
      if (!this.observedElements.has(element)) {
        this.resizeObserver?.observe(element);
      }
    }
    this.observedElements = elements;

    // Also drops the records of our own changes.
    this.contentObserver?.disconnect();
    this.contentObserver?.observe(host, { childList: true });

    for (const child of children) {
      // A hidden element does not resize, so its content has to be watched.
      this.contentObserver?.observe(
        child,
        child.hasAttribute(HIDDEN_ATTRIBUTE)
          ? {
              subtree: true,
              childList: true,
              attributes: true,
              characterData: true,
            }
          : { attributeFilter: ['hidden', 'slot'] }
      );
    }
  }

  private run() {
    const children = this.getChildren();
    const layout = this.computeLayout(children);

    if (layout) {
      this.config.onBeforeApply?.(layout);
      this.apply(children, layout);
    }

    this.observeElements(children);

    if (layout) {
      this.config.onLayout(layout);
    }

    this.resolveRecalculations();
  }

  private resolveRecalculations() {
    this.recalculations.splice(0).forEach((resolve) => resolve());
  }

  private apply(children: HTMLElement[], layout: OverflowLayout) {
    const { menu, itemSelector } = this.config;
    const hidden = new Set<Element>(layout.hiddenItems);
    const hasMenu = children.some((child) => child.slot === MENU_SLOT);

    // The menu appears first, so that it can take over the focus.
    menu.hidden = !(hasMenu && layout.hasOverflow);

    for (const child of children) {
      if (hidden.has(child)) {
        hideElement(child);
      } else if (child.matches(itemSelector)) {
        releaseOverflowElement(child);
      }
    }
  }

  private computeLayout(children: HTMLElement[]): OverflowLayout | undefined {
    const { host, menu, itemSelector, getOptions } = this.config;
    const view = host.ownerDocument.defaultView;

    if (!view) {
      return;
    }

    const { orientation, overflowDirection, minimumVisible } = getOptions();
    const horizontal = orientation !== 'vertical';
    const dimension = horizontal ? 'width' : 'height';
    const style = view.getComputedStyle(host);

    const hostSize = host.getBoundingClientRect()[dimension];
    const offsetSize = horizontal ? host.offsetWidth : host.offsetHeight;
    // Rects are affected by transforms of ancestors, computed styles are not.
    const scale =
      offsetSize && Math.abs(hostSize - offsetSize) >= 1
        ? hostSize / offsetSize
        : 1;

    const sides = horizontal ? ['left', 'right'] : ['top', 'bottom'];
    const inset = sides
      .flatMap((side) => [`padding-${side}`, `border-${side}-width`])
      .reduce(
        (sum, name) => sum + (parseFloat(style.getPropertyValue(name)) || 0),
        0
      );
    const availableSize = hostSize / scale - inset;

    // The host is not rendered, for example inside of an inactive tab.
    if (!(availableSize > 0)) {
      return;
    }

    const content = children.filter((child) => !child.slot);
    // A squeezed element would report less space than it needs.
    const shrinkable = content.filter(
      (child) => Number(view.getComputedStyle(child).flexShrink) > 0
    );
    const hidden = content.filter((child) =>
      child.hasAttribute(HIDDEN_ATTRIBUTE)
    );
    const menuHidden = menu.hidden;

    const isRendered = (element: Element) => {
      const { display, position } = view.getComputedStyle(element);
      return (
        display !== 'none' && position !== 'absolute' && position !== 'fixed'
      );
    };
    const getSize = (element: Element) =>
      element.getBoundingClientRect()[dimension] / scale;
    const getItemSize = (element: HTMLElement) => {
      const itemSize = getSize(element);
      const itemStyle = view.getComputedStyle(element);
      const margins = horizontal
        ? [itemStyle.marginLeft, itemStyle.marginRight]
        : [itemStyle.marginTop, itemStyle.marginBottom];

      return (
        itemSize +
        margins.reduce(
          (sum, margin) => sum + (parseFloat(margin) || 0) / scale,
          0
        )
      );
    };

    const items: OverflowItemElement[] = [];
    const itemSizes: number[] = [];
    let unmarkedCount = 0;
    let unmarkedSize = 0;
    let menuSize = 0;

    // Everything is shown, measured and restored before the browser paints.
    menu.hidden = false;
    hidden.forEach((child) => releaseOverflowElement(child));
    shrinkable.forEach((child) => child.setAttribute(PROBING_ATTRIBUTE, ''));

    try {
      for (const child of content) {
        if (!isRendered(child)) {
          continue;
        }

        if (child.matches(itemSelector)) {
          items.push(child);
          itemSizes.push(getItemSize(child));
        } else {
          unmarkedCount++;
          unmarkedSize += getSize(child);
        }
      }

      menuSize = getSize(menu);
    } finally {
      shrinkable.forEach((child) => child.removeAttribute(PROBING_ATTRIBUTE));
      hidden.forEach((child) => hideElement(child));
      menu.hidden = menuHidden;
    }

    const hasMenuSlot = children.some(
      (child) => child.slot === MENU_SLOT && isRendered(child)
    );
    const gap = parseFloat(horizontal ? style.columnGap : style.rowGap) || 0;

    const { hiddenIndices, visibleIndices, hasOverflow } = computeOverflow({
      availableSize,
      gap,
      hasMenuSlot,
      menuSize: this.reserveMenuSize(menuSize, availableSize, items),
      overflowDirection,
      minimumVisible,
      unmarkedCount,
      unmarkedSize,
      items: items.map((item, index) => ({
        index,
        size: itemSizes[index],
        priority: item.priority ?? 0,
        pinned: !!item.pinned,
      })),
    });

    if (!hasOverflow) {
      this.menuReservation = undefined;
    }

    return {
      visibleItems: visibleIndices.map((index) => items[index]),
      hiddenItems: hiddenIndices.map((index) => items[index]),
      hasOverflow,
    };
  }

  // A label like "+9 items" grows with the number of hidden items. Keeping the
  // largest size prevents the menu and the items from toggling each other.
  private reserveMenuSize(
    size: number,
    availableSize: number,
    items: OverflowItemElement[]
  ) {
    const previous = this.menuReservation;
    const unchanged =
      previous &&
      previous.revision === this.revision &&
      Math.abs(previous.availableSize - availableSize) < 0.5 &&
      previous.items.length === items.length &&
      previous.items.every((item, index) => item === items[index]);

    this.menuReservation = {
      availableSize,
      revision: this.revision,
      items,
      size: unchanged ? Math.max(previous.size, size) : size,
    };

    return this.menuReservation.size;
  }
}
