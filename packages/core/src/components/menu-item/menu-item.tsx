/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconDocument } from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  h,
  Host,
  Listen,
  Method,
  Mixin,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { AnchorTarget } from '../button/button.interface';
import { DefaultMixins } from '../utils/internal/component';
import {
  InheritAriaAttributesMixin,
  InheritAriaAttributesMixinContract,
} from '../utils/internal/mixins/accessibility/inherit-aria-attributes.mixin';
import { makeRef } from '../utils/make-ref';
import { menuController } from '../utils/menu-service/menu-service';
import { createMutationObserver } from '../utils/mutation-observer';
import { Disposable } from '../utils/typed-event';
import { createSequentialId } from '../utils/uuid';
import { IxMenuItemBase } from './menu-item.interface';
import { a11yBoolean } from '../utils/a11y';
import { isEventFromSlottedContent } from '../utils/shadow-dom';

let sequenceId = 0;

/**
 * Navigation entry within the side menu.
 *
 * @documentation https://ix.siemens.io/docs/components/application-menu/guide.md
 * @figma-main-component-id 308:1293
 * @slot - Menu item label. Can also hold a form control such as `ix-input`.
 * Keys pressed in a nested control stay in it and do not navigate the menu.
 */
@Component({
  tag: 'ix-menu-item',
  styleUrl: 'menu-item.scss',
  shadow: {
    delegatesFocus: true,
  },
})
export class MenuItem
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements IxMenuItemBase, InheritAriaAttributesMixinContract
{
  /**
   * Label of the menu item. Will also be used as tooltip text
   */
  @Prop() label?: string;

  /**
   * Move the Tab to a top position.
   */
  @Prop() home = false;

  /**
   * Caution: this is no longer working. Please use slot="bottom" instead.
   *
   * Place tab on bottom
   */
  @Prop() bottom = false;

  /**
   * Name of the icon you want to display. Icon names can be resolved from the documentation {@link https://ix.siemens.io/docs/icon-library/icons}
   */
  @Prop({ mutable: true }) icon?: string;

  /**
   * Show notification count on tab
   */
  @Prop() notifications?: number;

  /**
   * State to display active
   */
  @Prop() active: boolean = false;

  /**
   * Disable tab and remove event handlers
   */
  @Prop() disabled: boolean = false;

  /**
   * Will be shown as tooltip text, if not provided menu text content will be used.
   */
  @Prop() tooltipText?: string;

  /**
   * Disable the tooltip for this menu item.
   *
   * @since 6.0.0
   */
  @Prop() disableTooltip = false;

  /**
   * URL for the button link. When provided, the button will render as an anchor tag.
   *
   * The value is forwarded unchanged to the `href` of the native anchor. URL schemes such as
   * `javascript:` or `data:` are not rejected. Do not bind untrusted input; validate destinations
   * against an allowlist (for example `https:` and relative URLs).
   */
  @Prop() href?: string;

  /**
   * Specifies where to open the linked document when href is provided.
   */
  @Prop() target?: AnchorTarget = '_self';

  /**
   * Specifies the relationship between the current document and the linked document when href is provided.
   */
  @Prop() rel?: string;

  /** @internal */
  @Prop() isCategory: boolean = false;

  /** @internal */
  @Prop() menuCategoryLabel?: string;

  @Element() override hostElement!: HTMLIxMenuItemElement;

  @State() tooltip?: string;
  @State() menuExpanded: boolean = false;
  @State() private isInMenuContext = false;
  @State() private hostTabIndex = -1;

  /** @internal */
  @Method()
  async setTabIndex(value: number) {
    this.hostTabIndex = value;
  }

  private readonly internalItemId = createSequentialId(
    'ix-menu-item-',
    sequenceId++
  );

  private readonly buttonRef = makeRef<HTMLButtonElement | HTMLAnchorElement>();
  private isHostedInsideCategory = false;
  private menuExpandedDisposer?: Disposable;

  private readonly observer: MutationObserver = createMutationObserver(() => {
    this.setTooltip();
  });

  override componentWillLoad() {
    super.componentWillLoad();

    this.isHostedInsideCategory =
      !!this.hostElement.closest('ix-menu-category');

    const rootNode = this.hostElement.getRootNode();
    const isInMenuShadowDOM =
      rootNode instanceof ShadowRoot &&
      rootNode.host?.tagName?.toLowerCase() === 'ix-menu';
    const directParent = this.hostElement.parentElement;
    const isMenuChild =
      !this.isHostedInsideCategory &&
      (directParent?.tagName?.toLowerCase() === 'ix-menu' ||
        (directParent?.tagName?.toLowerCase() === 'a' &&
          directParent?.parentElement?.tagName?.toLowerCase() === 'ix-menu'));

    this.isInMenuContext = isInMenuShadowDOM || isMenuChild;

    this.onIconChange();

    this.menuExpanded = menuController.nativeElement?.expand || false;
    this.menuExpandedDisposer = menuController.expandChange.on(
      (expand) => (this.menuExpanded = expand)
    );
  }

  override componentWillRender() {
    this.setTooltip();
  }

  setTooltip() {
    this.tooltip =
      this.tooltipText ??
      this.label ??
      this.hostElement.textContent ??
      undefined;
  }

  override connectedCallback() {
    super.connectedCallback();

    this.observer.observe(this.hostElement, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    if (this.observer) {
      this.observer.disconnect();
    }

    if (this.menuExpandedDisposer) {
      this.menuExpandedDisposer.dispose();
    }
  }

  @Watch('icon')
  onIconChange() {
    if (!this.isHostedInsideCategory && !this.hostElement.icon) {
      this.icon = iconDocument;
    }
  }

  @Listen('click', { capture: true })
  handleClick(event: Event) {
    if (this.disabled) {
      event.stopPropagation();
      event.preventDefault();
    }
  }

  private handleKeyDown(event: KeyboardEvent) {
    const isMenuItemRole =
      this.getEffectiveRole(this.inheritAriaAttributes.role) === 'menuitem';

    if ((event.key !== 'Enter' && event.key !== ' ') || !isMenuItemRole) {
      return;
    }

    // Keys typed in slotted content (e.g. a space in an `ix-input`) belong to
    // that content and must not activate the item.
    if (isEventFromSlottedContent(event, this.hostElement)) {
      return;
    }

    // Activate once per key press. A key held on the category header keeps
    // repeating on the first item once the category opens and focuses it;
    // without this, Enter activates it on every repeat and Space on keyup.
    if (event.repeat) {
      event.preventDefault();
      return;
    }

    // Native anchors only activate on Enter. Anchors announced as `menuitem`
    // (inside the menu or a category) are expected to activate on Space too.
    if (event.key === ' ' && this.href) {
      event.preventDefault();
      this.buttonRef.current?.click();
    }
  }

  private getAriaLabel() {
    if ('aria-label' in this.inheritAriaAttributes) {
      return this.inheritAriaAttributes['aria-label'];
    }

    const hasDistinctTooltip =
      this.tooltipText &&
      this.tooltipText !== this.label &&
      this.tooltipText !== this.hostElement.textContent;

    if (hasDistinctTooltip) {
      return `${
        this.label ??
        this.menuCategoryLabel ??
        this.hostElement.textContent ??
        ''
      } ${this.tooltipText}`;
    }

    return undefined;
  }

  private getEffectiveRole(externalRole?: string) {
    const internalRole =
      this.isHostedInsideCategory || this.isCategory || this.isInMenuContext
        ? 'menuitem'
        : undefined;

    return externalRole ?? internalRole;
  }

  override render() {
    let extendedAttributes = {};
    if (this.home) {
      extendedAttributes = {
        slot: 'home',
      };
    }

    if (this.bottom) {
      extendedAttributes = {
        slot: 'bottom',
      };
    }

    const { role: externalRole, ...inheritedA11yWithoutRole } =
      this.inheritAriaAttributes;

    const effectiveRole = this.getEffectiveRole(externalRole);

    const commonAttributes = {
      class: 'tab',
      ...inheritedA11yWithoutRole,
    };

    const menuContent = [
      this.icon && (
        <ix-icon
          class={'tab-icon'}
          name={this.icon}
          aria-hidden="true"
        ></ix-icon>
      ),
      this.notifications ? (
        <ix-badge
          class="notification"
          type="counter"
          label={String(this.notifications)}
        ></ix-badge>
      ) : null,
      <span id={this.internalItemId} class="tab-text typography-body">
        {this.label}
        <slot></slot>
      </span>,
    ];

    const ariaLabel = this.getAriaLabel();

    return (
      <Host
        class={{
          disabled: this.disabled,
          'home-tab': this.home,
          'bottom-tab': this.bottom,
          active: this.active,
          'tab-nested': this.isHostedInsideCategory,
          'ix-focusable': !this.disabled,
        }}
        {...extendedAttributes}
      >
        {this.href ? (
          <a
            {...commonAttributes}
            role={effectiveRole}
            href={this.disabled ? undefined : this.href}
            target={this.target}
            rel={this.rel}
            tabIndex={
              this.isInMenuContext || this.isCategory
                ? this.hostTabIndex
                : undefined
            }
            ref={this.buttonRef}
            onKeyDown={(e: KeyboardEvent) => this.handleKeyDown(e)}
            aria-disabled={a11yBoolean(this.disabled)}
            aria-label={ariaLabel}
            aria-current={this.active ? 'page' : undefined}
          >
            {menuContent}
          </a>
        ) : (
          <button
            {...commonAttributes}
            role={effectiveRole}
            tabIndex={
              this.isInMenuContext || this.isCategory
                ? this.hostTabIndex
                : undefined
            }
            ref={this.buttonRef}
            onKeyDown={(e: KeyboardEvent) => this.handleKeyDown(e)}
            aria-disabled={a11yBoolean(this.disabled)}
            aria-label={ariaLabel}
            aria-current={this.active ? 'page' : undefined}
          >
            {menuContent}
          </button>
        )}
        {!this.disableTooltip && (
          <ix-tooltip
            for={this.buttonRef.waitForCurrent()}
            placement={'right'}
            showDelay={1000}
            interactive={false}
            aria-hidden="true"
            aria-labelledby={this.internalItemId}
          >
            {this.tooltip}
          </ix-tooltip>
        )}
      </Host>
    );
  }
}
