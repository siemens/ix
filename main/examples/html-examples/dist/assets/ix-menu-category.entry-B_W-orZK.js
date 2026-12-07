import { M as Mixin, r as registerInstance, c as createEvent, g as getElement, h, H as Host } from "./index-CgUi6DzV-BIdTMU-N.js";
import { l as iconChevronDownSmall } from "./index-CZ_u3Y0s-B1dE3kOK.js";
import { a as animate, E as Easing } from "./animate-BQARm6pw-B-wfC2r4.js";
import { c as closestIxMenu } from "./context-LFrZudC6-CMyhWjAC.js";
import { c as createMutationObserver } from "./mutation-observer-CX81WQtk-DFcmhOTk.js";
import { r as requestAnimationFrameNoNgZone } from "./requestAnimationFrame-BEuV0Xpe-CBtvTq-Q.js";
import { D as DefaultMixins, h as hasKeyboardMode } from "./component-CxWIPGez-55aCZ0ep.js";
import { I as InheritAriaAttributesMixin } from "./inherit-aria-attributes.mixin-BcEpX5GA-cv2xDoFK.js";
import { g as getComposedPath } from "./shadow-dom-cGv1zHOb-DvI9lJZX.js";
import { m as makeRef } from "./make-ref-Djkc69iv-BpP6uHEs.js";
import { d as dropdownController } from "./dropdown-controller-BoOU7EDq-2DXchfIX.js";
import { c as createSequentialId } from "./uuid-C-rWQraY-B1UcM45z.js";
import "./preload-helper-UZRgTS1n.js";
import "./animation-C2bTHF7D-HeOCyL6m.js";
import "./typed-event-CWshStHZ-DBYwEilm.js";
import "./focus-utilities-6ZxKp7Jn-DqvT-65C.js";
import "./a11y-BNjz0EMu-m2WZLluz.js";
import "./condition-checks-B3dDrNFs-BiqvZF_l.js";
import "./path-utils-CPTNMmHA-DZ8fgDPW.js";
const menuCategoryCss = () => `@charset "UTF-8";:host{--ix-menu-category--background--expanded:var(--si-sys-color-background-selected)}:host{--ix-menu-category-chevron--transition-duration:var(--theme-default-time);--ix-menu-category-items--transition-duration:var(--theme-default-time);--ix-menu-category-category-text--padding-right:var(--si-sys-sizing-spacing-x-20);--ix-menu-category-category-chevron--block-size:var(--si-sys-sizing-icon-md);--ix-menu-category-category-chevron--inline-size:var(--si-sys-sizing-icon-md);--ix-menu-category-category-chevron--min-block-size:var(--si-sys-sizing-icon-md);--ix-menu-category-category-chevron--min-inline-size:var(--si-sys-sizing-icon-md);--ix-menu-category-menu-items--padding--expanded:var(--si-sys-sizing-spacing-y-20) 0 var(--si-sys-sizing-spacing-y-20) calc(var(--si-sys-sizing-spacing-x-80) + var(--si-sys-sizing-spacing-x-10));--ix-menu-category-category-dropdown-menu-item--height:var(--si-sys-sizing-size-90);--ix-menu-category-category-dropdown-header--padding-left:var(--si-sys-sizing-spacing-x-10);--ix-menu-category-category-dropdown-header--min-width:var(--si-sys-sizing-size-160);--ix-menu-category-menu-item--height:var(--si-sys-sizing-size-90);--ix-menu-category-category-dropdown--viewport-offset:max(var(--si-sys-sizing-size-100), var(--si-sys-sizing-icon-lg) + 2 * var(--si-sys-sizing-spacing-x-50));--ix-menu-category-category-dropdown--max-height:calc(50vh - var(--ix-menu-category-category-dropdown--viewport-offset))}:host{display:flex;flex-direction:column;position:relative}:host *,:host *::after,:host *::before{box-sizing:border-box}:host *{--ix-scrollbar-border:var(--si-sys-color-border-4);--ix-scrollbar-background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-button{display:none}@-moz-document url-prefix(){:host *{scrollbar-color:var(--ix-scrollbar-border) var(--ix-scrollbar-background);scrollbar-width:thin}}:host *{}:host *::-webkit-scrollbar{width:8px;height:8px}:host *{}:host *::-webkit-scrollbar-track{border-radius:5px;background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-track:hover{background:var(--si-sys-color-background-1)}:host *{}:host *::-webkit-scrollbar-thumb{border-radius:5px;background:var(--si-sys-color-border-4)}:host *{}:host *::-webkit-scrollbar-thumb:hover{background:var(--si-sys-color-border-2)}:host *::-webkit-scrollbar-corner{display:none}:host .category{display:flex;position:relative;align-items:center;width:100%;height:100%}:host .category-text{width:100%;padding-right:var(--ix-menu-category-category-text--padding-right);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host .category-chevron{margin-left:auto;margin-right:0;transition:var(--ix-menu-category-chevron--transition-duration) transform ease-in-out}:host .category-chevron--open{transform:rotate(-180deg)}:host .category-chevron{block-size:var(--ix-menu-category-category-chevron--block-size);inline-size:var(--ix-menu-category-category-chevron--inline-size);min-block-size:var(--ix-menu-category-category-chevron--min-block-size);min-inline-size:var(--ix-menu-category-category-chevron--min-inline-size)}:host .menu-items{overflow:hidden;max-height:0;transition:var(--ix-menu-category-items--transition-duration) max-height ease-in-out}:host .menu-items--expanded{max-height:999999999px;padding:var(--ix-menu-category-menu-items--padding--expanded)}:host .menu-items--collapsed{display:none}:host .category-dropdown{display:flex;flex-direction:column;height:-moz-fit-content;height:fit-content;max-height:var(--ix-menu-category-category-dropdown--max-height)}:host .category-dropdown::before{content:"";position:absolute;top:0;bottom:0;width:4px;pointer-events:auto}:host .category-dropdown[data-ix-dropdown-placement^=right]::before{left:-4px}:host .category-dropdown[data-ix-dropdown-placement^=left]::before{right:-4px}:host .category-dropdown .category-dropdown-body{flex:0 1 auto;min-height:0;overflow-y:auto}:host .category-dropdown ix-divider{flex-shrink:0}:host .category-dropdown ::slotted(ix-menu-item){--ix-menu-item--height:var(--ix-menu-category-category-dropdown-menu-item--height)}:host .category-dropdown-header{flex:0 0 auto;pointer-events:none;padding-left:var(--ix-menu-category-category-dropdown-header--padding-left);min-width:var(--ix-menu-category-category-dropdown-header--min-width)}:host ::slotted(ix-menu-item){--ix-menu-item--height:var(--ix-menu-category-menu-item--height)}:host(.expanded){background-color:var(--ix-menu-category--background--expanded)}:host ::slotted(a[href]){text-decoration:none !important}`;
const DefaultIxMenuItemHeight = 40;
const DefaultAnimationTimeout = 150;
const HideDropdownGracePeriodMs = 250;
let categorySequenceId = 0;
const MenuCategory = class extends Mixin(...DefaultMixins, InheritAriaAttributesMixin) {
  constructor(hostRef) {
    super();
    registerInstance(this, hostRef);
    this.closeOtherCategories = createEvent(this, "closeOtherCategories", 7);
  }
  get hostElement() {
    return getElement(this);
  }
  /**
   * Display name of the category
   */
  label;
  /**
   * Icon of the category
   */
  icon;
  /**
   * Show notification count on the category
   */
  notifications;
  /**
   * Will be shown as tooltip text, if not provided menu text content will be used.
   */
  tooltipText;
  /**
   * Disable the tooltip for this menu category.
   *
   * @since 6.0.0
   */
  disableTooltip = false;
  /** @internal */
  closeOtherCategories;
  menuExpand = false;
  showItems = false;
  showDropdown = false;
  nestedItems = [];
  /** @internal */
  async setTabIndex(value) {
    await this.categoryParentRef.current?.setTabIndex(value);
  }
  observer;
  menuItemsContainer;
  ixMenu;
  dropdownRef = makeRef();
  categoryParentRef = makeRef();
  categoryId = createSequentialId("ix-menu-category-", categorySequenceId++);
  focusFirstItemOnDropdownOpen = false;
  hideDropdownTimeout;
  isNestedItemActive() {
    return this.getNestedItems().some((item) => item.active);
  }
  getNestedItems() {
    return Array.from(this.hostElement.querySelectorAll(":scope ix-menu-item"));
  }
  getNestedItemsHeight() {
    const items = this.getNestedItems();
    return items.length * DefaultIxMenuItemHeight;
  }
  focusFirstItem() {
    const items = this.getNestedItems();
    const firstItem = items[0];
    if (firstItem) {
      requestAnimationFrameNoNgZone(() => firstItem.focus());
    }
  }
  onExpandCategory(showItems) {
    if (showItems) {
      this.animateFadeIn();
    } else {
      this.animateFadeOut();
    }
  }
  animateFadeOut() {
    if (!this.menuItemsContainer) {
      return;
    }
    const expandedHeight = `${this.getNestedItemsHeight() + DefaultIxMenuItemHeight}px`;
    const expandedPadding = this.getMenuItemsExpandedPadding();
    animate(this.menuItemsContainer, [
      {
        opacity: 1,
        maxHeight: expandedHeight,
        paddingBlock: expandedPadding
      },
      { opacity: 0, maxHeight: "0px", paddingBlock: "0px" }
    ], {
      duration: DefaultAnimationTimeout,
      easing: Easing.easeOutQuad,
      onComplete: () => {
        this.showItems = false;
        this.showDropdown = false;
      }
    });
  }
  animateFadeIn() {
    this.showItems = true;
    this.showDropdown = false;
    if (!this.menuItemsContainer) {
      return;
    }
    const expandedHeight = `${this.getNestedItemsHeight() + DefaultIxMenuItemHeight}px`;
    const expandedPadding = this.getMenuItemsExpandedPadding();
    animate(this.menuItemsContainer, [
      { opacity: 0, maxHeight: "0px", paddingBlock: "0px" },
      {
        opacity: 1,
        maxHeight: expandedHeight,
        paddingBlock: expandedPadding
      }
    ], {
      duration: DefaultAnimationTimeout,
      easing: Easing.easeOutQuad,
      onComplete: () => {
        this.clearMenuItemsContainerStyles();
      }
    });
  }
  isPointerMovingInsideCategory(relatedTarget) {
    if (!(relatedTarget instanceof Node)) {
      return false;
    }
    const dropdown = this.dropdownRef.current;
    return this.hostElement.contains(relatedTarget) || !!this.hostElement.shadowRoot?.contains(relatedTarget) || dropdown === relatedTarget || !!dropdown?.contains(relatedTarget) || !!dropdown?.shadowRoot?.contains(relatedTarget);
  }
  clearHideDropdownTimeout() {
    if (this.hideDropdownTimeout !== void 0) {
      window.clearTimeout(this.hideDropdownTimeout);
      this.hideDropdownTimeout = void 0;
    }
  }
  scheduleHideMenuItemDropdown() {
    this.clearHideDropdownTimeout();
    this.hideDropdownTimeout = window.setTimeout(() => {
      this.hideDropdownTimeout = void 0;
      this.hideMenuItemDropdown();
    }, HideDropdownGracePeriodMs);
  }
  showMenuItemDropdown() {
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
  hideMenuItemDropdown(event) {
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
  handleCategoryVisibility() {
    if (this.ixMenu?.expand) {
      this.onExpandCategory(!this.showItems);
      return;
    }
    this.showMenuItemDropdown();
  }
  onDropdownShowChange(dropdownShow) {
    if (dropdownShow) {
      return;
    }
    if (hasKeyboardMode() && this.isFocusInsideCategory()) {
      requestAnimationFrameNoNgZone(() => requestAnimationFrameNoNgZone(() => {
        if (this.isFocusLost() || this.isFocusInsideCategory()) {
          this.hostElement.focus();
        }
      }));
    }
  }
  isFocusInsideCategory() {
    const activeElement = document.activeElement;
    return !!activeElement && getComposedPath(activeElement).includes(this.hostElement);
  }
  isFocusLost() {
    const activeElement = document.activeElement;
    return !activeElement || activeElement === document.body;
  }
  onDropdownShowChanged(dropdownShown) {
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
  onDropdownFocusOut() {
    requestAnimationFrameNoNgZone(() => {
      const activeElement = document.activeElement;
      if (!activeElement) {
        return;
      }
      const activePath = getComposedPath(activeElement);
      const focusInsideCategory = activePath.includes(this.hostElement);
      const focusInsideDropdown = !!this.dropdownRef.current && activePath.includes(this.dropdownRef.current);
      if (!focusInsideCategory && !focusInsideDropdown) {
        this.showDropdown = false;
      }
    });
  }
  onCategoryClick(event) {
    event.stopPropagation();
    this.handleCategoryVisibility();
  }
  onKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (event.repeat) {
        return;
      }
      const isClosingPanel = this.ixMenu?.expand && this.showItems;
      const isCollapsedMenu = !this.ixMenu?.expand;
      this.handleCategoryVisibility();
      if (!isClosingPanel) {
        if (isCollapsedMenu) {
          this.focusFirstItemOnDropdownOpen = true;
          return;
        }
        this.focusFirstItem();
      }
      return;
    }
    if (event.key === "ArrowDown" && this.showItems) {
      event.preventDefault();
      this.focusFirstItem();
    }
  }
  onMenuItemsKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      this.categoryParentRef.current?.focus();
      this.handleCategoryVisibility();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Tab") {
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
    if (event.key === "ArrowDown" || event.key === "Tab" && !event.shiftKey) {
      items[(currentIndex + 1) % items.length].focus();
    } else {
      items[(currentIndex - 1 + items.length) % items.length].focus();
    }
  }
  suppressAnchorWrapperTabStops() {
    Array.from(this.hostElement.querySelectorAll(":scope > a")).filter((a) => a.querySelector("ix-menu-item")).forEach((a) => {
      if (a.getAttribute("tabindex") !== "-1") {
        a.setAttribute("tabindex", "-1");
      }
    });
  }
  onNestedItemsChanged(mutations) {
    this.suppressAnchorWrapperTabStops();
    const oldNestedItemsLength = this.nestedItems.length;
    this.nestedItems = this.getNestedItems();
    if (this.showItems && this.menuItemsContainer && oldNestedItemsLength !== this.nestedItems.length) {
      this.menuItemsContainer.style.maxHeight = `${this.getNestedItemsHeight() + DefaultIxMenuItemHeight}px`;
    }
    if (!this.menuExpand || this.showItems || !mutations) {
      return;
    }
    for (const mutation of mutations ?? []) {
      if (mutation.attributeName === "class" && mutation.target instanceof HTMLElement && mutation.target.classList.contains("active")) {
        this.showItems = true;
        this.onExpandCategory(true);
        return;
      }
    }
  }
  isCategoryItemListVisible() {
    return this.menuExpand && (this.showItems || this.isNestedItemActive());
  }
  componentWillLoad() {
    super.componentWillLoad();
    const closestMenu = closestIxMenu(this.hostElement);
    if (!closestMenu) {
      throw Error("ix-menu-category can only be used as a child of ix-menu");
    }
    this.ixMenu = closestMenu;
    this.menuExpand = this.ixMenu.expand;
    this.showItems = this.isCategoryItemListVisible();
  }
  componentDidLoad() {
    this.observer = createMutationObserver((mutations) => this.onNestedItemsChanged(mutations));
    this.observer.observe(this.hostElement, {
      attributes: true,
      attributeFilter: ["class"],
      childList: true,
      subtree: true
    });
    requestAnimationFrameNoNgZone(() => {
      this.onNestedItemsChanged();
      this.onShowItemsChange();
    });
    this.ixMenu?.addEventListener("expandChange", ({ detail: menuExpand }) => {
      this.menuExpand = menuExpand;
      if (!menuExpand) {
        this.clearMenuItemsContainerStyles();
      }
      this.showItems = this.isCategoryItemListVisible();
    });
  }
  getMenuItemsExpandedPadding() {
    return getComputedStyle(this.hostElement).getPropertyValue("--ix-menu-category-menu-items--padding--expanded").trim() || "0px";
  }
  clearMenuItemsContainerStyles() {
    this.menuItemsContainer?.style.removeProperty("max-height");
    this.menuItemsContainer?.style.removeProperty("opacity");
    this.menuItemsContainer?.style.removeProperty("padding-block");
  }
  onShowItemsChange() {
    this.getNestedItems().forEach((item) => {
      item.hidden = !this.showItems && !this.showDropdown;
    });
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    if (this.observer) {
      this.observer.disconnect();
    }
    this.clearHideDropdownTimeout();
  }
  render() {
    const inheritedA11yWithoutRole = {
      ...this.inheritAriaAttributes
    };
    delete inheritedA11yWithoutRole.role;
    return h(Host, { key: "a796a19807516fa663419cf096290dd2a9114bfd", class: {
      expanded: this.showItems
    }, onPointerEnter: () => {
      this.showMenuItemDropdown();
    }, onPointerLeave: (event) => {
      if (event.pointerType === "touch") {
        return;
      }
      if (this.isPointerMovingInsideCategory(event.relatedTarget)) {
        return;
      }
      this.scheduleHideMenuItemDropdown();
    } }, h("ix-menu-item", { key: "c30e85136c950edfd78908fe4c2c622b020769f8", ...inheritedA11yWithoutRole, "aria-haspopup": "menu", "aria-expanded": this.showItems || this.showDropdown ? "true" : "false", id: this.categoryId, ref: this.categoryParentRef, class: "category-parent", active: this.isNestedItemActive(), notifications: this.notifications, icon: this.icon, onClick: (e) => this.onCategoryClick(e), onKeyDown: (event) => this.onKeyDown(event), tooltipText: this.tooltipText, disableTooltip: this.disableTooltip, isCategory: true, menuCategoryLabel: this.label }, h("span", { key: "50888bc9ffd01077f1dcb2a115df1a2b187288d8", class: "category" }, h("span", { key: "7c70a66f89fceec7ea95a9922b4e5689acdaaa13", class: "category-text" }, this.label), h("ix-icon", { key: "ccdbe69f37a157d1da0f12769ad652b6e94bee23", name: iconChevronDownSmall, class: {
      "category-chevron": true,
      "category-chevron--open": this.showItems
    }, "aria-hidden": "true" }))), h("div", { key: "f03f62192ce042f2ef04498568742eab58f87fc9", ref: (ref) => this.menuItemsContainer = ref, class: {
      "menu-items": true,
      "menu-items--expanded": this.showItems,
      "menu-items--collapsed": !this.showItems
    }, role: "menu", "aria-labelledby": this.categoryId, onKeyDown: (e) => this.onMenuItemsKeyDown(e) }, this.showItems ? h("slot", null) : null), h("ix-dropdown", {
      key: "ef3b48cd9e54fa16428fbfbc2544457e970ea57e",
      ref: this.dropdownRef,
      hostRole: "menu",
      "aria-label": this.label,
      closeBehavior: "both",
      // Menu items activate natively (button click or anchor navigation),
      // so the dropdown must not intercept Enter/Space on them.
      keyboardItemTriggerKeys: [],
      show: this.showDropdown,
      onShowChange: ({ detail }) => this.onDropdownShowChange(detail),
      onShowChanged: ({ detail }) => this.onDropdownShowChanged(detail),
      class: "category-dropdown",
      suppressOverflowBehavior: true,
      anchor: this.hostElement,
      placement: "right-start",
      offset: {
        mainAxis: 3
      },
      focusHost: this.hostElement,
      onPointerEnter: () => {
        this.clearHideDropdownTimeout();
      },
      onClick: (e) => {
        if (e.target instanceof HTMLElement) {
          if (e.target.tagName === "IX-MENU-ITEM") {
            this.hideMenuItemDropdown();
          } else {
            e.preventDefault();
          }
        }
      },
      onFocusout: () => this.onDropdownFocusOut()
    }, h("ix-dropdown-item", { key: "36f109c45a77f42a6c6f9f99315071b5105f4b08", class: "category-dropdown-header", tabindex: -1, "aria-hidden": "true", suppressChecked: true }, h("ix-typography", { key: "0cfd7c442d0c6a13cdd3d7ffd6575a742df16411", format: "body", bold: true, textColor: "primary" }, this.label)), h("ix-divider", { key: "5a9bca94b2d29d287f8266c9cf018234ba20d3e0" }), h("div", { key: "b1deced418f96230f8428e609648438d72b801cb", class: "category-dropdown-body" }, h("slot", { key: "69c4497bca8d6b70d42dbf97f97b49a7acc67c8e" }))));
  }
  static get delegatesFocus() {
    return true;
  }
  static get watchers() {
    return {
      "showDropdown": [{
        "onShowItemsChange": 0
      }],
      "showItems": [{
        "onShowItemsChange": 0
      }]
    };
  }
};
MenuCategory.style = menuCategoryCss();
export {
  MenuCategory as ix_menu_category
};
