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
  Event,
  EventEmitter,
  h,
  Host,
  Prop,
  Watch,
} from '@stencil/core';
import { createMutationObserver } from '../utils/mutation-observer';
import type {
  ListDragBehavior,
  ListItemGap,
  ListItemOrderChangeEvent,
  ListItemTransferEvent,
} from './list.types';
import type {
  ListItemActionSlotAlignment,
  ListItemVariant,
} from '../list-item/list-item.types';

const actionFocusableSelector = [
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  '[contenteditable]',
  '[tabindex]',
  'ix-button',
  'ix-checkbox',
  'ix-dropdown-button',
  'ix-icon-button',
  'ix-split-button',
  'ix-toggle',
].join(',');

type InheritedItemProperty =
  | 'variant'
  | 'active'
  | 'disabled'
  | 'checkbox'
  | 'actionOnHover'
  | 'actionSlotAlignment'
  | 'divider';

type ItemFocusGroup = 'primaryControls' | 'actions';

interface ItemFocusState {
  primaryControls?: HTMLElement;
  actions?: HTMLElement;
}

const inheritedItemProperties: Array<{
  property: InheritedItemProperty;
  attribute: string;
}> = [
  { property: 'variant', attribute: 'variant' },
  { property: 'active', attribute: 'active' },
  { property: 'disabled', attribute: 'disabled' },
  { property: 'checkbox', attribute: 'checkbox' },
  { property: 'actionOnHover', attribute: 'action-on-hover' },
  {
    property: 'actionSlotAlignment',
    attribute: 'action-slot-alignment',
  },
  { property: 'divider', attribute: 'divider' },
];

const itemPropertyDefaults: Required<
  Pick<HTMLIxListItemElement, InheritedItemProperty>
> = {
  variant: 'filled',
  active: false,
  disabled: false,
  checkbox: false,
  actionOnHover: false,
  actionSlotAlignment: 'center',
  divider: false,
};

// Shared across lists so inherited defaults survive moving an item between lists.
const inheritedItemValues = new WeakMap<
  HTMLIxListItemElement,
  Partial<
    Record<
      InheritedItemProperty,
      ListItemVariant | ListItemActionSlotAlignment | boolean
    >
  >
>();
const overriddenItemProperties = new WeakMap<
  HTMLIxListItemElement,
  Set<InheritedItemProperty>
>();
const draggedItems = new WeakSet<HTMLIxListItemElement>();

const getListItems = (list: Element) =>
  Array.from(list.children).filter(
    (element): element is HTMLIxListItemElement =>
      element.tagName === 'IX-LIST-ITEM'
  );

const autoScrollEdge = 32;
const autoScrollStep = 8;

/**
 * @documentation https://ix.siemens.io/docs/components/list/guide.md
 * @figma-main-component-id 124354:231473
 * @slot default - List items and optional group separators.
 * @since 6.0.0
 */

@Component({
  tag: 'ix-list',
  styleUrl: 'list.scss',
  shadow: true,
})
export class List {
  @Element() hostElement!: HTMLIxListElement;

  /**
   * Display dividers between direct list items with the `ghost` variant.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) divider = false;

  /**
   * Space between direct list items.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) itemGap: ListItemGap = 'sm';

  /**
   * Default visual variant for list items that do not define their own variant.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) variant?: ListItemVariant;

  /**
   * Enable activation for list items that do not define their own setting.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) active?: boolean;

  /**
   * Default disabled state for list items that do not define their own state.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Display selection checkboxes on list items that do not define their own setting.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) checkbox?: boolean;

  /**
   * Show action content on hover or focus for list items that do not define their own setting.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) actionOnHover?: boolean;

  /**
   * Default action slot alignment for list items that do not define their own setting.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) actionSlotAlignment?: ListItemActionSlotAlignment;

  /**
   * Enable drag-and-drop reordering of direct list items.
   * @since 6.0.0
   */
  // eslint-disable-next-line @stencil-community/reserved-member-names -- Public API intentionally follows the native draggable name.
  @Prop({ reflect: true }) draggable = false;

  /**
   * Visual behavior used while dragging a list item.
   * @since 6.0.0
   */
  @Prop({ reflect: true }) dragBehavior: ListDragBehavior = 'dynamic';

  /**
   * Name of the drag group. Items can be dragged between draggable lists that share the same drag group.
   * While an item is lifted with the keyboard, ArrowLeft and ArrowRight move it to the previous or next list of the group.
   * @since 6.2.0
   */
  @Prop({ reflect: true }) dragGroup?: string;

  /**
   * i18n fallback label for list items without a label.
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-list-item' }) i18nListItem = 'List item';

  /**
   * i18n announcement when a list item is lifted for reordering.
   * Use `{item}` for the item label.
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-reorder-lifted' }) i18nReorderLifted =
    '{item} lifted. Use arrow keys to move, Enter or Space to drop, and Escape to cancel.';

  /**
   * i18n announcement when a list item changes position.
   * Use `{item}`, `{position}`, and `{total}` placeholders.
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-reorder-position' }) i18nReorderPosition =
    '{item}, position {position} of {total}';

  /**
   * i18n announcement when a reordered list item is dropped.
   * Use `{item}`, `{position}`, and `{total}` placeholders.
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-reorder-dropped' }) i18nReorderDropped =
    '{item} dropped at position {position} of {total}.';

  /**
   * i18n announcement when list item reordering is cancelled.
   * Use `{item}` for the item label.
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-reorder-cancelled' }) i18nReorderCancelled =
    '{item} reorder cancelled.';

  /**
   * i18n announcement when a list item is moved to another list of the same drag group.
   * Use `{item}`, `{list}`, `{position}`, and `{total}` placeholders. `{list}` is the `aria-label` of the target list.
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-reorder-transferred' }) i18nReorderTransferred =
    '{item} moved to another list, position {position} of {total}.';

  /**
   * Emitted after a list item has been reordered.
   * @since 6.0.0
   */
  @Event() itemOrderChange!: EventEmitter<ListItemOrderChangeEvent>;

  /**
   * Emitted by the source list after a list item has been dropped into another list of the same drag group.
   * Call `preventDefault()` to move the item back to its original position, for example when the application state renders the lists.
   * @since 6.2.0
   */
  @Event() itemTransfer!: EventEmitter<ListItemTransferEvent>;

  private activeItem?: HTMLIxListItemElement;
  private draggedItem?: HTMLIxListItemElement;
  private dragMode?: 'keyboard' | 'pointer';
  private dragOriginalIndex = -1;
  private dragOriginalNextSibling: ChildNode | null = null;
  private dragPlaceholder?: HTMLDivElement;
  private dragPointerId?: number;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragViewportToLocal = {
    xx: 1,
    xy: 0,
    yx: 0,
    yy: 1,
  };
  private itemsSynchronized = false;
  private readonly itemFocusStates = new WeakMap<
    HTMLIxListItemElement,
    ItemFocusState
  >();
  private readonly mutationObserver = createMutationObserver(() => {
    if (this.itemsSynchronized) {
      this.synchronizeItems();
    }
  });

  connectedCallback() {
    this.mutationObserver.observe(this.hostElement, {
      attributeFilter: [
        'action-on-hover',
        'action-slot-alignment',
        'active',
        'checkbox',
        'disabled',
        'divider',
        'hidden',
        'slot',
        'variant',
      ],
      attributes: true,
      childList: true,
      subtree: true,
    });
  }

  componentDidLoad() {
    this.synchronizeItems();
    this.mutationObserver.takeRecords();
    this.itemsSynchronized = true;
  }

  disconnectedCallback() {
    this.mutationObserver.disconnect();
  }

  @Watch('draggable')
  protected draggableChanged() {
    if (!this.draggable && this.draggedItem) {
      this.cancelReorder();
    }
    this.synchronizeItems();
  }

  @Watch('dragBehavior')
  protected dragBehaviorChanged() {
    if (this.draggedItem) {
      this.cancelReorder();
    }
  }

  @Watch('variant')
  @Watch('active')
  @Watch('disabled')
  @Watch('checkbox')
  @Watch('actionOnHover')
  @Watch('actionSlotAlignment')
  @Watch('divider')
  protected itemDefaultsChanged() {
    this.synchronizeItems();
  }

  private get items() {
    return getListItems(this.hostElement);
  }

  private isDropList(list: HTMLIxListElement) {
    return (
      list === this.hostElement ||
      (!!this.dragGroup && list.draggable && list.dragGroup === this.dragGroup)
    );
  }

  private getDropLists() {
    if (!this.dragGroup) {
      return [this.hostElement];
    }

    const root = this.hostElement.getRootNode() as Document | ShadowRoot;
    return Array.from(root.querySelectorAll('ix-list')).filter((list) =>
      this.isDropList(list)
    );
  }

  private findDropList(clientX: number, clientY: number) {
    const currentDropList =
      (this.dragPlaceholder?.parentElement as HTMLIxListElement | null) ??
      this.hostElement;
    if (!this.dragGroup) {
      return currentDropList;
    }

    const root = this.hostElement.getRootNode() as Document | ShadowRoot;
    for (const element of root.elementsFromPoint(clientX, clientY)) {
      const list = element.closest('ix-list');
      if (list && this.isDropList(list)) {
        return list;
      }
    }
    return currentDropList;
  }

  private get enabledItems() {
    return this.items.filter((item) => !item.disabled && !item.hidden);
  }

  private getItemFromEvent(event: Event) {
    return event
      .composedPath()
      .find(
        (element): element is HTMLIxListItemElement =>
          element instanceof HTMLElement &&
          element.tagName === 'IX-LIST-ITEM' &&
          element.parentElement === this.hostElement
      );
  }

  private getPrimaryAction(item: HTMLIxListItemElement) {
    return item.shadowRoot?.querySelector<HTMLButtonElement>('.primary-action');
  }

  private getDragGripper(item: HTMLIxListItemElement) {
    return item.shadowRoot?.querySelector<HTMLButtonElement>('.drag-gripper');
  }

  private getSelectionCheckbox(item: HTMLIxListItemElement) {
    return item.shadowRoot
      ?.querySelector<HTMLIxCheckboxElement>('.selection-checkbox')
      ?.shadowRoot?.querySelector<HTMLInputElement>('input[type="checkbox"]');
  }

  private announce(item: HTMLIxListItemElement, message: string) {
    const announcement =
      item.shadowRoot?.querySelector<HTMLElement>('.drag-announcement');
    if (announcement) {
      announcement.textContent = message;
    }
  }

  private setItemReorderState(
    item: HTMLIxListItemElement,
    reordering: boolean
  ) {
    item.dispatchEvent(
      new CustomEvent<boolean>('ixListItemReorderStateChange', {
        detail: reordering,
      })
    );
  }

  private getPrimaryControlElements(item: HTMLIxListItemElement) {
    const dragGripper = this.getDragGripper(item);
    const selectionCheckbox = this.getSelectionCheckbox(item);

    return [
      dragGripper && !dragGripper.disabled ? dragGripper : undefined,
      selectionCheckbox && !selectionCheckbox.disabled
        ? selectionCheckbox
        : undefined,
    ].filter((element): element is HTMLButtonElement | HTMLInputElement =>
      Boolean(element)
    );
  }

  private getActionElements(item: HTMLIxListItemElement) {
    const slotElements = Array.from(
      item.querySelectorAll<HTMLElement>(':scope > [slot="action"]')
    );

    return slotElements
      .flatMap((element) => {
        if (element.matches(actionFocusableSelector)) {
          return [element];
        }

        return Array.from(
          element.querySelectorAll<HTMLElement>(actionFocusableSelector)
        );
      })
      .filter((element) => {
        const disableableElement = element as HTMLElement & {
          disabled?: boolean;
        };
        return !disableableElement.disabled;
      });
  }

  private setElementTabIndex(element: HTMLElement, tabIndex: number) {
    element.tabIndex = tabIndex;

    const shadowFocusTargets = Array.from(
      element.shadowRoot?.querySelectorAll<HTMLElement>(
        actionFocusableSelector
      ) ?? []
    );
    shadowFocusTargets.forEach((target, index) => {
      this.setElementTabIndex(target, index === 0 ? tabIndex : -1);
    });
  }

  private setFocusGroupTabOrder(
    item: HTMLIxListItemElement,
    group: ItemFocusGroup,
    elements: HTMLElement[],
    isActive: boolean
  ) {
    let focusState = this.itemFocusStates.get(item);
    if (!focusState) {
      focusState = {};
      this.itemFocusStates.set(item, focusState);
    }

    if (!focusState[group] || !elements.includes(focusState[group])) {
      focusState[group] = elements[0];
    }

    elements.forEach((element) => {
      this.setElementTabIndex(
        element,
        isActive && element === focusState[group] ? 0 : -1
      );
    });
  }

  private applyItemDefaults(item: HTMLIxListItemElement) {
    let overriddenProperties = overriddenItemProperties.get(item);
    let inheritedValues = inheritedItemValues.get(item);

    if (!overriddenProperties) {
      overriddenProperties = new Set(
        inheritedItemProperties
          .filter(({ attribute }) => item.hasAttribute(attribute))
          .map(({ property }) => property)
      );
      overriddenItemProperties.set(item, overriddenProperties);
    }

    if (!inheritedValues) {
      inheritedValues = {};
      inheritedItemValues.set(item, inheritedValues);
    }

    inheritedItemProperties.forEach(({ property }) => {
      if (overriddenProperties.has(property)) {
        return;
      }

      const inheritedValue = inheritedValues[property];
      if (inheritedValue !== undefined && item[property] !== inheritedValue) {
        overriddenProperties.add(property);
        delete inheritedValues[property];
        return;
      }

      const listValue = this[property];
      if (listValue === undefined) {
        if (inheritedValue !== undefined) {
          const defaultValue = itemPropertyDefaults[property];
          if (item[property] !== defaultValue) {
            item[property] = defaultValue as never;
          }
          delete inheritedValues[property];
        }
        return;
      }

      if (item[property] !== listValue) {
        item[property] = listValue as never;
      }
      inheritedValues[property] = listValue;
    });
  }

  private synchronizeItems() {
    this.items.forEach((item) => this.applyItemDefaults(item));
    const enabledItems = this.enabledItems;

    if (!this.activeItem || !enabledItems.includes(this.activeItem)) {
      this.activeItem = enabledItems[0];
    }

    this.items.forEach((item) => {
      const isActive =
        item === this.activeItem && !item.disabled && !item.hidden;
      item.toggleAttribute('data-list-draggable', this.draggable);
      item.tabIndex = isActive ? 0 : -1;
      const primaryAction = this.getPrimaryAction(item);
      if (primaryAction) {
        primaryAction.tabIndex = isActive ? 0 : -1;
      }
      const gripper = this.getDragGripper(item);
      if (gripper) {
        const isGripperEnabled = Boolean(
          this.draggable && !item.disabled && !item.hidden
        );
        gripper.disabled = !isGripperEnabled;
      }
      this.setFocusGroupTabOrder(
        item,
        'primaryControls',
        this.getPrimaryControlElements(item),
        isActive
      );
      this.setFocusGroupTabOrder(
        item,
        'actions',
        this.getActionElements(item),
        isActive
      );
    });
  }

  private getItemLabel(item: HTMLIxListItemElement) {
    return item.label || this.i18nListItem;
  }

  private formatI18n(
    template: string,
    placeholders: Record<string, string | number>
  ) {
    return Object.entries(placeholders).reduce(
      (message, [placeholder, value]) =>
        message.split(`{${placeholder}}`).join(String(value)),
      template
    );
  }

  private announcePosition(item: HTMLIxListItemElement) {
    const items = item.parentElement ? getListItems(item.parentElement) : [];
    this.announce(
      item,
      this.formatI18n(this.i18nReorderPosition, {
        item: this.getItemLabel(item),
        position: items.indexOf(item) + 1,
        total: items.length,
      })
    );
  }

  private beginReorder(
    item: HTMLIxListItemElement,
    mode: 'keyboard' | 'pointer'
  ) {
    if (!this.draggable || item.disabled || item.hidden || this.draggedItem) {
      return false;
    }

    this.draggedItem = item;
    this.dragMode = mode;
    this.dragOriginalIndex = this.items.indexOf(item);
    this.dragOriginalNextSibling = item.nextSibling;
    draggedItems.add(item);
    this.setItemReorderState(item, true);
    this.announce(
      item,
      this.formatI18n(this.i18nReorderLifted, {
        item: this.getItemLabel(item),
      })
    );
    if (mode === 'keyboard') {
      // Item-level listeners keep control of the drag while the item sits in another list.
      item.addEventListener('keydown', this.handleDraggedItemKeyDown, true);
      item.addEventListener('focusout', this.handleDraggedItemFocusOut);
      this.getDragGripper(item)?.focus({ preventScroll: true });
    }
    return true;
  }

  private createDragPlaceholder(item: HTMLIxListItemElement, clientY: number) {
    const itemBounds = item.getBoundingClientRect();
    const itemWidth = item.offsetWidth;
    const placeholder = document.createElement('div');
    placeholder.className = 'ix-list-drag-placeholder';
    placeholder.setAttribute('aria-hidden', 'true');
    placeholder.classList.toggle(
      'separator',
      this.dragBehavior === 'separator'
    );
    if (this.dragBehavior === 'dynamic') {
      placeholder.style.height = `${itemBounds.height}px`;
    }
    this.hostElement.insertBefore(placeholder, item);
    this.dragPlaceholder = placeholder;

    if (this.dragBehavior === 'dynamic') {
      item.style.setProperty('--ix-list-drag--left', '0px');
      item.style.setProperty('--ix-list-drag--top', '0px');
      item.style.setProperty('--ix-list-drag--width', `${itemWidth}px`);
      item.classList.add('pointer-dragging');

      // Measure the local axes because transformed containing blocks can cross shadow boundaries.
      const origin = item.getBoundingClientRect();
      item.style.setProperty('--ix-list-drag--left', '1px');
      const localX = item.getBoundingClientRect();
      item.style.setProperty('--ix-list-drag--left', '0px');
      item.style.setProperty('--ix-list-drag--top', '1px');
      const localY = item.getBoundingClientRect();

      const xAxisX = localX.left - origin.left;
      const xAxisY = localX.top - origin.top;
      const yAxisX = localY.left - origin.left;
      const yAxisY = localY.top - origin.top;
      const determinant = xAxisX * yAxisY - yAxisX * xAxisY;

      if (Math.abs(determinant) > Number.EPSILON) {
        this.dragViewportToLocal = {
          xx: yAxisY / determinant,
          xy: -yAxisX / determinant,
          yx: -xAxisY / determinant,
          yy: xAxisX / determinant,
        };
      }

      const initialPosition = this.getLocalDragCoordinates(
        itemBounds.left - origin.left,
        itemBounds.top - origin.top
      );
      item.style.setProperty('--ix-list-drag--left', `${initialPosition.x}px`);
      item.style.setProperty('--ix-list-drag--top', `${initialPosition.y}px`);
    } else {
      this.movePlaceholder(clientY);
    }
  }

  private getLocalDragCoordinates(viewportX: number, viewportY: number) {
    const { xx, xy, yx, yy } = this.dragViewportToLocal;
    return {
      x: xx * viewportX + xy * viewportY,
      y: yx * viewportX + yy * viewportY,
    };
  }

  private scrollDropListEdge(dropList: HTMLIxListElement, clientY: number) {
    const scroller = dropList.shadowRoot?.querySelector<HTMLElement>('.list');
    if (!scroller) {
      return;
    }

    const bounds = scroller.getBoundingClientRect();
    const edge = Math.min(autoScrollEdge, bounds.height / 4);
    if (clientY < bounds.top + edge) {
      scroller.scrollTop -= autoScrollStep;
    } else if (clientY > bounds.bottom - edge) {
      scroller.scrollTop += autoScrollStep;
    }
  }

  private movePlaceholder(
    clientY: number,
    dropList: HTMLIxListElement = this.hostElement
  ) {
    const item = this.draggedItem;
    const placeholder = this.dragPlaceholder;
    if (!item || !placeholder) {
      return;
    }

    const dropListItems = getListItems(dropList);
    const candidates = dropListItems.filter(
      (candidate) => candidate !== item && !candidate.hidden
    );
    const beforeItem = candidates.find((candidate) => {
      const bounds = candidate.getBoundingClientRect();
      return clientY < bounds.top + bounds.height / 2;
    });

    if (beforeItem) {
      dropList.insertBefore(placeholder, beforeItem);
    } else {
      dropList.appendChild(placeholder);
    }

    if (this.dragBehavior === 'separator') {
      const list = dropList.shadowRoot?.querySelector<HTMLElement>('.list');
      if (!list) {
        return;
      }

      const visibleItems = dropListItems.filter(
        (candidate) => !candidate.hidden
      );
      const beforeIndex = beforeItem
        ? visibleItems.indexOf(beforeItem)
        : visibleItems.length;
      const previousItem = visibleItems[beforeIndex - 1];
      const listBounds = list.getBoundingClientRect();
      const beforeBounds = beforeItem?.getBoundingClientRect();
      const previousBounds = previousItem?.getBoundingClientRect();
      const boundary = beforeBounds
        ? previousBounds
          ? (previousBounds.bottom + beforeBounds.top) / 2
          : beforeBounds.top
        : (previousBounds?.bottom ?? listBounds.top);
      const top = boundary - listBounds.top + list.scrollTop;
      const containedTop = Math.min(
        Math.max(top, 0),
        Math.max(list.scrollHeight - 1, 0)
      );
      placeholder.style.setProperty(
        '--ix-list-drag-separator--top',
        `${containedTop}px`
      );
    }
  }

  private moveKeyboardItem(item: HTMLIxListItemElement, offset: number) {
    const list = item.parentElement;
    if (!list) {
      return;
    }

    const items = getListItems(list);
    const currentIndex = items.indexOf(item);
    const newIndex = Math.min(
      Math.max(currentIndex + offset, 0),
      items.length - 1
    );
    const target = items[newIndex];

    if (!target || target === item) {
      return;
    }

    if (offset < 0) {
      list.insertBefore(item, target);
    } else {
      list.insertBefore(item, target.nextSibling);
    }

    if (list === this.hostElement) {
      this.activeItem = item;
      this.synchronizeItems();
    }
    this.getDragGripper(item)?.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'nearest' });
    this.announcePosition(item);
  }

  private moveKeyboardItemToList(item: HTMLIxListItemElement, offset: number) {
    const currentList = item.parentElement as HTMLIxListElement | null;
    const dropLists = this.getDropLists();
    const currentListIndex = currentList ? dropLists.indexOf(currentList) : -1;
    const targetList =
      currentListIndex === -1
        ? undefined
        : dropLists[currentListIndex + offset];
    if (!currentList || !targetList) {
      return;
    }

    const index = getListItems(currentList).indexOf(item);
    const reference = getListItems(targetList)[index];
    if (reference) {
      targetList.insertBefore(item, reference);
    } else {
      targetList.appendChild(item);
    }

    if (currentList === this.hostElement) {
      this.synchronizeItems();
    }
    this.getDragGripper(item)?.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'nearest' });

    const targetItems = getListItems(targetList);
    this.announce(
      item,
      this.formatI18n(this.i18nReorderTransferred, {
        item: this.getItemLabel(item),
        list: targetList.getAttribute('aria-label') ?? '',
        position: targetItems.indexOf(item) + 1,
        total: targetItems.length,
      })
    );
  }

  private restoreDraggedItem(
    item: HTMLIxListItemElement,
    nextSibling: ChildNode | null
  ) {
    if (nextSibling?.parentNode === this.hostElement) {
      this.hostElement.insertBefore(item, nextSibling);
    } else {
      this.hostElement.appendChild(item);
    }
  }

  private cleanupReorder() {
    const item = this.draggedItem;
    if (item) {
      item.removeEventListener('keydown', this.handleDraggedItemKeyDown, true);
      item.removeEventListener('focusout', this.handleDraggedItemFocusOut);
      draggedItems.delete(item);
      item.classList.remove('pointer-dragging');
      this.setItemReorderState(item, false);
      item.style.removeProperty('--ix-list-drag--left');
      item.style.removeProperty('--ix-list-drag--top');
      item.style.removeProperty('--ix-list-drag--width');
      item.style.removeProperty('--ix-list-drag--x');
      item.style.removeProperty('--ix-list-drag--y');
    }
    this.dragViewportToLocal = { xx: 1, xy: 0, yx: 0, yy: 1 };
    this.dragPlaceholder?.remove();
    this.draggedItem = undefined;
    this.dragMode = undefined;
    this.dragPlaceholder = undefined;
    this.dragPointerId = undefined;
  }

  private finishReorder() {
    const item = this.draggedItem;
    if (!item) {
      return;
    }
    const shouldRestoreFocus = this.dragMode === 'keyboard';
    const fromList = this.hostElement;
    const toList = (this.dragPlaceholder?.parentElement ??
      item.parentElement ??
      fromList) as HTMLIxListElement;

    if (this.dragPlaceholder) {
      toList.insertBefore(item, this.dragPlaceholder);
    }

    const oldIndex = this.dragOriginalIndex;
    const toListItems = getListItems(toList);
    const newIndex = toListItems.indexOf(item);
    const originalNextSibling = this.dragOriginalNextSibling;
    this.cleanupReorder();

    let transferred = toList !== fromList;
    if (
      transferred &&
      this.itemTransfer.emit({ item, fromList, toList, oldIndex, newIndex })
        .defaultPrevented
    ) {
      this.restoreDraggedItem(item, originalNextSibling);
      transferred = false;
    }

    if (!transferred) {
      this.activeItem = item;
    }
    this.synchronizeItems();
    if (shouldRestoreFocus) {
      this.getDragGripper(item)?.focus({ preventScroll: true });
    }

    if (toList === fromList && oldIndex !== newIndex) {
      this.itemOrderChange.emit({ item, oldIndex, newIndex });
    }
    this.announce(
      item,
      this.formatI18n(this.i18nReorderDropped, {
        item: this.getItemLabel(item),
        position: newIndex + 1,
        total: toListItems.length,
      })
    );
  }

  private cancelReorder(restoreFocus = true) {
    const item = this.draggedItem;
    if (!item) {
      return;
    }
    const shouldRestoreFocus = restoreFocus && this.dragMode === 'keyboard';

    this.restoreDraggedItem(item, this.dragOriginalNextSibling);
    this.cleanupReorder();
    this.activeItem = item;
    this.synchronizeItems();
    if (shouldRestoreFocus) {
      this.getDragGripper(item)?.focus({ preventScroll: true });
    }
    this.announce(
      item,
      this.formatI18n(this.i18nReorderCancelled, {
        item: this.getItemLabel(item),
      })
    );
  }

  private handlePointerDown(event: PointerEvent) {
    const gripper = event
      .composedPath()
      .find(
        (element): element is HTMLButtonElement =>
          element instanceof HTMLButtonElement &&
          element.classList.contains('drag-gripper')
      );
    const item = this.getItemFromEvent(event);
    if (!gripper || !item || event.button !== 0) {
      return;
    }

    if (!this.beginReorder(item, 'pointer')) {
      return;
    }

    event.preventDefault();
    this.dragPointerId = event.pointerId;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.createDragPlaceholder(item, event.clientY);
    gripper.setPointerCapture(event.pointerId);
  }

  private handlePointerMove(event: PointerEvent) {
    const item = this.draggedItem;
    if (
      !item ||
      this.dragMode !== 'pointer' ||
      event.pointerId !== this.dragPointerId
    ) {
      return;
    }

    event.preventDefault();
    if (this.dragBehavior === 'dynamic') {
      const dragOffset = this.getLocalDragCoordinates(
        this.dragGroup ? event.clientX - this.dragStartX : 0,
        event.clientY - this.dragStartY
      );
      item.style.setProperty('--ix-list-drag--x', `${dragOffset.x}px`);
      item.style.setProperty('--ix-list-drag--y', `${dragOffset.y}px`);
    }
    const dropList = this.findDropList(event.clientX, event.clientY);
    this.scrollDropListEdge(dropList, event.clientY);
    this.movePlaceholder(event.clientY, dropList);
  }

  private handlePointerEnd(event: PointerEvent) {
    if (this.dragMode !== 'pointer' || event.pointerId !== this.dragPointerId) {
      return;
    }
    this.finishReorder();
  }

  private handlePointerCancel(event: PointerEvent) {
    if (this.dragMode !== 'pointer' || event.pointerId !== this.dragPointerId) {
      return;
    }
    this.cancelReorder();
  }

  private focusItem(item: HTMLIxListItemElement) {
    this.activeItem = item;
    this.synchronizeItems();
    this.getPrimaryAction(item)?.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'nearest' });
  }

  private focusRelativeItem(item: HTMLIxListItemElement, offset: number) {
    const items = this.enabledItems;
    const currentIndex = items.indexOf(item);
    const nextIndex = Math.min(
      Math.max(currentIndex + offset, 0),
      items.length - 1
    );
    const nextItem = items[nextIndex];

    if (nextItem) {
      this.focusItem(nextItem);
    }
  }

  private handleFocusIn(event: FocusEvent) {
    const item = this.getItemFromEvent(event);
    if (!item || item.disabled || item.hidden) {
      return;
    }

    const eventPath = event.composedPath();
    const focusGroups: Array<[ItemFocusGroup, HTMLElement[]]> = [
      ['primaryControls', this.getPrimaryControlElements(item)],
      ['actions', this.getActionElements(item)],
    ];
    focusGroups.forEach(([group, elements]) => {
      const focusedElement = elements.find((element) =>
        eventPath.includes(element)
      );
      if (focusedElement) {
        const focusState = this.itemFocusStates.get(item) ?? {};
        focusState[group] = focusedElement;
        this.itemFocusStates.set(item, focusState);
      }
    });

    if (item === this.activeItem) {
      return;
    }

    this.activeItem = item;
    this.synchronizeItems();
  }

  private handleFocusOut() {
    if (!this.draggedItem) {
      return;
    }

    queueMicrotask(() => {
      if (
        this.draggedItem &&
        !this.hostElement.matches(':focus-within') &&
        !this.draggedItem.matches(':focus-within')
      ) {
        this.cancelReorder(false);
      }
    });
  }

  private readonly handleDraggedItemFocusOut = () => this.handleFocusOut();

  private readonly handleDraggedItemKeyDown = (event: KeyboardEvent) => {
    const item = this.draggedItem;
    if (!item || this.dragMode !== 'keyboard') {
      return;
    }

    const { isDragGripper, isPrimaryAction } = this.getFocusedControls(
      event,
      item
    );
    if (
      this.handleKeyboardReorderKey(event, item, isDragGripper, isPrimaryAction)
    ) {
      event.stopPropagation();
    }
  };

  private getFocusedControls(event: Event, item: HTMLIxListItemElement) {
    const eventPath = event.composedPath();
    const primaryAction = this.getPrimaryAction(item);
    const dragGripper = this.getDragGripper(item);
    return {
      isDragGripper:
        !!dragGripper &&
        (eventPath.includes(dragGripper) ||
          item.shadowRoot?.activeElement === dragGripper),
      isPrimaryAction:
        !!primaryAction &&
        (eventPath.includes(primaryAction) ||
          item.shadowRoot?.activeElement === primaryAction),
    };
  }

  private isActivationKey(event: KeyboardEvent) {
    return (
      event.key === 'Enter' ||
      event.key === ' ' ||
      event.key === 'Spacebar' ||
      event.code === 'Space'
    );
  }

  private handleKeyboardReorderKey(
    event: KeyboardEvent,
    item: HTMLIxListItemElement,
    isDragGripper: boolean,
    isPrimaryAction: boolean
  ) {
    if (
      this.draggedItem !== item ||
      this.dragMode !== 'keyboard' ||
      (!isDragGripper && !isPrimaryAction)
    ) {
      return false;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.moveKeyboardItem(item, event.key === 'ArrowDown' ? 1 : -1);
      return true;
    }
    if (
      this.dragGroup &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    ) {
      event.preventDefault();
      this.moveKeyboardItemToList(item, event.key === 'ArrowRight' ? 1 : -1);
      return true;
    }
    if (this.isActivationKey(event)) {
      event.preventDefault();
      this.finishReorder();
      return true;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancelReorder();
      return true;
    }

    return false;
  }

  private handleDragGripperKey(
    event: KeyboardEvent,
    item: HTMLIxListItemElement
  ) {
    if (this.isActivationKey(event)) {
      event.preventDefault();
      this.beginReorder(item, 'keyboard');
      return true;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.focusRelativeItem(item, event.key === 'ArrowDown' ? 1 : -1);
      return true;
    }

    return false;
  }

  private handleItemNavigationKey(
    event: KeyboardEvent,
    item: HTMLIxListItemElement
  ) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.focusRelativeItem(item, event.key === 'ArrowDown' ? 1 : -1);
      return true;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const target =
        event.key === 'Home' ? this.enabledItems[0] : this.enabledItems.at(-1);
      if (target) {
        this.focusItem(target);
      }
      return true;
    }

    return false;
  }

  private handleKeyDown(event: KeyboardEvent) {
    const item = this.getItemFromEvent(event);
    if (
      !item ||
      item.disabled ||
      (draggedItems.has(item) && this.draggedItem !== item)
    ) {
      return;
    }

    const { isDragGripper } = this.getFocusedControls(event, item);

    if (isDragGripper && this.handleDragGripperKey(event, item)) {
      return;
    }

    this.handleItemNavigationKey(event, item);
  }

  render() {
    return (
      <Host
        role="list"
        onFocusin={(event: FocusEvent) => this.handleFocusIn(event)}
        onFocusout={() => this.handleFocusOut()}
        onKeydown={(event: KeyboardEvent) => this.handleKeyDown(event)}
        onPointerDown={(event: PointerEvent) => this.handlePointerDown(event)}
        onPointerMove={(event: PointerEvent) => this.handlePointerMove(event)}
        onPointerUp={(event: PointerEvent) => this.handlePointerEnd(event)}
        onPointerCancel={(event: PointerEvent) =>
          this.handlePointerCancel(event)
        }
        onDragStart={(event: DragEvent) => event.preventDefault()}
        class={{
          divider: this.divider,
          draggable: this.draggable,
        }}
      >
        <div class="list">
          <slot onSlotchange={() => this.synchronizeItems()}></slot>
        </div>
      </Host>
    );
  }
}
