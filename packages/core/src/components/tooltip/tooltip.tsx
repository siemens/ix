/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  arrow,
  autoUpdate,
  computePosition,
  ComputePositionReturn,
  flip,
  hide,
  offset,
  shift,
} from '@floating-ui/dom';
import {
  Component,
  Element,
  h,
  Host,
  Method,
  Mixin,
  Prop,
  State,
} from '@stencil/core';
import { waitForComponentReady } from '../utils/component-ready';
import { resolveSelector } from '../utils/find-element';
import { DefaultMixins } from '../utils/internal/component';
import { ComponentIdMixin } from '../utils/internal/mixins/id.mixin';
import { makeRef } from '../utils/make-ref';
import { getSlottedElements } from '../utils/shadow-dom';
import { addDisposableEventListenerAsArray } from '../utils/disposable-event-listener';
import { ElementReference } from '../utils/element-reference';

type ArrowPosition = {
  top?: string;
  left?: string;
  right?: string;
  bottom?: string;
};

const ARROW_OFFSET = -6;
const DEFAULT_HIDE_DELAY = 50;
const INTERACTIVE_HIDE_DELAY = 150;

const numberToPixel = (value?: number | null) =>
  value !== null ? `${value}px` : '';

let tooltipInstance = 0;

type AnchorWithDescribedByElements = Element & {
  ariaDescribedByElements?: Element[] | null;
};

type DescribedAnchor = {
  target: Element;
  id: string;
  via: 'id' | 'elements';
};

// These forward host ARIA attributes to an inner button or link
// These forward host ARIA attributes to an inner button or link
const ARIA_FORWARDING_ANCHORS = [
  'ix-button',
  'ix-icon-button',
  'ix-toggle-button',
];

/**
 * Small overlay that shows contextual information when hovering or focusing an element.
 *
 * @documentation https://ix.siemens.io/docs/components/tooltip/guide.md
 * @figma-main-component-id 160982:16759
 * @slot title-icon - Icon displayed next to the tooltip title. The icon will be displayed as 16x16px.
 * @slot title-content - Content of tooltip title
 *
 * @slot - Tooltip content.
 */
@Component({
  tag: 'ix-tooltip',
  styleUrl: 'tooltip.scss',
  shadow: true,
})
export class Tooltip extends Mixin(...DefaultMixins, ComponentIdMixin) {
  /**
   * CSS selector for hover trigger element e.g. `for="[data-my-custom-select]"`
   */
  @Prop() for?: ElementReference | ElementReference[];

  /**
   * Title of the tooltip
   */
  @Prop() titleContent?: string;

  /**
   * Define if the user can access the tooltip via mouse.
   */
  @Prop() interactive = false;

  /**
   * Initial placement of the tooltip.
   * If the selected placement doesn't have enough space, the tooltip will be repositioned to another location.
   */
  @Prop() placement: 'top' | 'right' | 'bottom' | 'left' = 'top';

  /**
   * Delay in milliseconds before the tooltip is shown.
   *
   * @since 6.0.0
   */
  @Prop() showDelay = 0;

  /**
   * Delay in milliseconds before the tooltip is hidden.
   * Defaults to 50 ms, or 150 ms for interactive tooltips,
   * so the user has time to move the pointer into the tooltip.
   * For interactive tooltips, avoid very short delays, otherwise the tooltip
   * closes before the pointer reaches it.
   *
   * @since 6.0.0
   */
  @Prop() hideDelay?: number;

  /** @internal */
  @Prop() animationFrame = false;

  @Element() override hostElement!: HTMLIxTooltipElement;

  @State() private visible = false;

  private hideTooltipTimeout?: NodeJS.Timeout;
  private showTooltipTimeout?: NodeJS.Timeout;
  private visibleFor?: Element;

  private disposeAutoUpdate?: () => void;
  private disposeTriggerListener?: () => void;
  private disposeTooltipListener?: () => void;
  private disposeDomChangeListener?: () => void;

  private hasDisconnected = false;
  private syncRun = 0;
  private registerRun = 0;
  private readonly describedAnchors = new Map<Element, DescribedAnchor>();
  private readonly innerObservers = new Map<Element, MutationObserver>();

  private readonly instance = tooltipInstance++;

  private readonly dialogRef = makeRef<HTMLDialogElement>();

  private get arrowElement(): HTMLElement | null {
    return this.hostElement.shadowRoot?.querySelector('.arrow') ?? null;
  }

  private isDialogUsable(
    dialog?: HTMLDialogElement | null
  ): dialog is HTMLDialogElement {
    return Boolean(
      dialog && this.hostElement.isConnected && dialog.isConnected
    );
  }

  private invokePopover(
    dialog: HTMLDialogElement,
    method: 'showPopover' | 'hidePopover'
  ) {
    const action = dialog[method];
    if (typeof action === 'function') {
      action.call(dialog);
    }
  }

  /** @internal */
  @Method()
  async showTooltip(anchorElement: Element) {
    if (this.visibleFor === anchorElement) {
      this.clearTimeouts();
      return;
    }

    // Keep a pending hide for the previous anchor so the tooltip does not
    // linger there while the show delay for the new anchor runs
    this.clearShowTimeout();

    const dialog = await this.dialogRef.waitForCurrent();

    this.showTooltipTimeout = setTimeout(() => {
      if (!this.isDialogUsable(dialog)) {
        return;
      }
      const wasVisible = this.visible;
      this.setAnchorElement(anchorElement);
      if (!wasVisible) {
        this.invokePopover(dialog, 'showPopover');
      }
      this.applyTooltipPosition(anchorElement, dialog);
      this.registerTooltipListener(dialog);
    }, this.showDelay);
  }

  /** @internal */
  @Method()
  async hideTooltip(
    hideDelay: number = this.hideDelay ??
      (this.interactive ? INTERACTIVE_HIDE_DELAY : DEFAULT_HIDE_DELAY)
  ) {
    this.clearTimeouts();

    if (this.hideTooltipTimeout || !this.visible) {
      return;
    }

    const anchorElement = this.visibleFor;
    const dialog = await this.dialogRef.waitForCurrent();

    this.hideTooltipTimeout = setTimeout(() => {
      this.hideTooltipTimeout = undefined;
      if (this.visibleFor !== anchorElement) {
        return;
      }
      const wasVisible = this.visible;
      this.disposeAutoUpdate?.();
      this.disposeTooltipListener?.();
      this.setAnchorElement();
      if (wasVisible && this.isDialogUsable(dialog)) {
        this.invokePopover(dialog, 'hidePopover');
      }
    }, hideDelay);
  }

  private setAnchorElement(anchorElement?: Element) {
    if (!anchorElement) {
      this.visibleFor = undefined;
      this.visible = false;
    } else {
      this.visibleFor = anchorElement;
      this.visible = true;
    }
  }

  private computeArrowPosition({
    placement,
    middlewareData,
  }: ComputePositionReturn): ArrowPosition | undefined {
    const arrow = middlewareData.arrow;

    if (!arrow) {
      return undefined;
    }

    let { x, y } = arrow;
    const resetPosition = {
      top: 'unset',
      right: 'unset',
      bottom: 'unset',
      left: 'unset',
    };

    if (placement.startsWith('top')) {
      return {
        ...resetPosition,
        left: numberToPixel(x),
        bottom: numberToPixel(ARROW_OFFSET),
      };
    }

    if (placement.startsWith('right')) {
      return {
        ...resetPosition,
        left: numberToPixel(ARROW_OFFSET),
        top: numberToPixel(y),
      };
    }

    if (placement.startsWith('bottom')) {
      return {
        ...resetPosition,
        left: numberToPixel(x),
        top: numberToPixel(ARROW_OFFSET),
      };
    }

    if (placement.startsWith('left')) {
      return {
        ...resetPosition,
        right: numberToPixel(ARROW_OFFSET),
        top: numberToPixel(y),
      };
    }
  }

  private async computeTooltipPosition(
    target: Element,
    dialog: HTMLDialogElement
  ): Promise<ComputePositionReturn> {
    const arrowElement = this.arrowElement;
    return computePosition(target, dialog, {
      strategy: 'fixed',
      placement: this.placement,
      middleware: [
        shift(),
        offset(12),
        ...(arrowElement ? [arrow({ element: arrowElement })] : []),
        flip({
          fallbackStrategy: 'initialPlacement',
          fallbackAxisSideDirection: 'end',
          padding: 10,
        }),
        hide(),
      ],
    });
  }

  private applyTooltipArrowPosition(computeResponse: ComputePositionReturn) {
    const arrowElement = this.arrowElement;
    if (!arrowElement) {
      return;
    }
    const arrowPosition = this.computeArrowPosition(computeResponse);
    Object.assign(arrowElement.style, arrowPosition);
  }

  private async applyTooltipPosition(
    target: Element,
    dialog: HTMLDialogElement
  ): Promise<ComputePositionReturn | undefined> {
    if (!target) {
      return;
    }

    return new Promise<ComputePositionReturn>((resolve) => {
      this.disposeAutoUpdate?.();

      this.disposeAutoUpdate = autoUpdate(
        target,
        dialog,
        async () => {
          if (!this.isDialogUsable(dialog)) {
            this.disposeAutoUpdate?.();
            return;
          }

          const computeResponse = await this.computeTooltipPosition(
            target,
            dialog
          );

          if (!this.isDialogUsable(dialog)) {
            this.disposeAutoUpdate?.();
            return;
          }

          const isHidden = computeResponse.middlewareData.hide?.referenceHidden;

          if (isHidden) {
            this.hideTooltip(0);
            resolve(computeResponse);
          }

          if (computeResponse.middlewareData.arrow) {
            this.applyTooltipArrowPosition(computeResponse);
          }

          const { x, y } = computeResponse;
          Object.assign(dialog.style, {
            left: numberToPixel(x),
            top: numberToPixel(y),
          });

          resolve(computeResponse);
        },
        {
          ancestorResize: true,
          ancestorScroll: true,
          elementResize: true,
          animationFrame: this.animationFrame,
        }
      );
    });
  }

  private async queryAnchorElements(): Promise<HTMLElement[] | undefined> {
    if (this.for) {
      if (Array.isArray(this.for)) {
        return this.resolveElements(this.for);
      } else {
        return this.resolveElements([this.for]);
      }
    }
  }

  private async resolveElements(
    references: ElementReference[]
  ): Promise<HTMLElement[]> {
    const elements: HTMLElement[] = [];

    await Promise.all(
      references.map(async (reference) => {
        if (typeof reference === 'string') {
          const resolvedElements = await resolveSelector(
            reference,
            this.hostElement
          );

          if (resolvedElements) {
            elements.push(...resolvedElements);
          }
        } else if (reference instanceof HTMLElement) {
          elements.push(reference);
        } else if (reference instanceof Promise) {
          elements.push(await reference);
        }
      })
    );

    return elements;
  }

  private async registerTriggerListener() {
    this.disposeTriggerListener?.();
    const registerRun = ++this.registerRun;

    const triggerElementList = await this.queryAnchorElements();

    if (registerRun !== this.registerRun) {
      return;
    }

    if (!triggerElementList) {
      this.syncAnchorDescriptions([]);
      return;
    }

    this.syncAnchorDescriptions(triggerElementList);

    const listeners: {
      element: Element | Window | Document;
      eventType: string;
      callback: EventListenerOrEventListenerObject;
    }[] = [];

    triggerElementList.forEach((element) => {
      listeners.push(
        ...[
          {
            element: element,
            eventType: 'mouseenter',
            callback: () => {
              this.showTooltip(element);
            },
          },
          {
            element: element,
            eventType: 'mouseleave',
            callback: () => {
              this.hideTooltip();
            },
          },
          {
            element: element,
            eventType: 'focusin',
            callback: () => {
              this.showTooltip(element);
            },
          },
          {
            element: element,
            eventType: 'focusout',
            callback: () => {
              this.hideTooltip();
            },
          },
        ]
      );
    });

    this.disposeTriggerListener = addDisposableEventListenerAsArray(listeners);
  }

  // Links stay in place while the tooltip is closed: the inert host keeps it
  // out of the accessibility tree, but its text still describes the anchor
  private async syncAnchorDescriptions(anchors: Element[]) {
    const run = ++this.syncRun;

    for (const anchor of new Set([
      ...this.describedAnchors.keys(),
      ...this.innerObservers.keys(),
    ])) {
      if (!anchors.includes(anchor)) {
        this.unlinkAnchorDescription(anchor);
      }
    }

    const targets = await Promise.all(
      anchors.map((anchor) => this.getDescribeTarget(anchor))
    );
    if (run !== this.syncRun || !this.hostElement.isConnected) {
      return;
    }

    anchors.forEach((anchor, index) => {
      this.linkAnchorDescription(anchor, targets[index]);
      this.observeInnerControl(anchor);
    });
  }

  // The inner control of ix-button is replaced e.g. when href changes
  private observeInnerControl(anchor: Element) {
    if (
      !ARIA_FORWARDING_ANCHORS.includes(anchor.localName) ||
      !anchor.shadowRoot ||
      this.innerObservers.has(anchor)
    ) {
      return;
    }
    const observer = new MutationObserver(async () => {
      const target = await this.getDescribeTarget(anchor);
      if (this.hostElement.isConnected && this.innerObservers.has(anchor)) {
        this.linkAnchorDescription(anchor, target);
      }
    });
    observer.observe(anchor.shadowRoot, { childList: true, subtree: true });
    this.innerObservers.set(anchor, observer);
  }

  private async getDescribeTarget(anchor: Element): Promise<Element> {
    if (!ARIA_FORWARDING_ANCHORS.includes(anchor.localName)) {
      return anchor;
    }
    await waitForComponentReady(anchor as HTMLElement);
    return anchor.shadowRoot?.querySelector('button, a') ?? anchor;
  }

  // References only work within one tree or into a shadow tree of it
  private canReference(target: Element) {
    const hostRoot = this.hostElement.getRootNode();
    let root = target.getRootNode();
    while (root !== hostRoot) {
      if (!(root instanceof ShadowRoot)) {
        return false;
      }
      root = root.host.getRootNode();
    }
    return true;
  }

  private linkAnchorDescription(anchor: Element, target: Element) {
    const current = this.describedAnchors.get(anchor);
    if (current?.target === target && this.isLinked(current)) {
      return;
    }
    this.unlinkAnchorDescription(anchor, false);
    if (!this.canReference(target)) {
      return;
    }

    const id = this.getHostElementId();
    const withElements = target as AnchorWithDescribedByElements;
    const ids = (target.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean);
    const sameTree = target.getRootNode() === this.hostElement.getRootNode();

    // Setting ariaDescribedByElements empties the attribute
    const hasElementReferences =
      ids.length === 0 &&
      (withElements.ariaDescribedByElements?.length ?? 0) > 0;

    if (sameTree && !hasElementReferences) {
      if (!ids.includes(id)) {
        target.setAttribute('aria-describedby', [...ids, id].join(' '));
        this.describedAnchors.set(anchor, { target, id, via: 'id' });
      }
      return;
    }

    // Id references do not cross shadow boundaries
    if (!('ariaDescribedByElements' in withElements)) {
      return;
    }
    const elements = withElements.ariaDescribedByElements ?? [];
    if (!elements.includes(this.hostElement)) {
      withElements.ariaDescribedByElements = [...elements, this.hostElement];
      this.describedAnchors.set(anchor, { target, id, via: 'elements' });
    }
  }

  private isLinked({ target, id, via }: DescribedAnchor) {
    if (via === 'id') {
      return (target.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .includes(id);
    }
    return (
      (
        target as AnchorWithDescribedByElements
      ).ariaDescribedByElements?.includes(this.hostElement) ?? false
    );
  }

  private unlinkAnchorDescription(anchor: Element, stopObserving = true) {
    if (stopObserving) {
      this.innerObservers.get(anchor)?.disconnect();
      this.innerObservers.delete(anchor);
    }

    const described = this.describedAnchors.get(anchor);
    this.describedAnchors.delete(anchor);
    if (!described) {
      return;
    }

    const { target, id, via } = described;
    const withElements = target as AnchorWithDescribedByElements;

    if (via === 'elements') {
      const elements = withElements.ariaDescribedByElements;
      if (elements?.includes(this.hostElement)) {
        const remaining = elements.filter((el) => el !== this.hostElement);
        withElements.ariaDescribedByElements = remaining.length
          ? remaining
          : null;
      }
      return;
    }

    const attribute = target.getAttribute('aria-describedby');
    if (attribute !== null) {
      const ids = attribute
        .split(/\s+/)
        .filter((value) => value && value !== id);
      if (ids.length) {
        target.setAttribute('aria-describedby', ids.join(' '));
      } else {
        target.removeAttribute('aria-describedby');
      }
    }
  }

  private registerTooltipListener(dialog: HTMLDialogElement) {
    this.disposeTooltipListener?.();

    this.disposeTooltipListener = addDisposableEventListenerAsArray([
      {
        element: dialog,
        eventType: 'mouseenter',
        callback: () => {
          if (this.interactive) {
            this.clearHideTimeout();
          }
        },
      },
      {
        element: dialog,
        eventType: 'focus',
        callback: () => {
          if (this.interactive) {
            this.clearHideTimeout();
          }
        },
      },
      {
        element: dialog,
        eventType: 'mouseleave',
        callback: () => {
          this.hideTooltip();
        },
      },
      {
        element: dialog,
        eventType: 'focusout',
        callback: () => {
          this.hideTooltip();
        },
      },
      {
        element: dialog,
        eventType: 'click',
        callback: (event: Event) => {
          event.stopPropagation();
        },
      },
      {
        element: document,
        eventType: 'keydown',
        callback: (event: Event) => {
          if ((event as KeyboardEvent).key === 'Escape') {
            this.hideTooltip(0);
          }
        },
      },
    ]);
  }

  private registerDomChangeListener() {
    this.disposeDomChangeListener?.();

    const observer = new MutationObserver(() => {
      this.registerTriggerListener();
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-ix-tooltip'],
      childList: true,
      subtree: true,
    });

    this.disposeDomChangeListener = () => {
      observer.disconnect();
    };
  }

  private clearHideTimeout() {
    clearTimeout(this.hideTooltipTimeout);
    this.hideTooltipTimeout = undefined;
  }

  private clearShowTimeout() {
    clearTimeout(this.showTooltipTimeout);
    this.showTooltipTimeout = undefined;
  }

  private clearTimeouts() {
    this.clearHideTimeout();
    this.clearShowTimeout();
  }

  override componentWillLoad() {
    this.registerTriggerListener();
  }

  override componentDidLoad() {
    this.registerDomChangeListener();
  }

  override connectedCallback() {
    if (this.hasDisconnected) {
      this.registerTriggerListener();
      this.registerDomChangeListener();
    }
  }

  override disconnectedCallback() {
    this.hasDisconnected = true;
    this.syncRun++;
    for (const anchor of new Set([
      ...this.describedAnchors.keys(),
      ...this.innerObservers.keys(),
    ])) {
      this.unlinkAnchorDescription(anchor);
    }
    this.clearTimeouts();
    this.disposeAutoUpdate?.();
    this.disposeTriggerListener?.();
    this.disposeTooltipListener?.();
    this.disposeDomChangeListener?.();
  }
  private handleTitleIconSlotChange(e: Event) {
    const slot = e.target as HTMLSlotElement;
    const elements = getSlottedElements<HTMLElement>(slot);

    for (const element of elements) {
      if (element.tagName.toLowerCase() === 'ix-icon') {
        element.setAttribute('size', '16');
      }
    }
  }

  override render() {
    return (
      <Host
        role={this.visible ? 'tooltip' : undefined}
        id={this.getHostElementId()}
        inert={!this.visible}
        class={{ visible: this.visible }}
      >
        <dialog
          ref={this.dialogRef}
          id={'tooltip-' + this.instance}
          class="dialog"
          popover="manual"
        >
          <div class="tooltip-container">
            <div class="content-wrapper">
              <div class={'tooltip-title'}>
                <slot
                  name="title-icon"
                  onSlotchange={(e) => this.handleTitleIconSlotChange(e)}
                ></slot>
                <ix-typography format="h5">
                  {this.titleContent}
                  <slot name="title-content"></slot>
                </ix-typography>
              </div>
              <slot></slot>
              <div class="arrow"></div>
            </div>
          </div>
        </dialog>
      </Host>
    );
  }
}
