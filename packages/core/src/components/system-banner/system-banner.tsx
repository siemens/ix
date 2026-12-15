/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconClose } from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Prop,
  State,
} from '@stencil/core';
import { a11yBoolean } from '../utils/a11y';
import { animate, Easing } from '../utils/animate';
import { ALERT_VARIANTS, STATUS_LABELS } from '../utils/status-labels';
import type { StatusVariant } from '../utils/status.types';
import { getBadgeStatusIcon } from '../badge/badge.status-icon';
import type { SystemBannerAction } from './system-banner.types';

type Variant = SystemBanner['variant'];

// TODO(EIX-358): add @documentation once the ix.siemens.io guide page is published.
/**
 * Application-wide message shown above the application header, for example
 * "Connection lost" or "Maintenance scheduled".
 *
 * @figma-main-component-id 150068:305719
 * @since 6.2.0
 *
 * @slot - Message content. Replaces the `message` property when provided.
 */
@Component({
  tag: 'ix-system-banner',
  styleUrl: 'system-banner.scss',
  shadow: true,
})
export class SystemBanner {
  @Element() hostElement!: HTMLIxSystemBannerElement;

  /**
   * Status variant, determining the status icon and colors.
   * `error` is an additional status that uses the danger colors.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) variant:
    | Exclude<StatusVariant, 'base' | 'accent' | 'neutral'>
    | 'error' = 'information';

  /**
   * Message text. Slotted content takes precedence.
   *
   * @since 6.2.0
   */
  @Prop() message?: string;

  /**
   * Link-style action shown after the message.
   * Clicking it emits `actionClick` with the action object.
   *
   * @since 6.2.0
   */
  @Prop() action?: SystemBannerAction;

  /**
   * Shows a close button that lets the user dismiss the banner.
   * A dismissed banner stays hidden; render a new banner to show it again.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) dismissible = false;

  /**
   * Shows the status icon of the variant.
   *
   * @since 6.2.0
   */
  @Prop() hasIcon = false;

  /**
   * Accessible label of the close button.
   *
   * @since 6.2.0
   */
  @Prop() ariaLabelCloseButton = 'Close banner';

  /**
   * Accessible label of the status. Defaults to the variant name, for
   * example "Warning". Announced even when the icon is not shown.
   *
   * @since 6.2.0
   */
  @Prop() ariaLabelIcon?: string;

  /**
   * Emitted when the action is clicked. Call `preventDefault()` on the event
   * to cancel the navigation of an action with `href`.
   *
   * @since 6.2.0
   */
  @Event() actionClick!: EventEmitter<SystemBannerAction>;

  /**
   * Emitted when the close button is clicked. Call `preventDefault()` on the
   * event to keep the banner open.
   *
   * @since 6.2.0
   */
  @Event() closeClick!: EventEmitter<void>;

  /**
   * Emitted when the close animation has finished, right before the banner is
   * removed from the layout. Remove the banner or move focus in this event.
   * Inside `ix-application`, focus on the close button moves to the main
   * content. Elsewhere, move focus to a suitable element.
   *
   * @since 6.2.0
   */
  @Event() closeAnimationCompleted!: EventEmitter<void>;

  @State() private closed = false;

  private closing = false;

  private static readonly closeDuration = 300;

  private get resolvedVariant(): Variant {
    return Object.hasOwn(STATUS_LABELS, this.variant)
      ? this.variant
      : 'information';
  }

  private onActionClick(event: MouseEvent, action: SystemBannerAction) {
    const { defaultPrevented } = this.actionClick.emit(action);
    if (defaultPrevented) {
      event.preventDefault();
    }
  }

  private onCloseClick() {
    // Ignores repeated clicks during the fade.
    if (this.closing) {
      return;
    }

    const { defaultPrevented } = this.closeClick.emit();
    if (defaultPrevented) {
      return;
    }

    this.closing = true;
    const finishClose = () => {
      this.closed = true;
      this.closeAnimationCompleted.emit();
    };
    animate(this.hostElement, [{ opacity: 1 }, { opacity: 0 }], {
      duration: SystemBanner.closeDuration,
      easing: Easing.easeOutQuad,
      onComplete: finishClose,
      // An interrupted fade still closes; otherwise the close button stays dead.
      onStop: finishClose,
    });
  }

  private renderAction(action: SystemBannerAction) {
    const onClick = (event: MouseEvent) => this.onActionClick(event, action);

    if (action.href) {
      return (
        <a
          class="action"
          href={action.href}
          target={action.target}
          rel={action.target === '_blank' ? 'noopener noreferrer' : undefined}
          onClick={onClick}
        >
          {action.label}
        </a>
      );
    }

    return (
      <button type="button" class="action" onClick={onClick}>
        {action.label}
      </button>
    );
  }

  render() {
    const variant = this.resolvedVariant;
    const statusLabel = this.ariaLabelIcon?.trim() || STATUS_LABELS[variant];
    const role = ALERT_VARIANTS.has(variant) ? 'alert' : 'status';

    return (
      <Host class={{ closed: this.closed }}>
        <div class="banner">
          <div class="center">
            {/* Keyed by role: a new live region is announced reliably. */}
            <div class="content" role={role} key={role}>
              {/* Without the icon, the status is still announced. */}
              {this.hasIcon ? (
                <ix-icon
                  class="status-icon"
                  name={getBadgeStatusIcon(variant, true)}
                  size="16"
                  role="img"
                  aria-label={statusLabel}
                ></ix-icon>
              ) : (
                <span class="visually-hidden">{statusLabel}</span>
              )}
              <span class="message">
                <slot>{this.message}</slot>
              </span>
            </div>
            {this.action && this.renderAction(this.action)}
          </div>
          {this.dismissible && (
            <button
              type="button"
              class="close-button"
              aria-label={this.ariaLabelCloseButton}
              onClick={() => this.onCloseClick()}
            >
              <ix-icon
                name={iconClose}
                size="16"
                aria-hidden={a11yBoolean(true)}
              ></ix-icon>
            </button>
          )}
        </div>
      </Host>
    );
  }
}
