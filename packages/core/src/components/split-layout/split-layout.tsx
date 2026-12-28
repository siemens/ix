/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Component,
  Element,
  Host,
  Prop,
  State,
  forceUpdate,
  h,
} from '@stencil/core';
import type {
  SplitLayoutOrientation,
  SplitLayoutVariant,
} from './split-layout.types';

const MIN_SECTION_SIZE_PX = 48;
const KEYBOARD_STEP_PX = 16;
const PANE_TAG = 'IX-SPLIT-LAYOUT-PANE';
const PANE_ATTRIBUTES = [
  'size',
  'min-size',
  'max-size',
  'disable-resizing',
  'collapsible',
  'collapsed',
  'disable-scrolling',
];

type SectionConfig = {
  pane?: HTMLIxSplitLayoutPaneElement;
  size?: string;
  minSize?: string;
  maxSize?: string;
  resizable: boolean;
  collapsible: boolean;
  collapsed: boolean;
  scrollable: boolean;
};

/**
 * Splits the available space into resizable sections. Each child element is a section.
 * Use `ix-split-layout-pane` children to configure size, minimum and maximum size, resizing, collapsing and scrolling per section.
 * Sections are resized by dragging the splitter or by using the arrow keys while it is focused.
 * Collapsible panes are toggled by double-clicking the splitter or pressing Enter while it is focused.
 *
 * @since 6.2.0
 *
 * @slot - Sections of the split layout.
 */
@Component({
  tag: 'ix-split-layout',
  styleUrl: 'split-layout.scss',
  shadow: true,
})
export class SplitLayout {
  @Element() hostElement!: HTMLIxSplitLayoutElement;

  /**
   * Direction in which the sections are placed.
   * `horizontal` places sections side by side, `vertical` stacks them.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) orientation: SplitLayoutOrientation = 'horizontal';

  /**
   * Visual style of the splitter between sections.
   * `thumb` shows a drag handle, `line` shows a drag line.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) variant: SplitLayoutVariant = 'thumb';

  /**
   * ARIA label of the splitters
   *
   * @since 6.2.0
   */
  @Prop() ariaLabelSplitter: string = 'Resize section';

  @State() private sizes: number[] = [];
  @State() private resizingIndex?: number;

  private sectionElements: HTMLElement[] = [];
  private gutterElements: HTMLElement[] = [];
  private probeElement?: HTMLElement;
  private mutationObserver?: MutationObserver;
  private resizeObserver?: ResizeObserver;

  connectedCallback() {
    this.assignSections();
    this.mutationObserver = new MutationObserver((mutations) => {
      const childListChanged = mutations.some(
        (mutation) => mutation.type === 'childList'
      );
      if (childListChanged) {
        this.assignSections();
      }

      const paneChanged = mutations.some(
        (mutation) =>
          mutation.type === 'attributes' &&
          (mutation.target as Element).parentElement === this.hostElement
      );
      if (paneChanged) {
        forceUpdate(this);
      }
    });
    this.mutationObserver.observe(this.hostElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: PANE_ATTRIBUTES,
    });

    this.resizeObserver = new ResizeObserver(() => this.updateSplitterValues());
    this.resizeObserver.observe(this.hostElement);
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect();
    this.resizeObserver?.disconnect();
  }

  componentDidRender() {
    this.updateSplitterValues();
  }

  private assignSections() {
    const children = Array.from(this.hostElement.children) as HTMLElement[];
    children.forEach((child, index) => {
      const slotName = `section-${index}`;
      if (child.getAttribute('slot') !== slotName) {
        child.setAttribute('slot', slotName);
      }
    });

    if (children.length !== this.sizes.length) {
      this.sizes = children.map(() => 1);
    }
  }

  private get isHorizontal() {
    return this.orientation === 'horizontal';
  }

  private getSectionConfigs(): SectionConfig[] {
    const children = Array.from(this.hostElement.children) as HTMLElement[];
    const configs = this.sizes.map((_, index): SectionConfig => {
      const child = children[index];
      if (child?.tagName !== PANE_TAG) {
        return {
          resizable: true,
          collapsible: false,
          collapsed: false,
          scrollable: true,
        };
      }

      const pane = child as HTMLIxSplitLayoutPaneElement;
      return {
        pane,
        size: pane.size || undefined,
        minSize: pane.minSize || undefined,
        maxSize: pane.maxSize || undefined,
        resizable: !pane.disableResizing,
        collapsible: pane.collapsible ?? false,
        collapsed: pane.collapsed ?? false,
        scrollable: !pane.disableScrolling,
      };
    });

    const visible = configs.filter((config) => !config.collapsed);
    if (visible.length > 0 && visible.every((config) => config.size)) {
      console.warn(
        'ix-split-layout: keep at least one pane without a size, the last pane is used as flexible pane'
      );
      visible[visible.length - 1].size = undefined;
    }

    return configs;
  }

  private getContainerSizePx() {
    return this.isHorizontal
      ? this.hostElement.clientWidth
      : this.hostElement.clientHeight;
  }

  private resolveLengthPx(value?: string) {
    if (!value) {
      return undefined;
    }

    const length = value.trim();
    if (length.endsWith('%')) {
      return (parseFloat(length) * this.getContainerSizePx()) / 100;
    }

    if (/^-?\d*\.?\d+(px)?$/.test(length)) {
      return parseFloat(length);
    }

    if (!this.probeElement) {
      return undefined;
    }

    this.probeElement.style.width = length;
    const px = this.probeElement.getBoundingClientRect().width;
    this.probeElement.style.width = '';
    return Number.isFinite(px) ? px : undefined;
  }

  private getSectionSizePx(index: number) {
    const rect = this.sectionElements[index].getBoundingClientRect();
    return this.isHorizontal ? rect.width : rect.height;
  }

  private getPairSizesPx(index: number, configs: SectionConfig[]) {
    const [first, second] = [configs[index], configs[index + 1]];

    if (!first.size && !second.size) {
      // Derive the pair split from state, the DOM may not be re-rendered yet on repeated key presses
      const total =
        this.getSectionSizePx(index) + this.getSectionSizePx(index + 1);
      const ratio =
        this.sizes[index] / (this.sizes[index] + this.sizes[index + 1]);
      return [total * ratio, total * (1 - ratio)];
    }

    return [index, index + 1].map(
      (sectionIndex) =>
        this.resolveLengthPx(configs[sectionIndex].size) ??
        this.getSectionSizePx(sectionIndex)
    );
  }

  private isSplitterResizable(index: number, configs: SectionConfig[]) {
    const [first, second] = [configs[index], configs[index + 1]];
    return (
      first.resizable &&
      second.resizable &&
      !first.collapsed &&
      !second.collapsed
    );
  }

  private getCollapsibleIndex(index: number, configs: SectionConfig[]) {
    if (configs[index].collapsible) {
      return index;
    }
    if (configs[index + 1].collapsible) {
      return index + 1;
    }
    return undefined;
  }

  private formatSize(px: number, config: SectionConfig) {
    if (config.size?.trim().endsWith('%')) {
      const percent = (px / this.getContainerSizePx()) * 100;
      return `${Math.round(percent * 100) / 100}%`;
    }
    return `${Math.round(px * 100) / 100}px`;
  }

  private resizeSections(
    index: number,
    configs: SectionConfig[],
    startBefore: number,
    startAfter: number,
    deltaPx: number
  ) {
    const total = startBefore + startAfter;
    const [first, second] = [configs[index], configs[index + 1]];
    const minFirst = this.resolveLengthPx(first.minSize) ?? MIN_SECTION_SIZE_PX;
    const minSecond =
      this.resolveLengthPx(second.minSize) ?? MIN_SECTION_SIZE_PX;
    const maxFirst = this.resolveLengthPx(first.maxSize) ?? Infinity;
    const maxSecond = this.resolveLengthPx(second.maxSize) ?? Infinity;

    const lower = Math.max(minFirst, total - maxSecond);
    const upper = Math.min(maxFirst, total - minSecond);
    if (lower > upper) {
      return [startBefore, startAfter];
    }

    const before = Math.min(Math.max(startBefore + deltaPx, lower), upper);
    const after = total - before;

    if (!first.size && !second.size) {
      const grow = this.sizes[index] + this.sizes[index + 1];
      const sizes = [...this.sizes];
      sizes[index] = (grow * before) / total;
      sizes[index + 1] = (grow * after) / total;
      this.sizes = sizes;
    }

    [first, second].forEach((config, pairIndex) => {
      if (config.pane && config.size) {
        config.pane.size = this.formatSize(
          pairIndex === 0 ? before : after,
          config
        );
      }
    });
    forceUpdate(this);

    return [before, after];
  }

  private emitSizeChange(
    index: number,
    configs: SectionConfig[],
    pairSizes: number[]
  ) {
    [configs[index], configs[index + 1]].forEach((config, pairIndex) => {
      config.pane?.dispatchEvent(
        new CustomEvent<string>('sizeChange', {
          detail: config.size
            ? (config.pane.size ?? '')
            : this.formatSize(pairSizes[pairIndex], config),
          bubbles: true,
          composed: true,
        })
      );
    });
  }

  private toggleCollapse(index: number, configs: SectionConfig[]) {
    const collapsibleIndex = this.getCollapsibleIndex(index, configs);
    if (collapsibleIndex === undefined) {
      return;
    }

    const pane = configs[collapsibleIndex].pane;
    if (!pane) {
      return;
    }

    pane.collapsed = !pane.collapsed;
    forceUpdate(this);
    pane.dispatchEvent(
      new CustomEvent<boolean>('collapsedChange', {
        detail: pane.collapsed,
        bubbles: true,
        composed: true,
      })
    );
  }

  private onGutterPointerDown(event: PointerEvent, index: number) {
    const configs = this.getSectionConfigs();
    if (event.button !== 0 || !this.isSplitterResizable(index, configs)) {
      return;
    }

    event.preventDefault();
    const gutter = event.currentTarget as HTMLElement;
    gutter.setPointerCapture(event.pointerId);

    const startPos = this.isHorizontal ? event.clientX : event.clientY;
    const [startBefore, startAfter] = this.getPairSizesPx(index, configs);
    let pairSizes: number[] | undefined;
    this.resizingIndex = index;

    const onMove = (moveEvent: PointerEvent) => {
      const pos = this.isHorizontal ? moveEvent.clientX : moveEvent.clientY;
      pairSizes = this.resizeSections(
        index,
        configs,
        startBefore,
        startAfter,
        pos - startPos
      );
    };

    const onUp = (upEvent: PointerEvent) => {
      gutter.releasePointerCapture(upEvent.pointerId);
      gutter.removeEventListener('pointermove', onMove);
      gutter.removeEventListener('pointerup', onUp);
      gutter.removeEventListener('pointercancel', onUp);
      this.resizingIndex = undefined;
      if (pairSizes) {
        this.emitSizeChange(index, configs, pairSizes);
      }
    };

    gutter.addEventListener('pointermove', onMove);
    gutter.addEventListener('pointerup', onUp);
    gutter.addEventListener('pointercancel', onUp);
  }

  private onGutterKeyDown(event: KeyboardEvent, index: number) {
    const configs = this.getSectionConfigs();

    if (event.key === 'Enter') {
      if (this.getCollapsibleIndex(index, configs) !== undefined) {
        event.preventDefault();
        this.toggleCollapse(index, configs);
      }
      return;
    }

    const [decreaseKey, increaseKey] = this.isHorizontal
      ? ['ArrowLeft', 'ArrowRight']
      : ['ArrowUp', 'ArrowDown'];

    let delta = 0;
    if (event.key === increaseKey) delta = KEYBOARD_STEP_PX;
    if (event.key === decreaseKey) delta = -KEYBOARD_STEP_PX;
    if (!delta || !this.isSplitterResizable(index, configs)) return;

    event.preventDefault();
    const [before, after] = this.getPairSizesPx(index, configs);
    const pairSizes = this.resizeSections(index, configs, before, after, delta);
    this.emitSizeChange(index, configs, pairSizes);
  }

  private onGutterDoubleClick(index: number) {
    this.toggleCollapse(index, this.getSectionConfigs());
  }

  private updateSplitterValues() {
    this.gutterElements.forEach((gutter, index) => {
      if (!gutter || !this.sectionElements[index + 1]) {
        return;
      }

      if (!gutter.hasAttribute('tabindex')) {
        gutter.removeAttribute('aria-valuenow');
        return;
      }

      const before = this.getSectionSizePx(index);
      const after = this.getSectionSizePx(index + 1);
      const total = before + after;
      const value = total > 0 ? Math.round((before / total) * 100) : 50;
      gutter.setAttribute('aria-valuenow', `${value}`);
    });
  }

  private getSectionStyle(size: number, config: SectionConfig) {
    const [minProperty, maxProperty] = this.isHorizontal
      ? ['minWidth', 'maxWidth']
      : ['minHeight', 'maxHeight'];

    return {
      flex: config.size ? `0 1 ${config.size}` : `${size} 1 0`,
      [minProperty]: config.minSize,
      [maxProperty]: config.maxSize,
    };
  }

  render() {
    const configs = this.getSectionConfigs();
    const sections: any[] = [];
    this.gutterElements.length = Math.max(this.sizes.length - 1, 0);

    this.sizes.forEach((size, index) => {
      const config = configs[index];

      if (index > 0) {
        const gutterIndex = index - 1;
        const resizable = this.isSplitterResizable(gutterIndex, configs);
        const interactive =
          resizable ||
          this.getCollapsibleIndex(gutterIndex, configs) !== undefined;

        sections.push(
          <div
            key={`gutter-${gutterIndex}`}
            class={{
              gutter: true,
              [`gutter-${this.variant}`]: true,
              resizing: this.resizingIndex === gutterIndex,
              'not-resizable': !resizable,
            }}
            role="separator"
            tabIndex={interactive ? 0 : undefined}
            aria-orientation={this.isHorizontal ? 'vertical' : 'horizontal'}
            aria-label={interactive ? this.ariaLabelSplitter : undefined}
            aria-controls={interactive ? `section-${gutterIndex}` : undefined}
            aria-valuemin={interactive ? 0 : undefined}
            aria-valuemax={interactive ? 100 : undefined}
            onPointerDown={(event) =>
              this.onGutterPointerDown(event, gutterIndex)
            }
            onKeyDown={(event) => this.onGutterKeyDown(event, gutterIndex)}
            onDblClick={() => this.onGutterDoubleClick(gutterIndex)}
            ref={(el) => {
              if (el) this.gutterElements[gutterIndex] = el;
            }}
          >
            <div class="gutter-indicator"></div>
          </div>
        );
      }

      sections.push(
        <div
          key={`section-${index}`}
          id={`section-${index}`}
          class={{
            section: true,
            collapsed: config.collapsed,
            'not-scrollable': !config.scrollable,
          }}
          style={this.getSectionStyle(size, config)}
          ref={(el) => {
            if (el) this.sectionElements[index] = el;
          }}
        >
          <slot name={`section-${index}`}></slot>
        </div>
      );
    });

    return (
      <Host
        class={{
          horizontal: this.isHorizontal,
          vertical: !this.isHorizontal,
          resizing: this.resizingIndex !== undefined,
        }}
      >
        <div
          class="probe"
          aria-hidden="true"
          ref={(el) => (this.probeElement = el)}
        ></div>
        {sections}
      </Host>
    );
  }
}
