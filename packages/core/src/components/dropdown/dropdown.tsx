/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  autoUpdate,
  computePosition,
  ComputePositionConfig,
  flip,
  inline,
  offset,
  ReferenceElement,
  shift,
} from '@floating-ui/dom';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Listen,
  Method,
  Prop,
  Watch,
  State,
  Mixin,
} from '@stencil/core';
import { A11yAttributes } from '../utils/a11y';
import {
  addDisposableEventListener,
  DisposableEventListener,
} from '../utils/disposable-event-listener';
import { ElementReference } from '../utils/element-reference';
import { findElement } from '../utils/find-element';
import {
  addFocusTrap,
  FocusTrapOptions,
  FocusTrapResult,
  getDeepActiveElement,
  sortByTabOrder,
} from '../utils/focus/focus-trap';
import {
  focusableQueryString,
  focusElement,
  focusElementInContext,
  focusFirstDescendant,
  focusLastDescendant,
  queryElements,
} from '../utils/focus/focus-utilities';
import { DefaultMixins } from '../utils/internal/component';
import {
  AriaActiveDescendantMixin,
  AriaActiveDescendantMixinContract,
} from '../utils/internal/mixins/accessibility/aria-activedescendant.mixin';
import {
  hasKeyboardMode,
  removeVisibleFocus,
} from '../utils/internal/mixins/setup.mixin';
import { makeRef } from '../utils/make-ref';
import { getClippedSides, getClippingThresholds } from '../utils/rect';
import { requestAnimationFrameNoNgZone } from '../utils/requestAnimationFrame';
import { closestPassShadow } from '../utils/shadow-dom';
import {
  CloseBehavior,
  dropdownController,
  DropdownInterface,
  hasDropdownItemWrapperImplemented,
} from './dropdown-controller';
import {
  clearRovingTabindex,
  configureKeyboardInteraction,
  createRovingTabindexInteraction,
  initRovingTabindex,
  type NavigationBoundaryHandler,
} from './dropdown-focus';
import { AlignedPlacement, DropdownAnchorPosition } from './placement';

let sequenceId = 0;

const createPointReference = ({
  x,
  y,
}: DropdownAnchorPosition): ReferenceElement => ({
  getBoundingClientRect: () => ({
    x,
    y,
    top: y,
    left: x,
    right: x,
    bottom: y,
    width: 0,
    height: 0,
  }),
});

/**
 * Floating overlay that displays a list of options or actions anchored to a trigger.
 *
 * @documentation https://ix.siemens.io/docs/components/dropdown/guide.md
 * @figma-main-component-id 1233:32649
 *
 * @slot - Dropdown content.
 */
@Component({
  tag: 'ix-dropdown',
  styleUrl: 'dropdown.scss',
  shadow: true,
})
export class Dropdown
  extends Mixin(...DefaultMixins, AriaActiveDescendantMixin)
  implements DropdownInterface, AriaActiveDescendantMixinContract
{
  @Element() override hostElement!: HTMLIxDropdownElement;

  /**
   * Suppress the automatic placement of the dropdown.
   */
  @Prop() suppressAutomaticPlacement = false;

  /**
   * Show dropdown
   */
  @Prop({ mutable: true, reflect: true }) show = false;

  /**
   * Define an element that triggers the dropdown.
   * A trigger can either be a string that will be interpreted as id attribute or a DOM element.
   *
   * String values are inserted into an ID selector (`#<value>`) without escaping. Use
   * application-controlled IDs starting with an ASCII letter or `_`, followed by ASCII letters,
   * digits, `-` or `_`. Do not derive IDs from untrusted input. For other IDs, pass the DOM
   * element reference instead.
   * If no element with the ID exists, the dropdown observes the document until it appears; make sure
   * the trigger element exists.
   */
  @Prop() trigger?: ElementReference;

  /**
   * Define an anchor element
   */
  @Prop() anchor?: ElementReference;

  /**
   * Absolute position of the dropdown in viewport coordinates
   * (e.g. `clientX`/`clientY` of a `contextmenu` event).
   * The coordinates are not relative to the parent, an anchor or a trigger element.
   * While set, it takes precedence over `anchor` and `trigger` for positioning.
   * Use `showAt` to open the dropdown at a position only once.
   *
   * @since 6.0.0
   */
  @Prop() anchorPosition?: DropdownAnchorPosition;

  /**
   * Controls if the dropdown will be closed in response to a click event depending on the position of the event relative to the dropdown.
   * If the dropdown is a child of another one, it will be closed with the parent, regardless of its own close behavior.
   */
  @Prop() closeBehavior: CloseBehavior = 'both';

  /**
   * Placement of the dropdown
   */
  @Prop() placement: AlignedPlacement = 'bottom-start';

  /**
   * Position strategy
   */
  @Prop() positioningStrategy: 'absolute' | 'fixed' = 'fixed';

  /**
   * An optional header shown at the top of the dropdown
   */
  @Prop() header?: string;

  /**
   * By default the dropdown gets closed if the trigger is not visible anymore (e.g. due to scrolling). Setting this property prevents that behavior.
   *
   * @since 5.0.0
   */
  @Prop() suppressTriggerVisibilityCheck = false;

  /**
   * Suppress automatic focus when the dropdown is shown
   */
  @Prop() disableFocusHandling = false;

  /**
   * Close dropdown when tabbing away, and do not trap focus inside dropdown
   */
  @Prop() disableFocusTrap = false;

  /**
   * Enable Popover API rendering for top-layer positioning.
   *
   * @default false in v5.x, will default to true in v6.0.0
   */
  @Prop() enableTopLayer: boolean = false;

  /**
   * If true, the dropdown will try to focus checked items first when opened via keyboard, otherwise it will always focus the first focusable item.
   *
   * @since 5.0.0
   */
  @Prop() focusCheckedItem: boolean = false;

  /**
   * Controls how keyboard navigation moves focus between dropdown items.
   *
   * - `active-descendant`: DOM focus stays on the trigger/anchor element while a
   *   visual focus indicator moves between the items. Consumers can expose the
   *   active item through `aria-activedescendant`.
   * - `roving-tabindex`: real DOM focus is moved to each item using a roving
   *   `tabindex` (`0` for the active item, `-1` for the others). No
   *   `aria-activedescendant` is required because the focused item is announced
   *   directly. Besides the built-in item components, arbitrary focusable
   *   elements (e.g. a native `<button>`) can opt into this navigation by adding
   *   the `data-ix-roving-item` attribute; such native elements keep their own
   *   activation (<kbd>Enter</kbd> / <kbd>Space</kbd> fire a real click).
   *
   * @since 5.2.0
   */
  @Prop() navigationMode: 'active-descendant' | 'roving-tabindex' =
    'active-descendant';

  /**
   * Keys that will open the dropdown when the trigger is focused
   *
   * @internal
   */
  @Prop() keyboardActivationKeys: string[] = [
    'Home',
    'End',
    'ArrowDown',
    'ArrowUp',
    'Enter',
    ' ',
  ];

  /**
   * Keys that will open the dropdown when the trigger is focused
   *
   * @internal
   */
  @Prop() keyboardItemTriggerKeys: string[] = ['Enter', ' '];

  /**
   * Move dropdown along main axis of alignment
   *
   * @internal
   */
  @Prop() offset?: {
    mainAxis?: number;
    crossAxis?: number;
    alignmentAxis?: number;
  };

  /**
   * @internal
   */
  @Prop() overwriteDropdownStyle?: (delegate: {
    dropdownRef: HTMLElement;
    triggerRef?: HTMLElement;
  }) => Promise<Partial<CSSStyleDeclaration>>;

  /**
   * @internal
   * If initialization of this dropdown is expected to be deferred submenu discovery will have to be re-run globally by the controller.
   * This property indicates the need for that to the controller.
   */
  @Prop() discoverAllSubmenus = false;

  /** @internal */
  @Prop() ignoreRelatedSubmenu = false;

  /**
   * Element that contains both the trigger and the dropdown (e.g. the
   * ix-dropdown-button host). Clicks inside it are handled like trigger clicks.
   *
   * @internal
   */
  @Prop() triggerHost?: HTMLElement;

  /** @internal */
  @Prop() suppressOverflowBehavior = false;

  /** @internal */
  @Prop() focusHost?: HTMLElement;

  /** @internal */
  @Prop() focusTrapOptions?: FocusTrapOptions;

  /** @internal */
  @Prop() hostRole?: string;

  /**
   * Resolves the item to activate when arrow keys move past the first or last
   * item, instead of wrapping around.
   *
   * @internal
   * @since 6.0.0
   */
  @Prop() navigationBoundaryHandler?: NavigationBoundaryHandler;

  /**
   * @internal
   * Called instead of the default focus-on-open logic when the dropdown is
   * opened via keyboard. When not set, default behavior is used.
   */
  @Prop() callbackFocusElement?: (
    event: KeyboardEvent
  ) => Promise<boolean | undefined>;

  /**
   * Fire event before visibility of dropdown has changed, preventing event will cancel showing dropdown
   */
  @Event() showChange!: EventEmitter<boolean>;

  /**
   * Fire event after visibility of dropdown has changed
   */
  @Event() showChanged!: EventEmitter<boolean>;

  @State() fallbackPlacement?: AlignedPlacement;

  /** Set while the navigation boundary handler renders more items. */
  @State() navigationBoundaryPending = false;

  /**
   * Will be fired only after dropdown changed visibility to "true"
   *
   * @internal
   */
  @Event() experimentalRequestFocus!: EventEmitter<{
    keyEvent: KeyboardEvent;
  }>;

  /**
   * @internal
   */
  @Event() experimentalFocusNextElement!: EventEmitter<void>;

  private autoUpdateCleanup?: () => void;
  private readonly dialogRef = makeRef<HTMLDialogElement>();
  private intersectObserverTrigger?: IntersectionObserver;
  private triggerElement?: Element;
  private anchorElement?: Element;
  private forwardQueryElement: HTMLElement | null = null;
  private dropdownElementId = `dropdown-${sequenceId++}`;
  private assignedSubmenu: string[] = [];
  private keyboardNavigationCleanup?: () => void;
  private focusUtilities?: FocusTrapResult;
  private focusTrapSetupId = 0;
  private rovingTabindexHosts = new Set<HTMLElement>();
  private suppressTriggerFocusOnHide = false;
  private focusReturnElement?: HTMLElement;
  private focusHostOnRender = false;
  /** Position passed to `showAt`, only valid until the dropdown is hidden */
  private showAtPosition?: DropdownAnchorPosition;

  override connectedCallback(): void {
    dropdownController.connected(this);

    if (this.trigger != undefined) {
      void this.registerListener(this.trigger);
    }
  }

  @Listen('ix-assign-sub-menu')
  cacheSubmenuId(event: CustomEvent<string>) {
    event.stopImmediatePropagation();
    event.preventDefault();

    const { detail } = event;

    if (!this.assignedSubmenu.includes(detail)) {
      this.assignedSubmenu.push(detail);
    }
  }

  override disconnectedCallback() {
    dropdownController.dismiss(this);
    dropdownController.disconnected(this);

    if (this.autoUpdateCleanup) {
      this.autoUpdateCleanup();
      this.autoUpdateCleanup = undefined;
    }
  }

  getAssignedSubmenuIds() {
    this.assignedSubmenu = this.assignedSubmenu.filter(
      (id) => dropdownController.getDropdownById(id) !== undefined
    );
    return this.assignedSubmenu;
  }

  isPresent() {
    return this.show;
  }

  present() {
    this.show = true;
  }

  dismiss() {
    this.show = false;
  }

  getId() {
    return this.dropdownElementId;
  }

  getTriggerElement(): HTMLElement | undefined {
    return (this.triggerElement ?? this.anchorElement) as
      | HTMLElement
      | undefined;
  }

  getParentReferenceElement(): HTMLElement | undefined {
    // A dropdown positioned at a point has no trigger to associate it with a
    // containing overlay, so its own position in the DOM is used instead
    return (
      this.getTriggerElement() ??
      (this.pointPosition ? this.hostElement : undefined)
    );
  }

  willDismiss() {
    const { defaultPrevented } = this.showChange.emit(false);
    return !defaultPrevented;
  }

  willPresent() {
    const { defaultPrevented } = this.showChange.emit(true);
    return !defaultPrevented;
  }

  get dropdownItems() {
    return Array.from(this.hostElement.querySelectorAll('ix-dropdown-item'));
  }

  private get isRovingTabindex() {
    return this.navigationMode === 'roving-tabindex';
  }

  private get itemsHost(): HTMLElement {
    return (this.forwardQueryElement ??
      this.focusHost ??
      this.hostElement) as HTMLElement;
  }

  get slotElement() {
    return this.hostElement.shadowRoot!.querySelector('slot');
  }

  private disposeClickListener?: DisposableEventListener;
  private readonly handledClicks = new WeakSet<Event>();
  private disposeKeyListener?: DisposableEventListener;

  private toggleController() {
    if (!this.isPresent()) {
      dropdownController.present(this);
    } else {
      dropdownController.dismiss(this);
    }

    dropdownController.dismissOthers(this.getId());
  }

  private readonly onTriggerClick = (event: Event) =>
    this.handleTriggerClick(event);

  private handleTriggerClick(event: Event) {
    if (!event.defaultPrevented) {
      this.toggleController();
    }
  }

  private readonly onTriggerKeydown = (event: KeyboardEvent) =>
    this.handleTriggerKeydown(event);

  private handleTriggerKeydown(event: KeyboardEvent) {
    const focusFirst = (element: HTMLElement) =>
      requestAnimationFrameNoNgZone(async () => {
        let shouldPreventDefault = false;
        if (this.callbackFocusElement) {
          shouldPreventDefault =
            (await this.callbackFocusElement(event)) ?? false;
        }

        if (shouldPreventDefault) {
          return;
        }

        if (!this.show) {
          return;
        }

        if (this.isRovingTabindex) {
          this.initializeRovingTabindex(element, 'first', {
            focusCheckedItem: this.focusCheckedItem,
          });
          return;
        }

        focusFirstDescendant(element, undefined, {
          focusCheckedItem: this.focusCheckedItem,
        });
      });

    const focusLast = (element: HTMLElement) =>
      requestAnimationFrameNoNgZone(async () => {
        let shouldPreventDefault = false;

        if (this.callbackFocusElement) {
          shouldPreventDefault =
            (await this.callbackFocusElement(event)) ?? false;
        }

        if (shouldPreventDefault) {
          return;
        }

        if (!this.show) {
          return;
        }

        if (this.isRovingTabindex) {
          this.initializeRovingTabindex(element, 'last');
          return;
        }

        focusLastDescendant(element);
      });

    if (event.key === 'Escape' && this.show) {
      if (!dropdownController.shouldHandleEscape(this)) {
        return;
      }

      event.stopPropagation();
      dropdownController.dismissOnEscape(this);
      return;
    }

    if (this.closeOnTab(event)) {
      return;
    }

    const navigationKeys = this.keyboardActivationKeys ?? [
      'Home',
      'End',
      'ArrowUp',
      'ArrowDown',
      ' ',
      'Enter',
    ];

    if (this.show) {
      // In roving-tabindex mode the dropdown may have been opened via mouse, so
      // DOM focus can still be on the trigger. Move focus into the items so
      // subsequent arrow keys are handled by the roving keyboard interaction.
      // Only act when the key actually originated on the trigger itself: when a
      // trigger is an ancestor of the items (e.g. ix-dropdown-button) the key
      // would otherwise bubble up from an already focused item and reset the
      // roving position.
      const originatesFromTrigger =
        event.target === this.triggerElement ||
        event.target === this.anchorElement;

      if (
        originatesFromTrigger &&
        this.isRovingTabindex &&
        !this.disableFocusHandling &&
        !event.altKey &&
        navigationKeys.includes(event.key)
      ) {
        if (event.key === 'ArrowUp' || event.key === 'End') {
          focusLast(this.itemsHost);
        } else {
          focusFirst(this.itemsHost);
        }
        event.preventDefault();
      }
      return;
    }

    if (!navigationKeys.includes(event.key)) {
      return;
    }

    // If dropdown is not yet shown, try to open it
    if (!this.isAnchorSubmenu()) {
      if (!event.defaultPrevented) {
        this.toggleController();
      }

      if (this.disableFocusHandling) {
        event.stopImmediatePropagation();
        event.preventDefault();
      } else {
        // Focus first item for all keys except ArrowUp (which focuses last)
        if (event.altKey) {
          return;
        }

        if (event.key === 'ArrowUp' || event.key === 'End') {
          focusLast(this.hostElement);
        } else {
          focusFirst(this.hostElement);
        }
      }
    } else if (!this.disableFocusHandling) {
      // Dropdown is already open - handle focus navigation
      if (this.callbackFocusElement) {
        void this.callbackFocusElement(event);
      } else if (event.key === 'ArrowUp' || event.key === 'End') {
        focusLast(this.hostElement);
      } else {
        focusFirst(this.hostElement);
      }
    }

    this.experimentalRequestFocus.emit({
      keyEvent: event,
    });

    // Prevent click listener from also toggling the dropdown, which would close it again
    event.preventDefault();
  }

  private closeOnTab(event: KeyboardEvent) {
    if (event.key !== 'Tab' || !this.show || !this.closesOnTab()) {
      return false;
    }

    if (this.isRovingTabindex || dropdownController.hasPopoverAncestor(this)) {
      this.closeAndReleaseFocus(event);
    } else {
      dropdownController.dismiss(this);
    }
    return true;
  }

  // Keys pressed in the menu do not bubble through a sibling trigger
  private onDropdownKeydown(event: KeyboardEvent) {
    if (this.triggerHost && !event.defaultPrevented) {
      this.closeOnTab(event);
    }
  }

  private addEventListenersFor() {
    if (!this.triggerElement) {
      return;
    }

    if (!this.disposeClickListener) {
      this.disposeClickListener = addDisposableEventListener(
        this.triggerElement,
        'click',
        this.onTriggerClick
      );
    }

    if (!this.disposeKeyListener) {
      this.disposeKeyListener = addDisposableEventListener(
        this.triggerElement,
        'keydown',
        this.onTriggerKeydown as EventListener
      );
    }

    this.triggerElement?.setAttribute(
      'data-ix-dropdown-trigger',
      this.dropdownElementId
    );
  }

  /** @internal */
  @Method()
  async discoverSubmenu() {
    this.triggerElement?.dispatchEvent(
      new CustomEvent('ix-assign-sub-menu', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: this.dropdownElementId,
      })
    );
  }

  private registerKeyListener() {
    if (!this.triggerElement) {
      return;
    }
  }

  private async registerListener(element: ElementReference) {
    this.triggerElement = await this.resolveElement(element);

    if (!this.triggerElement) {
      return;
    }

    this.addEventListenersFor();
    void this.discoverSubmenu();
  }

  private addObserverForTriggerVisibility() {
    this.disconnectObserverForTriggerVisibility();

    if (this.suppressTriggerVisibilityCheck || this.pointPosition) {
      return;
    }

    this.observeTriggerVisibility();
  }

  private disconnectObserverForTriggerVisibility() {
    this.intersectObserverTrigger?.disconnect();
    this.intersectObserverTrigger = undefined;
  }

  /**
   * The observer only reports crossings of area ratios captured from the
   * trigger size at creation. Re-creating it delivers a fresh entry and
   * refreshes the ratios for the current trigger size.
   */
  private refreshObserverForTriggerVisibility() {
    if (!this.intersectObserverTrigger) {
      return;
    }

    this.disconnectObserverForTriggerVisibility();
    this.observeTriggerVisibility();
  }

  private observeTriggerVisibility() {
    if (!this.triggerElement || !this.anchorElement) {
      return;
    }

    const anchorElement = this.anchorElement;
    this.intersectObserverTrigger = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            dropdownController.dismiss(this);
            return;
          }

          const clipped = getClippedSides(
            entry.boundingClientRect,
            entry.intersectionRect
          );

          // Assign the state only once, as every change re-renders and
          // re-creates this observer through the position update
          let fallbackPlacement: AlignedPlacement | undefined;

          if (clipped.top) {
            fallbackPlacement = this.createFallbackPlacement('bottom');
          }

          if (clipped.bottom) {
            fallbackPlacement = this.createFallbackPlacement('top');
          }

          if (clipped.left) {
            fallbackPlacement = this.createFallbackPlacement('right');
          }

          if (clipped.right) {
            fallbackPlacement = this.createFallbackPlacement('left');
          }

          this.fallbackPlacement = fallbackPlacement;
        });
      },
      {
        threshold: [
          0,
          0.5,
          ...getClippingThresholds(anchorElement.getBoundingClientRect()),
          1,
        ],
      }
    );

    this.intersectObserverTrigger.observe(anchorElement);
  }

  private createFallbackPlacement(
    side: 'top' | 'right' | 'bottom' | 'left'
  ): AlignedPlacement {
    const alignment = this.placement.endsWith('-end') ? 'end' : 'start';

    return `${side}-${alignment}`;
  }

  private async resolveElement(element: ElementReference) {
    const el = await findElement(element);

    return this.checkForSubmenuAnchor(el);
  }

  private async checkForSubmenuAnchor(element?: Element) {
    if (!element) {
      return undefined;
    }

    if (hasDropdownItemWrapperImplemented(element)) {
      const dropdownItem = await element.getDropdownItemElement();
      dropdownItem.isSubMenu = true;
      this.hostElement.style.zIndex = `var(--theme-z-index-dropdown)`;
    }

    if (element.tagName === 'IX-DROPDOWN-ITEM') {
      (element as HTMLIxDropdownItemElement).isSubMenu = true;
      this.hostElement.style.zIndex = `var(--theme-z-index-dropdown)`;
    }

    return element;
  }

  private async resolveAnchorElement() {
    if (this.anchor) {
      this.anchorElement = await this.resolveElement(this.anchor);
    } else if (this.trigger) {
      this.anchorElement = await this.resolveElement(this.trigger);
    }
  }

  @Watch('show')
  async changedShow(newShow: boolean) {
    if (!newShow) {
      dropdownController.didDismiss(this);
      if (
        this.triggerElement?.ariaHasPopup === 'menu' &&
        this.triggerElement.tagName === 'IX-DROPDOWN-ITEM'
      ) {
        this.triggerElement.ariaExpanded = 'false';
      }
      this.cleanupOnHide();
      this.showAtPosition = undefined;

      if (this.enableTopLayer) {
        await this.hideDialog();
      }

      return;
    }

    const activeElement = getDeepActiveElement();
    this.focusReturnElement =
      this.movesFocusOnOpen() && activeElement instanceof HTMLElement
        ? activeElement
        : undefined;

    await this.resolveAnchorElement();
    dropdownController.didPresent(this);
    this.registerKeyListener();
    this.configureKeyboardNavigation();
    this.configureFocusTrap();

    if (
      this.triggerElement?.ariaHasPopup === 'menu' &&
      this.triggerElement.tagName === 'IX-DROPDOWN-ITEM'
    ) {
      this.triggerElement.ariaExpanded = 'true';
    }

    if (this.enableTopLayer) {
      this.showDialog();
    }

    this.addObserverForTriggerVisibility();
    void this.applyDropdownPosition();

    if (this.movesFocusOnOpen()) {
      this.focusFirstItemOnOpen();
    }
  }

  @Watch('enableTopLayer')
  async changedEnableTopLayer(newValue: boolean, oldValue: boolean) {
    if (newValue === oldValue || !this.show) {
      return;
    }

    // Enabling is handled by componentDidRender once the dialog is mounted
    if (!newValue) {
      await this.hideDialog();
    }
  }

  private showDialog() {
    const popover = this.dialogRef.current;

    if (
      !popover?.isConnected ||
      !this.show ||
      !this.enableTopLayer ||
      popover.matches(':popover-open')
    ) {
      return;
    }

    // showPopover() moves the focus into a dialog unless it is inert, which
    // takes it from the trigger (e.g. the input of ix-select) while typing
    popover.inert = true;
    popover.showPopover();
    popover.inert = false;
  }

  /**
   * Without a trigger element there is nothing that keeps focus while the
   * dropdown is open, so focus is moved into the dropdown.
   */
  private movesFocusOnOpen() {
    return (
      this.isPositionedAtPoint() &&
      !this.disableFocusHandling &&
      !this.callbackFocusElement
    );
  }

  /**
   * Moving a visible dropdown (e.g. by another right-click) may have moved
   * focus back to the element outside of the dropdown, so take it over again.
   */
  private refocusAfterMove() {
    if (!this.movesFocusOnOpen() || this.isFocusInside()) {
      return;
    }

    // A non-focusable target (e.g. a <div>) drops focus to the body, keep
    // returning it to the original element in that case
    if (!this.isFocusLost()) {
      const activeElement = getDeepActiveElement();
      if (!(activeElement instanceof HTMLElement)) {
        return;
      }
      this.focusReturnElement = activeElement;
    }

    removeVisibleFocus();
    void this.clearActiveDescendant();
    this.clearRovingTabindexState();
    this.focusFirstItemOnOpen();
  }

  private focusFirstItemOnOpen() {
    requestAnimationFrameNoNgZone(() => {
      if (!this.show) {
        return;
      }

      if (this.isRovingTabindex) {
        this.initializeRovingTabindex(this.itemsHost, 'first', {
          focusCheckedItem: this.focusCheckedItem,
        });
        return;
      }

      // Items only receive visual focus, so the host keeps DOM focus
      // to receive keyboard events (like a trigger element would)
      this.focusHostAndFirstItem();
    });
  }

  override isAriaActiveDescendantActive(): boolean {
    // Only applies while the dropdown itself holds DOM focus, otherwise the
    // trigger (e.g. `ix-dropdown-button`) exposes the active item
    return (
      this.show &&
      this.isPositionedAtPoint() &&
      !this.isRovingTabindex &&
      getDeepActiveElement() === this.hostElement
    );
  }

  override getControllingAriaElement(): HTMLElement {
    return this.hostElement;
  }

  private get pointPosition() {
    return this.showAtPosition ?? this.anchorPosition;
  }

  private isPositionedAtPoint() {
    // An explicit `showAt` call (e.g. on right-click) positions the dropdown
    // away from its trigger, so the trigger does not hold focus
    return (
      !!this.showAtPosition || (!!this.anchorPosition && !this.triggerElement)
    );
  }

  /**
   * DOM focus stays on the dropdown host while the items only receive
   * visual focus (active-descendant mode)
   */
  private isHostFocused() {
    return this.movesFocusOnOpen() && !this.isRovingTabindex;
  }

  private closesOnTab() {
    return (
      this.disableFocusTrap === true ||
      this.isRovingTabindex ||
      dropdownController.hasPopoverAncestor(this)
    );
  }

  private focusHostAndFirstItem() {
    this.hostElement.focus({ preventScroll: true });
    focusFirstDescendant(this.itemsHost, undefined, {
      focusCheckedItem: this.focusCheckedItem,
    });
  }

  @Watch('anchorPosition')
  changedAnchorPosition() {
    if (this.show) {
      this.addObserverForTriggerVisibility();
      void this.applyDropdownPosition();
    }
  }

  @Watch('navigationMode')
  changedNavigationMode(
    newMode: 'active-descendant' | 'roving-tabindex',
    oldMode: 'active-descendant' | 'roving-tabindex'
  ) {
    if (!this.show || newMode === oldMode) {
      return;
    }

    this.keyboardNavigationCleanup?.();
    this.keyboardNavigationCleanup = undefined;
    this.focusUtilities?.destroy();
    this.focusUtilities = undefined;
    this.focusTrapSetupId++;

    dropdownController.dismissChildren(this.getId());
    this.resetForwardQueryElement();

    if (oldMode === 'roving-tabindex') {
      this.clearRovingTabindexState();
    }

    removeVisibleFocus();
    this.configureKeyboardNavigation();
    this.configureFocusTrap();

    if (this.isHostFocused()) {
      // The host only becomes focusable with the next render
      this.focusHostOnRender = true;
      return;
    }

    requestAnimationFrameNoNgZone(() => {
      if (!this.show || this.navigationMode !== newMode) {
        return;
      }

      if (this.disableFocusHandling || this.callbackFocusElement) {
        return;
      }

      if (newMode === 'roving-tabindex') {
        this.initializeRovingTabindex(this.itemsHost, 'first', {
          focusCheckedItem: this.focusCheckedItem,
        });
        return;
      }

      (
        (this.triggerElement as HTMLElement) ??
        (this.anchorElement as HTMLElement)
      )?.focus();
    });
  }

  private configureKeyboardNavigation() {
    this.keyboardNavigationCleanup?.();
    this.keyboardNavigationCleanup = undefined;

    if (!this.disableFocusHandling && !this.callbackFocusElement) {
      const getItemsHost = () => this.itemsHost;

      if (this.isRovingTabindex) {
        this.rovingTabindexHosts.add(this.itemsHost);
      }

      this.keyboardNavigationCleanup = configureKeyboardInteraction(
        getItemsHost,
        {
          // In roving-tabindex mode DOM focus moves onto the items, so keydown
          // events bubble to the items host. In active-descendant mode focus
          // stays on the trigger (or on the host if focus was moved into the
          // dropdown on open), so that element is the listener target.
          getEventListenerTarget: this.isRovingTabindex
            ? getItemsHost
            : () =>
                this.isHostFocused()
                  ? this.hostElement
                  : ((this.triggerElement as HTMLElement) ??
                    (this.anchorElement as HTMLElement)),
          onItemActivation: (event, activeElement) => {
            event.preventDefault();
            activeElement?.click();
          },
          itemTriggerKeys: this.keyboardItemTriggerKeys,
          // Read lazily so the handler can be set after the dropdown opened.
          onNavigationBoundary: (direction) =>
            this.navigationBoundaryHandler?.(direction),
          onNavigationBoundaryPendingChange: (pending) => {
            this.navigationBoundaryPending = pending;
          },
          ...(this.isRovingTabindex
            ? {
                ...createRovingTabindexInteraction(getItemsHost),
                // In roving mode focus lives on the items. Tab must leave the
                // dropdown (native tab order already skips the inactive
                // `tabindex="-1"` items) and close it, instead of being trapped.
                onTabKey: (event) => this.closeAndReleaseFocus(event),
              }
            : {
                // Without a trigger there is no trigger keydown handler that
                // closes the dropdown on Tab
                onTabKey: (event) => {
                  if (this.isHostFocused() && this.closesOnTab()) {
                    this.closeAndReleaseFocus(event);
                  }
                },
              }),
        }
      );
    }
  }

  private configureFocusTrap() {
    this.focusUtilities?.destroy();
    this.focusUtilities = undefined;
    const setupId = ++this.focusTrapSetupId;

    if (!this.disableFocusTrap && !this.isRovingTabindex) {
      void addFocusTrap(
        this.focusHost ?? this.hostElement,
        this.focusTrapOptions
      ).then((focusTrap) => {
        if (
          setupId !== this.focusTrapSetupId ||
          !this.show ||
          this.disableFocusTrap ||
          this.isRovingTabindex
        ) {
          focusTrap.destroy();
          return;
        }

        this.focusUtilities = focusTrap;
      });
    }
  }

  @Watch('show')
  async emitShowChanged(newShow: boolean) {
    requestAnimationFrameNoNgZone(() => this.showChanged.emit(newShow));
  }

  @Watch('trigger')
  changedTrigger(
    newTriggerValue: ElementReference,
    oldTriggerValue: ElementReference | undefined
  ) {
    if (newTriggerValue && newTriggerValue !== oldTriggerValue) {
      this.disposeClickListener?.();
      this.disposeClickListener = undefined;
      this.disposeKeyListener?.();
      this.disposeKeyListener = undefined;
    }

    void this.registerListener(newTriggerValue);
  }

  private applyFallbackPosition(element: HTMLElement) {
    requestAnimationFrameNoNgZone(() => {
      const referenceElement =
        this.hostElement.parentElement || this.hostElement;
      const refRect = referenceElement.getBoundingClientRect();

      const transform = `translate(${Math.round(refRect.left)}px, ${Math.round(
        refRect.top
      )}px)`;

      Object.assign(element.style, {
        top: '0',
        left: '0',
        transform,
      });
    });
  }

  private async hideDialog() {
    const popover = await this.dialogRef.waitForCurrent();

    // Top layer may have been re-enabled while waiting for the dialog
    if (this.show && this.enableTopLayer) {
      return;
    }

    if (popover?.matches(':popover-open')) {
      popover.hidePopover();
    }
  }

  private closeAndReleaseFocus(event: KeyboardEvent) {
    const hierarchy = this.getDropdownHierarchy();
    const rootDropdown = hierarchy[hierarchy.length - 1];
    const focusTarget = rootDropdown.getTabExitTarget(event);
    if (focusTarget) {
      event.preventDefault();
    }

    dropdownController.suppressTriggerFocusRestore(rootDropdown);
    dropdownController.dismiss(rootDropdown);

    if (focusTarget) {
      requestAnimationFrameNoNgZone(() => focusElement(focusTarget));
    }
  }

  suppressTriggerFocusRestore() {
    this.suppressTriggerFocusOnHide = true;
  }

  private getDropdownHierarchy() {
    const hierarchy: Dropdown[] = [this];
    let parentId = dropdownController.getParentDropdownId(this.getId());

    while (parentId) {
      const parent = dropdownController.getDropdownById(parentId);

      if (!parent) {
        break;
      }

      hierarchy.push(parent as Dropdown);
      parentId = dropdownController.getParentDropdownId(parent.getId());
    }

    return hierarchy;
  }

  private getTabExitTarget(event: KeyboardEvent) {
    // Focus was moved into the dropdown from `focusReturnElement`, so Tab
    // continues from there instead of from the trigger
    const trigger = (this.focusReturnElement ??
      this.triggerElement ??
      this.anchorElement) as HTMLElement;
    const eventTarget = event.target as Element | null;
    const leavesFocusedItem =
      eventTarget !== null &&
      closestPassShadow(eventTarget, 'ix-dropdown') !== null;

    if (event.shiftKey && leavesFocusedItem) {
      return trigger;
    }

    const parentFocusTarget = dropdownController.getParentFocusExitTarget(
      this,
      trigger,
      event.shiftKey
    );
    if (parentFocusTarget) {
      return parentFocusTarget;
    }

    return this.getAdjacentInTabOrder(trigger, event.shiftKey);
  }

  /**
   * Continue the tab order from the given element within its own focus scope
   * (shadow root or document). Only step out to the host of the scope if the
   * element is at the edge of it, e.g. for the inner button of `ix-button`.
   */
  private getAdjacentInTabOrder(
    element: HTMLElement | undefined,
    backwards: boolean
  ) {
    let reference: Element | undefined = element;

    while (reference?.isConnected) {
      const root = reference.getRootNode();
      const isShadowScope = root instanceof ShadowRoot;
      const tabOrder = sortByTabOrder(
        queryElements(
          isShadowScope ? root : document.body,
          focusableQueryString
        ).filter(
          (candidate) =>
            closestPassShadow(candidate, 'ix-dropdown') === null &&
            candidate.getClientRects().length > 0
        )
      );

      const target = this.getAdjacentInScope(tabOrder, reference, backwards);
      if (target || !isShadowScope) {
        return target;
      }

      reference = root.host;
    }

    return undefined;
  }

  private getAdjacentInScope(
    tabOrder: HTMLElement[],
    reference: Element,
    backwards: boolean
  ) {
    const index = tabOrder.indexOf(reference as HTMLElement);
    if (index !== -1) {
      return tabOrder[index + (backwards ? -1 : 1)];
    }

    // The reference itself is not focusable (e.g. a host that delegates
    // focus), so continue from its position in the scope instead
    const root = reference.getRootNode();
    const position = backwards
      ? Node.DOCUMENT_POSITION_PRECEDING
      : Node.DOCUMENT_POSITION_FOLLOWING;
    const candidates = tabOrder.filter(
      (candidate) =>
        candidate.getRootNode() === root &&
        !reference.contains(candidate) &&
        (reference.compareDocumentPosition(candidate) & position) !== 0
    );

    return backwards ? candidates[candidates.length - 1] : candidates[0];
  }

  private initializeRovingTabindex(
    host: HTMLElement,
    position: 'first' | 'last',
    options?: { focusCheckedItem?: boolean }
  ) {
    this.rovingTabindexHosts.add(host);
    initRovingTabindex(host, position, options);
  }

  private clearRovingTabindexState() {
    this.rovingTabindexHosts.forEach((host) => clearRovingTabindex(host));
    this.rovingTabindexHosts.clear();
  }

  private cleanupOnHide() {
    this.disconnectObserverForTriggerVisibility();
    this.destroyAutoUpdate();
    this.keyboardNavigationCleanup?.();
    this.keyboardNavigationCleanup = undefined;
    this.focusUtilities?.destroy();
    this.focusUtilities = undefined;
    this.focusTrapSetupId++;

    this.clearRovingTabindexState();

    this.resetForwardQueryElement();

    removeVisibleFocus();
    void this.clearActiveDescendant();

    if (this.suppressTriggerFocusOnHide) {
      this.suppressTriggerFocusOnHide = false;
    } else if (this.focusReturnElement) {
      // Focus was moved into the dropdown on open, return it regardless of
      // the input modality unless the user moved it somewhere else meanwhile
      const focusReturnElement = this.focusReturnElement;
      requestAnimationFrameNoNgZone(() => {
        if (this.isFocusLostOrInside()) {
          focusReturnElement.focus({ preventScroll: true });
        }
      });
    } else if (!this.disableFocusTrap && hasKeyboardMode()) {
      // Restore focus to trigger element
      requestAnimationFrameNoNgZone(() => {
        (this.triggerElement as HTMLElement)?.focus();
      });
    }

    this.focusReturnElement = undefined;
  }

  private isFocusLostOrInside() {
    return this.isFocusLost() || this.isFocusInside();
  }

  private isFocusLost() {
    const activeElement = getDeepActiveElement();
    return !activeElement || activeElement === document.body;
  }

  private isFocusInside() {
    const activeElement = getDeepActiveElement();
    return (
      !!activeElement &&
      closestPassShadow(
        activeElement,
        `[data-ix-dropdown="${this.dropdownElementId}"]`
      ) !== null
    );
  }

  private destroyAutoUpdate() {
    if (this.autoUpdateCleanup) {
      this.autoUpdateCleanup();
      this.autoUpdateCleanup = undefined;
    }
  }

  private isAnchorSubmenu(): boolean {
    if (!hasDropdownItemWrapperImplemented(this.anchorElement)) {
      // Is no official dropdown-item, but check if any dropdown-item
      // is placed somewhere up the DOM
      return !!this.anchorElement?.closest('ix-dropdown-item');
    }

    return true;
  }

  private async applyDropdownPosition() {
    const targetElement: HTMLElement = this.enableTopLayer
      ? await this.dialogRef.waitForCurrent()
      : this.hostElement;

    if (!this.show) {
      return;
    }

    if (!targetElement) {
      return;
    }

    const pointPosition = this.pointPosition;
    const referenceElement: ReferenceElement | undefined = pointPosition
      ? createPointReference(pointPosition)
      : this.anchorElement;

    if (!referenceElement) {
      this.applyFallbackPosition(targetElement);
      return;
    }

    const isSubmenu = !pointPosition && this.isAnchorSubmenu();

    let strategy: 'fixed' | 'absolute' = this.positioningStrategy;

    if (this.enableTopLayer) {
      // Popover API only supports fixed positioning
      strategy = 'fixed';
    }

    let positionConfig: Partial<ComputePositionConfig> = {
      strategy,
      middleware: [],
    };

    if (!this.suppressAutomaticPlacement) {
      positionConfig.middleware?.push(
        flip({ fallbackStrategy: 'initialPlacement' })
      );
    }

    let placement = this.placement;

    // The fallback placement reacts to a clipped trigger and does not apply
    // when positioned at a point
    if (
      this.suppressTriggerVisibilityCheck === false &&
      this.fallbackPlacement &&
      !pointPosition
    ) {
      placement = this.fallbackPlacement;
    }

    positionConfig.placement = isSubmenu ? 'right-start' : placement;

    positionConfig.middleware = [
      ...(positionConfig.middleware?.filter(Boolean) || []),
      // A point reference has no client rects to pick from
      ...(pointPosition ? [] : [inline()]),
      shift(),
    ];

    if (this.offset) {
      positionConfig.middleware.push(offset(this.offset));
    }

    this.destroyAutoUpdate();

    this.autoUpdateCleanup = autoUpdate(
      referenceElement,
      targetElement,
      async () => {
        // Re-evaluate trigger clipping on every scroll or resize
        this.refreshObserverForTriggerVisibility();

        const computeResponse = await computePosition(
          referenceElement,
          targetElement,
          positionConfig
        );

        this.hostElement.dataset.ixDropdownPlacement =
          computeResponse.placement;

        Object.assign(targetElement.style, {
          top: '0',
          left: '0',
          transform: `translate(${Math.round(computeResponse.x)}px,${Math.round(
            computeResponse.y
          )}px)`,
        });

        if (this.overwriteDropdownStyle) {
          const overwriteStyle = await this.overwriteDropdownStyle({
            dropdownRef: targetElement,
            triggerRef: this.triggerElement as HTMLElement,
          });

          Object.assign(targetElement.style, overwriteStyle);
        }
      },
      {
        ancestorResize: true,
        ancestorScroll: true,
        elementResize: true,
      }
    );
  }

  override async componentDidLoad() {
    if (!this.trigger) {
      return;
    }

    this.changedTrigger(this.trigger, undefined);
  }

  override async componentDidRender() {
    if (this.focusHostOnRender) {
      this.focusHostOnRender = false;
      if (this.show) {
        this.focusHostAndFirstItem();
      }
    }

    if (this.enableTopLayer) {
      this.showDialog();
    }

    await this.applyDropdownPosition();
    await this.resolveAnchorElement();
  }

  private isTriggerElement(element: HTMLElement) {
    const trigger = !!element.hasAttribute('data-ix-dropdown-trigger');

    return trigger;
  }

  /**
   * While keyboard navigation waits for more items to render, clicks are
   * discarded like keys are: they must neither activate an item nor close the
   * dropdown as an inside click.
   */
  private onDropdownClickCapture(event: PointerEvent) {
    if (!this.navigationBoundaryPending) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  }

  private onDropdownClick(event: PointerEvent) {
    // Dialog and host both listen when the top layer is enabled
    if (this.handledClicks.has(event)) {
      return;
    }
    this.handledClicks.add(event);

    if (
      dropdownController.pathIncludesChildOverlay(this, event.composedPath())
    ) {
      const childDropdownTrigger = dropdownController.pathIncludesTrigger(
        event.composedPath()
      );
      if (
        childDropdownTrigger &&
        childDropdownTrigger !== this.triggerElement
      ) {
        event.preventDefault();
      }
      return;
    }

    const target = dropdownController.pathIncludesTrigger(event.composedPath());
    if (target) {
      if (target !== this.triggerElement) {
        event.preventDefault();
      }

      if (this.isTriggerElement(target)) {
        if (this.closeBehavior === 'outside') {
          event.preventDefault();
        }
        return;
      }
    } else if (
      this.triggerHost &&
      event.composedPath().includes(this.triggerHost)
    ) {
      // Same as when the host was the trigger and toggled on bubbling clicks
      if (this.closeBehavior === 'outside') {
        event.preventDefault();
      } else if (!event.defaultPrevented) {
        this.toggleController();
      }
      // Safari does not focus native buttons on click
      if (this.isFocusLost()) {
        this.getTriggerElement()?.focus({ preventScroll: true });
      }
      return;
    }

    if (
      !event.defaultPrevented &&
      (this.closeBehavior === 'inside' || this.closeBehavior === 'both')
    ) {
      dropdownController.dismissAll([this.getId()], this.ignoreRelatedSubmenu);
      return;
    }

    dropdownController.dismissOthers(this.getId());
  }

  /**
   * Update position of dropdown
   */
  @Method()
  async updatePosition() {
    this.applyDropdownPosition();
  }

  /**
   * Show the dropdown at the given absolute point in viewport coordinates
   * (not relative to a parent element), e.g. at `clientX`/`clientY` of a `contextmenu` event.
   * Moves an already visible dropdown. The position takes precedence over
   * `anchorPosition`, `anchor` and `trigger` until the dropdown is hidden.
   *
   * @param x Absolute horizontal viewport coordinate in pixels
   * @param y Absolute vertical viewport coordinate in pixels
   *
   * @since 6.0.0
   */
  @Method()
  async showAt(x: number, y: number) {
    this.showAtPosition = { x, y };

    if (this.isPresent()) {
      this.changedAnchorPosition();
      this.refocusAfterMove();
      return;
    }

    dropdownController.present(this);

    if (!this.isPresent()) {
      // Opening was prevented via `showChange`
      this.showAtPosition = undefined;
      return;
    }

    dropdownController.dismissOthers(this.getId());
  }

  @Listen('ix-open-submenu')
  openSubmenu(event: CustomEvent<{ activeElement: HTMLElement }>) {
    const submenuIds = this.getAssignedSubmenuIds();

    if (submenuIds.length === 0) {
      return;
    }

    const dropdown = dropdownController.getDropdownById(submenuIds[0]);

    if (!dropdown) {
      return;
    }

    event.detail.activeElement.classList.add(
      'ix-dropdown-submenu-trigger-active'
    );
    const submenu = dropdown as Dropdown;
    dropdownController.present(submenu);

    this.forwardQueryElement = submenu.hostElement;

    requestAnimationFrameNoNgZone(() => {
      if (!submenu.isPresent()) {
        return;
      }

      if (
        submenu.isRovingTabindex &&
        !submenu.disableFocusHandling &&
        !submenu.callbackFocusElement
      ) {
        submenu.initializeRovingTabindex(submenu.itemsHost, 'first', {
          focusCheckedItem: submenu.focusCheckedItem,
        });
        return;
      }

      focusFirstDescendant(submenu.itemsHost);
    });
  }

  @Listen('ix-close-submenu')
  closeSubmenu() {
    const parent = dropdownController.getParentDropdownId(this.getId());

    if (parent) {
      const parentDropdown = dropdownController.getDropdownById(parent);
      const activeTriggers = queryElements(
        parentDropdown?.hostElement,
        '.ix-dropdown-submenu-trigger-active'
      );

      dropdownController.dismissChildren(parent);

      if (parentDropdown && activeTriggers.length > 0) {
        const activeTrigger = activeTriggers[0];
        activeTrigger.classList.remove('ix-dropdown-submenu-trigger-active');

        void (
          parentDropdown.hostElement as HTMLIxDropdownElement
        ).resetForwardQueryElement();

        requestAnimationFrameNoNgZone(() => {
          focusElementInContext(activeTrigger, parentDropdown.hostElement);
        });
      }
    }
  }

  /**@internal */
  @Method()
  resetForwardQueryElement() {
    this.forwardQueryElement = null;
  }

  override render() {
    const ariaAttributes: A11yAttributes = {};
    if (this.triggerElement?.tagName === 'IX-DROPDOWN-ITEM') {
      ariaAttributes['aria-labelledby'] = this.triggerElement.id;
      ariaAttributes['aria-owns'] = this.triggerElement.id;
      ariaAttributes['role'] = 'menu';
    } else if (this.hostRole) {
      ariaAttributes['role'] = this.hostRole;
    }

    const role =
      ariaAttributes['role'] ?? this.hostElement.getAttribute('role');
    // `aria-modal` is only valid for dialog roles, e.g. not for `role="menu"`
    const isDialogRole = !role || role === 'dialog' || role === 'alertdialog';

    return (
      <Host
        {...ariaAttributes}
        aria-busy={this.navigationBoundaryPending ? 'true' : undefined}
        tabindex={this.isHostFocused() ? -1 : undefined}
        aria-modal={isDialogRole ? 'true' : undefined}
        data-ix-dropdown={this.dropdownElementId}
        data-ix-focus-trap
        class={{
          'dropdown-menu': true,
          'top-layer': this.enableTopLayer,
          show: this.show,
          // overflow handling not needed when using top-layer
          overflow: !this.suppressOverflowBehavior && !this.enableTopLayer,
        }}
        style={
          this.enableTopLayer
            ? {}
            : {
                margin: '0',
                minWidth: '0px',
                position: this.positioningStrategy,
              }
        }
        onClickCapture={(event: PointerEvent) =>
          this.onDropdownClickCapture(event)
        }
        onClick={(event: PointerEvent) => this.onDropdownClick(event)}
        onKeyDown={(event: KeyboardEvent) => this.onDropdownKeydown(event)}
      >
        {this.enableTopLayer ? (
          <dialog
            role="presentation"
            ref={this.dialogRef}
            class={{
              dialog: true,
              overflow: !this.suppressOverflowBehavior,
            }}
            popover="manual"
            onClick={(event: PointerEvent) => this.onDropdownClick(event)}
          >
            <div class="dropdown-container">
              {this.header && <div class="dropdown-header">{this.header}</div>}
              {this.show && <slot></slot>}
            </div>
          </dialog>
        ) : (
          <div style={{ display: 'contents' }} role="presentation">
            {this.header && <div class="dropdown-header">{this.header}</div>}
            {this.show && <slot></slot>}
          </div>
        )}
      </Host>
    );
  }
}
