/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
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
  Fragment,
  h,
  Host,
  Mixin,
  Prop,
  Watch,
} from '@stencil/core';
import { animate, Easing } from '../utils/animate';
import {
  a11yAttributes,
  a11yBoolean,
  type A11yAttributeName,
} from '../utils/a11y';
import { DefaultMixins } from '../utils/internal/component';
import {
  InheritAriaAttributesMixin,
  InheritAriaAttributesMixinContract,
} from '../utils/internal/mixins/accessibility/inherit-aria-attributes.mixin';
import { iconChevronDownSmall } from '@siemens/ix-icons/icons';
import type { StatusVariant } from '../utils/status.types';
import Animation from '../utils/animation';

let sequentialInstanceId = 0;

const ignoredAriaAttributes = a11yAttributes.filter(
  (attribute) => attribute !== 'aria-label'
);

/**
 * Collapsible container that expands and collapses to show or hide its content.
 *
 * The header button needs an accessible name. Set `label`, provide
 * `custom-header` content, or set `aria-label` on `ix-blind`.
 * An `aria-label` set on `ix-blind` is forwarded to the header button
 * and the content region, and takes precedence over `label`.
 * Only `aria-label` is forwarded. Other ARIA attributes, including
 * `aria-labelledby`, stay on `ix-blind` and do not name the header button.
 *
 * @documentation https://ix.siemens.io/docs/components/blind/guide.md
 * @figma-main-component-id 162346:48011
 *
 * @slot custom-header - Custom header content replacing the label and icon.
 * @slot header-actions - Additional actions displayed in the header.
 * @slot - Content shown when the blind is expanded.
 */
@Component({
  tag: 'ix-blind',
  styleUrl: 'blind.scss',
  shadow: true,
})
export class Blind
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements InheritAriaAttributesMixinContract
{
  /**
   * Collapsed state
   */
  @Prop({ mutable: true, reflect: true }) collapsed = false;

  /**
   * Label of blind.
   * Also used as the accessible name of the header button. Without a `label`,
   * provide `custom-header` content or set `aria-label` on `ix-blind`.
   */
  @Prop() label?: string;

  /**
   * Secondary label inside blind header
   */
  @Prop() sublabel?: string;

  /**
   * Optional icon to be displayed next to the header label
   */
  @Prop() icon?: string;

  /**
   * Blind status variant
   *
   * @breaking-change 6.0.0 Status variant values renamed (`default` is now `base`), `outline` and `filled` replaced by the `outline` property
   */
  @Prop() variant: StatusVariant = 'base';

  /**
   * Show the blind with outline chrome.
   * When omitted, outline chrome is used (`true`).
   * When `false`, uses a filled surface.
   * A non-base status shows a left status strip.
   *
   * @since 6.0.0
   * @breaking-change 6.0.0 Replaces the `outline` and `filled` values of `variant`
   */
  @Prop() outline?: boolean;

  /**
   * Collapsed state changed
   */
  @Event() collapsedChange!: EventEmitter<boolean>;

  @Element() override hostElement!: HTMLIxBlindElement;

  private chevronRef?: HTMLElement;
  private blindId = ++sequentialInstanceId;

  override getIgnoredAriaAttributes(): A11yAttributeName[] {
    return ignoredAriaAttributes;
  }

  private get isOutline() {
    return this.outline !== false;
  }

  private onHeaderClick() {
    this.collapsed = !this.collapsed;
    this.collapsedChange.emit(this.collapsed);
  }

  override componentDidLoad() {
    this.animateCollapse(this.collapsed);
  }

  get content() {
    return this.hostElement.shadowRoot!.querySelector<HTMLElement>(
      '.blind-content'
    );
  }

  @Watch('collapsed')
  animation(isCollapsed: boolean) {
    this.animateCollapse(isCollapsed);
  }

  private animateCollapse(isCollapsed: boolean) {
    if (isCollapsed) {
      this.rotateChevronDown();
    } else {
      this.rotateChevronUp();
    }
  }

  private rotateChevronUp() {
    this.animateChevron(180, 1);
  }

  private rotateChevronDown() {
    this.animateChevron(0, 0);
  }

  private animateChevron(rotation: number, contentOpacity: number) {
    const chevron = this.chevronRef;
    const content = this.content;

    if (!chevron || !content) {
      return;
    }

    const options = {
      duration: Animation.defaultTime,
      easing: Easing.easeOutQuad,
    };

    animate(chevron, [{ transform: `rotateZ(${rotation}deg)` }], options);
    animate(content, [{ opacity: contentOpacity }], options);
  }

  override render() {
    const titleId = `ix-blind-header-title-${this.blindId}`;
    const headerId = `ix-blind-header-${this.blindId}`;
    const ariaLabel =
      this.inheritAriaAttributes['aria-label']?.trim() || undefined;
    const hasLabel = !!this.label?.trim();
    const headerName = ariaLabel
      ? { 'aria-label': ariaLabel }
      : { 'aria-labelledby': hasLabel ? titleId : undefined };
    const contentName = ariaLabel
      ? { 'aria-label': ariaLabel }
      : { 'aria-labelledby': hasLabel ? titleId : headerId };

    return (
      <Host
        class={{
          outline: this.isOutline,
          [`blind-${this.variant}`]: true,
        }}
      >
        <div class="blind-chrome">
          <div class={'blind-header-wrapper'}>
            <button
              class={{
                'blind-header': true,
                closed: this.collapsed,
              }}
              type="button"
              id={headerId}
              {...headerName}
              aria-controls={`ix-blind-content-section-${this.blindId}`}
              aria-expanded={a11yBoolean(!this.collapsed)}
              onClick={() => this.onHeaderClick()}
            >
              <slot name="custom-header"></slot>
            </button>

            <div class={'blind-header-content'}>
              <ix-icon
                class="collapse-icon"
                name={iconChevronDownSmall}
                aria-hidden="true"
                ref={(ref: HTMLElement | undefined) => (this.chevronRef = ref)}
              ></ix-icon>
              <div class="blind-header-title" id={titleId}>
                {this.label !== undefined ? (
                  <Fragment>
                    {this.icon && (
                      <ix-icon
                        class="blind-header-title-icon"
                        name={this.icon}
                        aria-hidden="true"
                      ></ix-icon>
                    )}
                    <div class={'blind-header-title-row'}>
                      <div class="blind-header-title-col">
                        <ix-typography title={this.label} format="body-lg" bold>
                          <div
                            class="blind-header-title-label"
                            title={this.label}
                          >
                            {this.label}
                          </div>
                        </ix-typography>
                      </div>

                      {this.sublabel && (
                        <div class="blind-header-title-col">
                          <ix-typography title={this.sublabel}>
                            <div class="blind-header-title-sublabel">
                              {this.sublabel}
                            </div>
                          </ix-typography>
                        </div>
                      )}
                    </div>
                    <div class="header-actions">
                      <slot name="header-actions"></slot>
                    </div>
                  </Fragment>
                ) : null}
              </div>
            </div>
          </div>
          <section
            id={`ix-blind-content-section-${this.blindId}`}
            {...contentName}
          >
            <div
              class={{
                'blind-content': true,
                hide: this.collapsed,
              }}
            >
              {!this.collapsed ? <slot></slot> : null}
            </div>
          </section>
        </div>
      </Host>
    );
  }
}
