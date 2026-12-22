/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  iconChevronRightSmall,
  iconSingleCheck,
} from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Method,
  Mixin,
  Prop,
} from '@stencil/core';
import { AnchorInterface, AnchorTarget } from '../button/button.interface';
import { DropdownItemWrapper } from '../dropdown/dropdown-controller';
import { A11yAttributes, a11yBoolean } from '../utils/a11y';
import { IX_FOCUS_VISIBLE } from '../utils/focus/focus-utilities';
import { DefaultMixins } from '../utils/internal/component';
import {
  ComponentIdMixin,
  ComponentIdMixinContract,
} from '../utils/internal/mixins/id.mixin';
import { FocusVisibleMixin } from '../utils/internal/mixins/focus-visible.mixin';
import type { IxDropdownItemRole } from './dropdown-item.types';

/**
 * Selectable entry within a dropdown menu.
 *
 * @documentation https://ix.siemens.io/docs/components/dropdown-button/guide.md
 * @figma-main-component-id 1603:52792
 *
 * @slot - Dropdown item label.
 * @slot end - Trailing content aligned to the end of the item, rendered before the submenu indicator.
 */
@Component({
  tag: 'ix-dropdown-item',
  styleUrl: 'dropdown-item.scss',
  shadow: {
    delegatesFocus: false,
  },
})
export class DropdownItem
  extends Mixin(...DefaultMixins, ComponentIdMixin, FocusVisibleMixin)
  implements DropdownItemWrapper, ComponentIdMixinContract, AnchorInterface
{
  @Element() override hostElement!: HTMLIxDropdownItemElement;

  /**
   * Label of dropdown item
   */
  @Prop({ reflect: true }) label?: string;

  /**
   * Icon of dropdown item
   */
  @Prop() icon?: string;

  /**
   * ARIA label for the icon
   */
  @Prop() ariaLabelIcon?: string;

  /**
   * ARIA label for the item's button
   * Will be set as aria-label for the nested HTML button element
   */
  @Prop() ariaLabelButton?: string;

  /**
   * Display hover state
   */
  @Prop() hover = false;

  /**
   * Disable item and remove event listeners
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Whether the item is checked or not. If true a checkmark will mark the item as checked.
   */
  @Prop({ reflect: true }) checked = false;

  /**
   * URL of the link. When set, the item renders a native anchor covering the whole item,
   * so the browser handles the link (status bar preview, context menu, modifier and middle clicks).
   * A disabled item does not render the `href`.
   * The link is ignored when `itemRole` is `option` or when the item opens a submenu.
   *
   * The value is forwarded unchanged to the `href` of the native anchor. URL schemes such as
   * `javascript:` or `data:` are not rejected. Do not bind untrusted input; validate destinations
   * against an allowlist (for example `https:` and relative URLs).
   *
   * @since 6.1.0
   */
  @Prop() href?: string;

  /**
   * Specifies where to open the linked document when `href` is provided.
   *
   * @since 6.1.0
   */
  @Prop() target?: AnchorTarget;

  /**
   * Specifies the relationship between the current document and the linked document when `href` is provided.
   *
   * @since 6.1.0
   */
  @Prop() rel?: string;

  /**
   * Role of the host surface.
   * Use `option` when the item represents a listbox option (e.g. inside select); use `menuitem` in menus.
   *
   * @since 5.0.0
   */
  @Prop() itemRole: IxDropdownItemRole = 'menuitem';

  /** @internal */
  @Prop() isSubMenu = false;

  /** @internal */
  @Prop() suppressChecked = false;

  /** @internal */
  @Prop({ reflect: true }) hasVisualFocus = false;

  /** @internal */
  @Event() itemClick!: EventEmitter<HTMLIxDropdownItemElement>;

  /**
   * An option inside a listbox must not contain an interactive anchor, and a
   * submenu trigger opens its submenu, so neither renders the link.
   */
  private hasLink() {
    return !!this.href && this.itemRole !== 'option' && !this.isSubMenu;
  }

  private getAnchor(): HTMLAnchorElement | undefined {
    return (
      this.hostElement.shadowRoot?.querySelector<HTMLAnchorElement>(
        'a.dropdown-item[href]'
      ) ?? undefined
    );
  }

  /**
   * When `href` is set, a click that does not come from the anchor follows the link.
   * Such clicks come from `item.click()`, test tools and keyboard activation by `ix-dropdown`.
   * The click is stopped and dispatched again on the anchor, so:
   * - bubbling listeners receive exactly one click, which they can cancel with `preventDefault()`
   * - capture-phase listeners on ancestors receive both clicks
   */
  private onClickCapture(event: MouseEvent) {
    if (this.disabled) {
      return;
    }
    const anchor = this.getAnchor();
    if (!anchor || event.composedPath().includes(anchor)) {
      return;
    }

    event.stopImmediatePropagation();
    anchor.click();
  }

  /** @internal */
  @Method()
  async emitItemClick() {
    this.itemClick.emit(this.hostElement);
  }

  /** @internal */
  @Method()
  async getDropdownItemElement() {
    return this.hostElement;
  }

  private isIconOnly() {
    // Check `innerText` last: reading it forces a layout
    return (
      this.label === undefined &&
      this.icon !== undefined &&
      this.hostElement.innerText === ''
    );
  }

  override render() {
    const id = this.getHostElementId();

    let submenuAriaAttributes: A11yAttributes = {};

    if (this.isSubMenu) {
      submenuAriaAttributes = {
        'aria-haspopup': 'menu',
        'aria-expanded': 'false',
      };
    }

    const itemClasses = {
      'dropdown-item': true,
      'no-checked-field': this.suppressChecked,
      disabled: this.disabled,
    };

    const itemContent = [
      !this.suppressChecked ? (
        <div class="dropdown-item-checked">
          {this.checked ? (
            <ix-icon
              aria-hidden="true"
              class="checkmark"
              name={iconSingleCheck}
              size="16"
            ></ix-icon>
          ) : null}
        </div>
      ) : null,
      this.icon ? (
        <ix-icon
          class="dropdown-item-icon"
          name={this.icon}
          aria-label={this.ariaLabelIcon}
        ></ix-icon>
      ) : null,
      <div class="dropdown-item-text">
        {this.label}
        <slot></slot>
      </div>,
      <div class="dropdown-item-end">
        <slot name="end"></slot>
        {this.isSubMenu ? (
          <ix-icon
            name={iconChevronRightSmall}
            class={'submenu-icon'}
          ></ix-icon>
        ) : null}
      </div>,
    ];

    return (
      <Host
        id={id}
        role={this.itemRole}
        disableAriaSelectHandling={this.itemRole !== 'option'}
        aria-disabled={a11yBoolean(this.disabled)}
        aria-label={this.hostElement.ariaLabel ?? this.ariaLabelButton}
        class={{
          hover: this.hover,
          'icon-only': this.isIconOnly(),
          disabled: this.disabled,
          submenu: this.isSubMenu,
          [IX_FOCUS_VISIBLE]: !this.disabled,
          'outline-visible': this.hasVisualFocus,
        }}
        onClickCapture={(event: MouseEvent) => this.onClickCapture(event)}
        onClick={() => {
          if (!this.disabled) {
            this.emitItemClick();
          }
        }}
        onKeyDown={(event: KeyboardEvent) => {
          if (this.disabled || (event.key !== 'Enter' && event.key !== ' ')) {
            return;
          }
          const anchor = this.getAnchor();
          if (!anchor) {
            this.emitItemClick();
            return;
          }
          // A focused anchor follows its link on Enter by itself
          if (event.key === 'Enter' && event.composedPath()[0] === anchor) {
            return;
          }
          event.preventDefault();
          anchor.click();
        }}
        {...submenuAriaAttributes}
      >
        {this.hasLink() ? (
          <a
            class={itemClasses}
            href={this.disabled ? undefined : this.href}
            target={this.target}
            rel={this.rel}
            // Focus stays on the host, which carries the item role
            tabIndex={-1}
          >
            {itemContent}
          </a>
        ) : (
          <div class={itemClasses}>{itemContent}</div>
        )}
      </Host>
    );
  }
}
