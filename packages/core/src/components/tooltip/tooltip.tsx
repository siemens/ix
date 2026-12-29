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
import {
  clearTooltipReset,
  getShowDelay,
  registerTooltipClose,
  setTooltipVisible,
} from './tooltip-delay';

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
   * Skipped while another tooltip with a positive resetDelay is visible
   * or during its resetDelay after it closes.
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

  /**
   * How long other tooltips skip their showDelay after this tooltip closes,
   * in milliseconds. They also skip it while this tooltip is visible.
   * Defaults to 500 ms. Set to 0 to disable both behaviors for this tooltip.
   * With 0, any previous interval still applies until it expires or this
   * tooltip closes, whichever comes first.
   * This applies only to separate ix-tooltip elements. Triggers that share
   * this tooltip still use its configured showDelay.
   *
   * @since 6.2.0
   */
  @Prop() resetDelay: number = 500;

  /** @internal */
  @Prop() animationFrame = false;

  @Element() hostElement!: HTMLIxTooltipElement;

  @State() private visible = false;

  private hideTooltipTimeout?: NodeJS.Timeout;
  private showTooltipTimeout?: NodeJS.Timeout;
  private showRequestId = 0;
  private visibleFor?: Element;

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
  ): boolean {
    const action = dialog[method];
    if (typeof action !== 'function') {
      return false;
    }
    action.call(dialog);
    return true;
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
    this.cancelPendingShow();

    const requestId = this.showRequestId;
    const showDelay = getShowDelay(this.hostElement);
    const dialog = await this.dialogRef.waitForCurrent();

    if (requestId !== this.showRequestId) {
      return;
    }

    this.showTooltipTimeout = setTimeout(() => {
      this.showTooltipTimeout = undefined;
      if (!this.isDialogUsable(dialog)) {
        return;
      }
      if (!this.visible && !this.invokePopover(dialog, 'showPopover')) {
        return;
      }
      this.setAnchorElement(anchorElement);
      this.applyTooltipPosition(anchorElement, dialog);
      this.registerTooltipListener(dialog);
    }, showDelay);
  }

  /** @internal */
  @Method()
  async hideTooltip(
    hideDelay: number = this.hideDelay ??
      (this.interactive ? INTERACTIVE_HIDE_DELAY : DEFAULT_HIDE_DELAY)
  ) {
    this.clearTimeouts();

    const anchorElement = this.visibleFor;
    if (!anchorElement) {
      return;
    }

    this.hideTooltipTimeout = setTimeout(() => {
      this.hideTooltipTimeout = undefined;
      if (this.visibleFor !== anchorElement) {
        return;
      }
      this.disposeAutoUpdate?.();
      this.disposeTooltipListener?.();
      this.setAnchorElement();

      const dialog = this.dialogRef.current;
      if (
        this.isDialogUsable(dialog) &&
        this.invokePopover(dialog, 'hidePopover')
      ) {
        registerTooltipClose(this.hostElement);
      }
    }, hideDelay);
  }

  private setAnchorElement(anchorElement?: Element) {
    this.visibleFor = anchorElement;
    this.visible = !!anchorElement;
    setTooltipVisible(this.hostElement, this.visible);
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

  private cancelPendingShow() {
    // Invalidate a show that is still waiting for the dialog reference.
    this.showRequestId++;
    clearTimeout(this.showTooltipTimeout);
    this.showTooltipTimeout = undefined;
  }

  private clearTimeouts() {
    this.clearHideTimeout();
    this.cancelPendingShow();
  }

  componentWillLoad() {
    this.registerTriggerListener();
  }

  componentDidLoad() {
    this.registerDomChangeListener();
  }

  connectedCallback() {
    if (this.hasDisconnected) {
      this.registerTriggerListener();
      this.registerDomChangeListener();
    }
  }

  disconnectedCallback() {
    this.hasDisconnected = true;
    this.clearTimeouts();
    clearTooltipReset(this.hostElement);
    this.setAnchorElement();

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

  render() {
    return (
      <Host role="tooltip" class={{ visible: this.visible }}>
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
