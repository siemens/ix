/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { iconChevronDownSmall } from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Listen,
  Method,
  Mixin,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { animate, Easing } from '../utils/animate';
import { closestIxMenu } from '../utils/application-layout/context';
import { createMutationObserver } from '../utils/mutation-observer';
import { requestAnimationFrameNoNgZone } from '../utils/requestAnimationFrame';
import type { IxMenuItemBase } from './../menu-item/menu-item.interface';
import { hasKeyboardMode } from '../utils/internal/mixins/setup.mixin';
import { DefaultMixins } from '../utils/internal/component';
import {
  InheritAriaAttributesMixin,
  InheritAriaAttributesMixinContract,
} from '../utils/internal/mixins/accessibility/inherit-aria-attributes.mixin';
import { getComposedPath } from '../utils/shadow-dom';
import { makeRef } from '../utils/make-ref';
import { dropdownController } from '../dropdown/dropdown-controller';
import { createSequentialId } from '../utils/uuid';

const DefaultIxMenuItemHeight = 40;
const DefaultAnimationTimeout = 150;
const HideDropdownGracePeriodMs = 250;

let categorySequenceId = 0;

/**
 * Expandable category that groups related items in the side menu.
 *
 * @documentation https://ix.siemens.io/docs/components/application-menu/guide.md
 * @figma-main-component-id 4533:132499
 *
 * @slot - Menu category items.
 */
@Component({
  tag: 'ix-menu-category',
  styleUrl: 'menu-category.scss',
  shadow: {
    delegatesFocus: true,
  },
})
export class MenuCategory
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements IxMenuItemBase, InheritAriaAttributesMixinContract
{
  @Element() override hostElement!: HTMLIxMenuCategoryElement;

  /**
   * Display name of the category
   */
  @Prop() label?: string;

  /**
   * Icon of the category
   */
  @Prop() icon?: string;

  /**
   * Show notification count on the category
   */
  @Prop() notifications?: number;

  /**
   * Will be shown as tooltip text, if not provided menu text content will be used.
   */
  @Prop() tooltipText?: string;

  /**
   * Disable the tooltip for this menu category.
   *
   * @since 6.0.0
   */
  @Prop() disableTooltip = false;

  /** @internal */
  @Event({ bubbles: true, cancelable: true })
  closeOtherCategories!: EventEmitter<string>;

  @State() menuExpand = false;
  @State() showItems = false;
  @State() showDropdown = false;
  @State() nestedItems: HTMLIxMenuItemElement[] = [];

  /** @internal */
  @Method()
  async setTabIndex(value: number) {
    await this.categoryParentRef.current?.setTabIndex(value);
  }

  private observer?: MutationObserver;
  private menuItemsContainer?: HTMLDivElement;
  private ixMenu?: HTMLIxMenuElement;

  private readonly dropdownRef = makeRef<HTMLIxDropdownElement>();
  private readonly categoryParentRef = makeRef<HTMLIxMenuItemElement>();
  private readonly categoryId = createSequentialId(
    'ix-menu-category-',
    categorySequenceId++
  );
  private focusFirstItemOnDropdownOpen = false;
  private hideDropdownTimeout?: number;

  private isNestedItemActive() {
    return this.getNestedItems().some((item) => item.active);
  }

  private getNestedItems() {
    return Array.from(
      this.hostElement.querySelectorAll(':scope ix-menu-item')
    ) as HTMLIxMenuItemElement[];
  }

  private getNestedItemsHeight() {
    const items = this.getNestedItems();

    return items.length * DefaultIxMenuItemHeight;
  }

  private focusFirstItem() {
    const items = this.getNestedItems();
    const firstItem = items[0];

    if (firstItem) {
      requestAnimationFrameNoNgZone(() => firstItem.focus());
    }
  }

  private onExpandCategory(showItems: boolean) {
    if (showItems) {
      this.animateFadeIn();
    } else {
      this.animateFadeOut();
    }
  }

  private animateFadeOut() {
    if (!this.menuItemsContainer) {
      return;
    }

    const expandedHeight = `${
      this.getNestedItemsHeight() + DefaultIxMenuItemHeight
    }px`;
    const expandedPadding = this.getMenuItemsExpandedPadding();

    animate(
      this.menuItemsContainer,
      [
        {
          opacity: 1,
          maxHeight: expandedHeight,
          paddingBlock: expandedPadding,
        },
        { opacity: 0, maxHeight: '0px', paddingBlock: '0px' },
      ],
      {
        duration: DefaultAnimationTimeout,
        easing: Easing.easeOutQuad,
        onComplete: () => {
          this.showItems = false;
          this.showDropdown = false;
        },
      }
    );
  }

  private animateFadeIn() {
    this.showItems = true;
    this.showDropdown = false;

    if (!this.menuItemsContainer) {
      return;
    }

    const expandedHeight = `${
      this.getNestedItemsHeight() + DefaultIxMenuItemHeight
    }px`;
    const expandedPadding = this.getMenuItemsExpandedPadding();

    animate(
      this.menuItemsContainer,
      [
        { opacity: 0, maxHeight: '0px', paddingBlock: '0px' },
        {
          opacity: 1,
          maxHeight: expandedHeight,
          paddingBlock: expandedPadding,
        },
      ],
      {
        duration: DefaultAnimationTimeout,
        easing: Easing.easeOutQuad,
        onComplete: () => {
          this.clearMenuItemsContainerStyles();
        },
      }
    );
  }

  private isPointerMovingInsideCategory(relatedTarget: EventTarget | null) {
    if (!(relatedTarget instanceof Node)) {
      return false;
    }

    const dropdown = this.dropdownRef.current;

    return (
      this.hostElement.contains(relatedTarget) ||
      !!this.hostElement.shadowRoot?.contains(relatedTarget) ||
      dropdown === relatedTarget ||
      !!dropdown?.contains(relatedTarget) ||
      !!dropdown?.shadowRoot?.contains(relatedTarget)
    );
  }

  private clearHideDropdownTimeout() {
    if (this.hideDropdownTimeout !== undefined) {
      window.clearTimeout(this.hideDropdownTimeout);
      this.hideDropdownTimeout = undefined;
    }
  }

  private scheduleHideMenuItemDropdown() {
    this.clearHideDropdownTimeout();
    this.hideDropdownTimeout = window.setTimeout(() => {
      this.hideDropdownTimeout = undefined;
      this.hideMenuItemDropdown();
    }, HideDropdownGracePeriodMs);
  }

  private showMenuItemDropdown() {
    this.clearHideDropdownTimeout();
    if (this.ixMenu?.expand) {
      return;
    }
    this.closeOtherCategories.emit(this.categoryId);

    const dropdownId = this.dropdownRef.current?.dataset.ixDropdown;

    if (dropdownId) {
      const ref = dropdownController.getDropdownById(dropdownId);

      if (ref) {
        dropdownController.present(ref);
      }
    }
  }

  @Listen('closeOtherCategories', { target: 'window' })
  private hideMenuItemDropdown(event?: CustomEvent<string>) {
    if (event?.detail === this.categoryId) {
      return;
    }

    this.clearHideDropdownTimeout();

    const dropdownId = this.dropdownRef.current?.dataset.ixDropdown;

    if (dropdownId) {
      const ref = dropdownController.getDropdownById(dropdownId);

      if (ref) {
        dropdownController.dismiss(ref);

        if (!ref.isPresent()) {
          this.showDropdown = false;
        }
      }
    }
  }

  private handleCategoryVisibility() {
    if (this.ixMenu?.expand) {
      this.onExpandCategory(!this.showItems);
      return;
    }

    this.showMenuItemDropdown();
  }

  private onDropdownShowChange(dropdownShow: boolean) {
    if (dropdownShow) {
      return;
    }

    if (hasKeyboardMode() && this.isFocusInsideCategory()) {
      // Ugly workaround to restore focus to the category after the dropdown is closed,
      // because focus gets lost when the dropdown is removed from the DOM.
      // This is needed to ensure keyboard users can continue navigating after closing the dropdown with the keyboard.
      requestAnimationFrameNoNgZone(() =>
        requestAnimationFrameNoNgZone(() => {
          // An item action (e.g. a route change) may have moved focus
          // elsewhere in the meantime; only restore focus that is still lost.
          if (this.isFocusLost() || this.isFocusInsideCategory()) {
            this.hostElement.focus();
          }
        })
      );
    }
  }

  private isFocusInsideCategory() {
    const activeElement = document.activeElement as HTMLElement | null;

    return (
      !!activeElement &&
      getComposedPath(activeElement).includes(this.hostElement)
    );
  }

  private isFocusLost() {
    const activeElement = document.activeElement;

    return !activeElement || activeElement === document.body;
  }

  private onDropdownShowChanged(dropdownShown: boolean) {
    this.showDropdown = dropdownShown;

    if (!dropdownShown) {
      this.focusFirstItemOnDropdownOpen = false;

      return;
    }

    if (this.focusFirstItemOnDropdownOpen) {
      this.focusFirstItemOnDropdownOpen = false;

      this.focusFirstItem();
    }
  }

  private onDropdownFocusOut() {
    requestAnimationFrameNoNgZone(() => {
      const activeElement = document.activeElement as HTMLElement | null;

      if (!activeElement) {
        return;
      }

      const activePath = getComposedPath(activeElement);
      const focusInsideCategory = activePath.includes(this.hostElement);
      const focusInsideDropdown =
        !!this.dropdownRef.current &&
        activePath.includes(this.dropdownRef.current);

      if (!focusInsideCategory && !focusInsideDropdown) {
        this.showDropdown = false;
      }
    });
  }

  private onCategoryClick(event: MouseEvent) {
    event.stopPropagation();
    this.handleCategoryVisibility();
  }

  private onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();

      // Toggle once per key press. A key held while activating a nested item
      // keeps repeating on the header once focus returns to it.
      if (event.repeat) {
        return;
      }

      const isClosingPanel = this.ixMenu?.expand && this.showItems;
      const isCollapsedMenu = !this.ixMenu?.expand;
      this.handleCategoryVisibility();

      if (!isClosingPanel) {
        if (isCollapsedMenu) {
          // In collapsed mode, wait until the dropdown is fully shown before moving focus.
          this.focusFirstItemOnDropdownOpen = true;

          return;
        }

        this.focusFirstItem();
      }

      return;
    }

    if (event.key === 'ArrowDown' && this.showItems) {
      event.preventDefault();
      this.focusFirstItem();
    }
  }

  private onMenuItemsKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.categoryParentRef.current?.focus();
      this.handleCategoryVisibility();
      return;
    }

    if (
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowUp' &&
      event.key !== 'Tab'
    ) {
      return;
    }

    const items = this.getNestedItems();
    if (items.length === 0) {
      return;
    }

    const path = event.composedPath();
    const currentIndex = items.findIndex((item) => path.includes(item));
    if (currentIndex === -1) {
      return;
    }

    event.preventDefault();

    if (event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey)) {
      items[(currentIndex + 1) % items.length].focus();
    } else {
      items[(currentIndex - 1 + items.length) % items.length].focus();
    }
  }

  private suppressAnchorWrapperTabStops() {
    Array.from(
      this.hostElement.querySelectorAll<HTMLAnchorElement>(':scope > a')
    )
      .filter((a) => a.querySelector('ix-menu-item'))
      .forEach((a) => {
        if (a.getAttribute('tabindex') !== '-1') {
          a.setAttribute('tabindex', '-1');
        }
      });
  }

  private onNestedItemsChanged(mutations?: MutationRecord[]) {
    this.suppressAnchorWrapperTabStops();
    const oldNestedItemsLength = this.nestedItems.length;
    this.nestedItems = this.getNestedItems();

    if (
      this.showItems &&
      this.menuItemsContainer &&
      oldNestedItemsLength !== this.nestedItems.length
    ) {
      this.menuItemsContainer.style.maxHeight = `${
        this.getNestedItemsHeight() + DefaultIxMenuItemHeight
      }px`;
    }

    if (!this.menuExpand || this.showItems || !mutations) {
      return;
    }

    for (const mutation of mutations ?? []) {
      if (
        mutation.attributeName === 'class' &&
        mutation.target instanceof HTMLElement &&
        mutation.target.classList.contains('active')
      ) {
        this.showItems = true;
        this.onExpandCategory(true);
        return;
      }
    }
  }

  private observeNestedItems() {
    this.observer?.observe(this.hostElement, {
      attributes: true,
      attributeFilter: ['class'],
      childList: true,
      subtree: true,
    });
  }

  private isCategoryItemListVisible() {
    return this.menuExpand && (this.showItems || this.isNestedItemActive());
  }

  override componentWillLoad() {
    super.componentWillLoad();

    const closestMenu = closestIxMenu(this.hostElement);
    if (!closestMenu) {
      throw Error('ix-menu-category can only be used as a child of ix-menu');
    }
    this.ixMenu = closestMenu;

    this.menuExpand = this.ixMenu.expand;
    this.showItems = this.isCategoryItemListVisible();
  }

  override connectedCallback() {
    super.connectedCallback();

    // A reattached category does not run componentDidLoad again
    if (this.observer) {
      this.observeNestedItems();
      this.onNestedItemsChanged();
    }
  }

  override componentDidLoad() {
    this.observer = createMutationObserver((mutations: MutationRecord[]) =>
      this.onNestedItemsChanged(mutations)
    );

    this.observeNestedItems();

    requestAnimationFrameNoNgZone(() => {
      this.onNestedItemsChanged();
      this.onShowItemsChange();
    });

    this.ixMenu?.addEventListener(
      'expandChange',
      ({ detail: menuExpand }: CustomEvent<boolean>) => {
        this.menuExpand = menuExpand;
        if (!menuExpand) {
          this.clearMenuItemsContainerStyles();
        }
        this.showItems = this.isCategoryItemListVisible();
      }
    );
  }

  private getMenuItemsExpandedPadding() {
    return (
      getComputedStyle(this.hostElement)
        .getPropertyValue('--ix-menu-category-menu-items--padding--expanded')
        .trim() || '0px'
    );
  }

  clearMenuItemsContainerStyles() {
    this.menuItemsContainer?.style.removeProperty('max-height');
    this.menuItemsContainer?.style.removeProperty('opacity');
    this.menuItemsContainer?.style.removeProperty('padding-block');
  }

  @Watch('showDropdown')
  @Watch('showItems')
  onShowItemsChange() {
    this.getNestedItems().forEach((item) => {
      item.hidden = !this.showItems && !this.showDropdown;
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    if (this.observer) {
      this.observer.disconnect();
    }

    this.clearHideDropdownTimeout();
  }

  override render() {
    const inheritedA11yWithoutRole = {
      ...this.inheritAriaAttributes,
    };

    delete inheritedA11yWithoutRole.role;

    return (
      <Host
        class={{
          expanded: this.showItems,
        }}
        onPointerEnter={() => {
          this.showMenuItemDropdown();
        }}
        onPointerLeave={(event: PointerEvent) => {
          if (event.pointerType === 'touch') {
            return;
          }

          if (this.isPointerMovingInsideCategory(event.relatedTarget)) {
            return;
          }

          this.scheduleHideMenuItemDropdown();
        }}
      >
        <ix-menu-item
          {...inheritedA11yWithoutRole}
          aria-haspopup={'menu'}
          aria-expanded={this.showItems || this.showDropdown ? 'true' : 'false'}
          id={this.categoryId}
          ref={this.categoryParentRef}
          class={'category-parent'}
          active={this.isNestedItemActive()}
          notifications={this.notifications}
          icon={this.icon}
          onClick={(e) => this.onCategoryClick(e)}
          onKeyDown={(event) => this.onKeyDown(event)}
          tooltipText={this.tooltipText}
          disableTooltip={this.disableTooltip}
          isCategory
          menuCategoryLabel={this.label}
        >
          <span class="category">
            <span class="category-text">{this.label}</span>
            <ix-icon
              name={iconChevronDownSmall}
              class={{
                'category-chevron': true,
                'category-chevron--open': this.showItems,
              }}
              aria-hidden="true"
            ></ix-icon>
          </span>
        </ix-menu-item>
        <div
          ref={(ref) => (this.menuItemsContainer = ref)}
          class={{
            'menu-items': true,
            'menu-items--expanded': this.showItems,
            'menu-items--collapsed': !this.showItems,
          }}
          role="menu"
          aria-labelledby={this.categoryId}
          onKeyDown={(e) => this.onMenuItemsKeyDown(e)}
        >
          {this.showItems ? <slot></slot> : null}
        </div>
        <ix-dropdown
          ref={this.dropdownRef}
          hostRole="menu"
          aria-label={this.label}
          closeBehavior={'both'}
          // Menu items activate natively (button click or anchor navigation),
          // so the dropdown must not intercept Enter/Space on them.
          keyboardItemTriggerKeys={[]}
          show={this.showDropdown}
          onShowChange={({ detail }) => this.onDropdownShowChange(detail)}
          onShowChanged={({ detail }) => this.onDropdownShowChanged(detail)}
          class={'category-dropdown'}
          suppressOverflowBehavior
          anchor={this.hostElement}
          placement="right-start"
          offset={{
            mainAxis: 3,
          }}
          focusHost={this.hostElement}
          onPointerEnter={() => {
            this.clearHideDropdownTimeout();
          }}
          onClick={(e) => {
            if (e.target instanceof HTMLElement) {
              if (e.target.tagName === 'IX-MENU-ITEM') {
                // Close through the dropdown controller so `showChange` fires
                // while the item still has focus and keyboard focus is restored
                // to the category.
                this.hideMenuItemDropdown();
              } else {
                e.preventDefault();
              }
            }
          }}
          onFocusout={() => this.onDropdownFocusOut()}
        >
          <ix-dropdown-item
            class={'category-dropdown-header'}
            tabindex={-1}
            aria-hidden="true"
            suppressChecked
          >
            <ix-typography format="body" bold textColor="primary">
              {this.label}
            </ix-typography>
          </ix-dropdown-item>
          <ix-divider></ix-divider>
          <div class="category-dropdown-body">
            <slot></slot>
          </div>
        </ix-dropdown>
      </Host>
    );
  }
}
