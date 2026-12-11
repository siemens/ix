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
  Prop,
  State,
} from '@stencil/core';
import { resolveSelector } from '../utils/find-element';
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

type AnchorWithDescribedByElements = Element & {
  ariaDescribedByElements?: Element[] | null;
};

// These forward host ARIA attributes to an inner button
const ARIA_FORWARDING_ANCHORS = [
  'ix-button',
  'ix-icon-button',
  'ix-toggle-button',
];

let tooltipInstance = 0;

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
export class Tooltip {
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

  @Element() hostElement!: HTMLIxTooltipElement;

  @State() private visible = false;
  @State() private hasOwnAccessibleName = false;

  private hideTooltipTimeout?: NodeJS.Timeout;
  private showTooltipTimeout?: NodeJS.Timeout;
  private visibleFor?: Element;
  private focusedAnchor?: Element;
  private readonly describedAnchors = new Map<
    Element,
    { target: Element; id: string }
  >();
  private generatedId?: string;
  private disposeNameObserver?: () => void;

  private disposeAutoUpdate?: () => void;
  private disposeTriggerListener?: () => void;
  private disposeTooltipListener?: () => void;
  private disposeDomChangeListener?: () => void;

  private hasDisconnected = false;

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
    // A still-focused anchor keeps its link while another anchor is shown.
    // On hide, only a newly focused anchor whose show is pending is kept.
    const pendingFocus =
      this.focusedAnchor !== this.visibleFor ? this.focusedAnchor : undefined;
    this.unlinkAllAnchorDescriptions(
      anchorElement ? [anchorElement, this.focusedAnchor] : [pendingFocus]
    );
    if (!anchorElement) {
      this.visibleFor = undefined;
      this.visible = false;
    } else {
      this.visibleFor = anchorElement;
      this.visible = true;
      this.linkAnchorDescription(anchorElement);
    }
  }

  // References only work within one tree or into a shadow tree of it
  private canReference(anchor: Element) {
    const hostRoot = this.hostElement.getRootNode();
    let root = anchor.getRootNode();
    while (root !== hostRoot) {
      if (!(root instanceof ShadowRoot)) {
        return false;
      }
      root = root.host.getRootNode();
    }
    return true;
  }

  private linkAnchorDescription(anchor: Element) {
    if (this.describedAnchors.has(anchor)) {
      return;
    }
    const target = this.getDescribeTarget(anchor);
    if (!this.canReference(target)) {
      return;
    }
    if (!this.hostElement.id) {
      this.generatedId = `ix-tooltip-${this.instance}`;
      this.hostElement.id = this.generatedId;
    }
    const id = this.hostElement.id;

    const anchorWithElements = target as AnchorWithDescribedByElements;
    const sameTree = target.getRootNode() === this.hostElement.getRootNode();
    const attributeIds = (target.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean);

    // Setting ariaDescribedByElements empties the attribute
    const hasElementReferences =
      attributeIds.length === 0 &&
      (anchorWithElements.ariaDescribedByElements?.length ?? 0) > 0;

    if (sameTree && !hasElementReferences) {
      if (!attributeIds.includes(id)) {
        target.setAttribute(
          'aria-describedby',
          [...attributeIds, id].join(' ')
        );
        this.describedAnchors.set(anchor, { target, id });
      }
      return;
    }

    // Id references do not cross shadow boundaries
    if (!('ariaDescribedByElements' in anchorWithElements)) {
      return;
    }
    const elements = anchorWithElements.ariaDescribedByElements ?? [];
    if (!elements.includes(this.hostElement)) {
      anchorWithElements.ariaDescribedByElements = [
        ...elements,
        this.hostElement,
      ];
      this.describedAnchors.set(anchor, { target, id });
    }
  }

  private getDescribeTarget(anchor: Element): Element {
    if (ARIA_FORWARDING_ANCHORS.includes(anchor.localName)) {
      return anchor.shadowRoot?.querySelector('button, a') ?? anchor;
    }
    return anchor;
  }

  private unlinkAllAnchorDescriptions(keep: (Element | undefined)[] = []) {
    for (const anchor of [...this.describedAnchors.keys()]) {
      if (!keep.includes(anchor)) {
        this.unlinkAnchorDescription(anchor);
      }
    }
    if (this.describedAnchors.size) {
      return;
    }
    if (this.generatedId && this.hostElement.id === this.generatedId) {
      this.hostElement.removeAttribute('id');
    }
    this.generatedId = undefined;
  }

  private unlinkAnchorDescription(anchor: Element) {
    const linked = this.describedAnchors.get(anchor);
    this.describedAnchors.delete(anchor);
    if (!linked) {
      return;
    }
    const { target, id } = linked;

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

    const anchorWithElements = target as AnchorWithDescribedByElements;
    const elements = anchorWithElements.ariaDescribedByElements;
    if (elements?.includes(this.hostElement)) {
      const remaining = elements.filter((el) => el !== this.hostElement);
      anchorWithElements.ariaDescribedByElements = remaining.length
        ? remaining
        : null;
    }
  }

  // A label requires a role, so keep it (e.g. ix-badge)
  private updateOwnAccessibleName() {
    const host = this.hostElement;
    const root = host.getRootNode() as Document | ShadowRoot;
    const labelledBy = (host.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .filter(Boolean);
    this.hasOwnAccessibleName =
      (host.getAttribute('aria-label') ?? '').trim() !== '' ||
      labelledBy.some((id) => {
        const label = root.getElementById?.(id);
        return (
          !!label &&
          (
            (label.getAttribute('aria-label') ?? '') +
            (label.getAttribute('alt') ?? '') +
            label.textContent
          ).trim() !== ''
        );
      });
  }

  private observeOwnAccessibleName() {
    this.disposeNameObserver?.();
    this.updateOwnAccessibleName();
    const observer = new MutationObserver(() => this.updateOwnAccessibleName());
    observer.observe(this.hostElement, {
      attributes: true,
      attributeFilter: ['aria-label', 'aria-labelledby'],
    });
    this.disposeNameObserver = () => observer.disconnect();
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

    const triggerElementList = await this.queryAnchorElements();
    if (!this.hostElement.isConnected) {
      return;
    }

    if (!triggerElementList) {
      return;
    }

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
              // Screen readers read the description when focus lands, so
              // link it immediately instead of waiting for the show delay
              this.focusedAnchor = element;
              this.linkAnchorDescription(element);
              this.showTooltip(element);
            },
          },
          {
            element: element,
            eventType: 'focusout',
            callback: () => {
              if (this.focusedAnchor === element) {
                this.focusedAnchor = undefined;
              }
              if (this.visibleFor !== element) {
                this.unlinkAnchorDescription(element);
              }
              this.hideTooltip();
            },
          },
        ]
      );
    });

    this.disposeTriggerListener = addDisposableEventListenerAsArray(listeners);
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

  componentWillLoad() {
    this.observeOwnAccessibleName();
    this.registerTriggerListener();
  }

  componentDidLoad() {
    this.registerDomChangeListener();
  }

  connectedCallback() {
    if (this.hasDisconnected) {
      this.observeOwnAccessibleName();
      this.registerTriggerListener();
      this.registerDomChangeListener();
    }
  }

  disconnectedCallback() {
    this.hasDisconnected = true;
    this.clearTimeouts();
    this.unlinkAllAnchorDescriptions();
    this.visibleFor = undefined;
    this.visible = false;

    this.disposeAutoUpdate?.();
    this.disposeTriggerListener?.();
    this.disposeTooltipListener?.();
    this.disposeDomChangeListener?.();
    this.disposeNameObserver?.();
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

  render() {
    return (
      <Host
        role={this.visible || this.hasOwnAccessibleName ? 'tooltip' : undefined}
        class={{ visible: this.visible }}
      >
        <dialog
          ref={this.dialogRef}
          id={'tooltip-' + this.instance}
          class="dialog"
          popover="manual"
          inert={!this.visible}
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
