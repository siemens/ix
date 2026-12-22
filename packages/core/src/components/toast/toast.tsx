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
  h,
  Host,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import type { ToastType } from './toast.types';
import { hasSlottedContent } from '../utils/shadow-dom';
import {
  iconAlarm,
  iconClose,
  iconError,
  iconInfo,
  iconSuccess,
  iconWarning,
  iconWarningOctagon,
  iconWarningRhomb,
} from '@siemens/ix-icons/icons';

/**
 * Transient notification message that appears temporarily.
 *
 * @documentation https://ix.siemens.io/docs/components/toast/guide.md
 *
 * @slot - Toast message content.
 * @slot action - Optional toast action content. Empty actions do not reserve spacing.
 */
@Component({
  tag: 'ix-toast',
  styleUrl: 'toast.scss',
  shadow: true,
})
export class Toast {
  /**
   * Toast type, determining the status icon and left-side status strip color.
   * Defaults to `information`.
   */
  @Prop({ reflect: true }) type: ToastType = 'information';

  /**
   * Toast title
   */
  @Prop() toastTitle?: string;

  /**
   * Autoclose title after delay
   */
  @Prop() autoCloseDelay = 5000;

  /**
   * Autoclose behavior
   */
  @Prop() preventAutoClose = false;

  /**
   * Icon of toast
   */
  @Prop() icon?: string;

  /**
   * Icon color as a CSS custom property name, for example
   * `--si-sys-color-text-primary`.
   */
  @Prop() iconColor?: string;

  /**
   * Allows to hide the icon in the toast.
   */
  @Prop() hideIcon: boolean = false;

  /**
   * ARIA label for the close icon button.
   * Will be set as aria-label on the nested HTML button element.
   */
  @Prop() ariaLabelCloseIconButton?: string = 'Close toast';

  /**
   * Toast closed
   */
  @Event() closeToast!: EventEmitter;

  @State() progress = 0;
  @State() touched = false;
  @State() paused = false;
  @State() private hasAction = false;

  /**
   * Changing this value re-creates the progress bar, which restarts the
   * auto-close countdown.
   */
  @State() private autoCloseCycle = 0;

  @Element() hostElement!: HTMLIxToastElement;

  private static readonly toastTypeIcons: Record<ToastType, string> = {
    base: iconInfo,
    danger: iconAlarm,
    warning: iconWarning,
    caution: iconWarningRhomb,
    information: iconInfo,
    critical: iconWarningOctagon,
    success: iconSuccess,
    error: iconError,
  };

  private getIcon() {
    if (this.icon) {
      return (
        <ix-icon
          data-testid="toast-icon"
          aria-hidden="true"
          name={this.icon}
          color={this.iconColor}
        />
      );
    }

    const icon = Toast.toastTypeIcons[this.type];
    if (!icon) {
      return null;
    }

    return (
      <ix-icon
        data-testid="toast-icon"
        aria-hidden="true"
        class="status-icon"
        name={icon}
      />
    );
  }

  private isClosing = false;

  private close() {
    if (this.isClosing) {
      return;
    }
    this.isClosing = true;

    let closed = false;
    const emitClose = () => {
      if (closed) {
        return;
      }
      closed = true;
      this.hostElement.removeEventListener('animationend', onAnimationEnd);
      this.closeToast.emit();
    };
    const onAnimationEnd = (event: AnimationEvent) => {
      if (
        event.target === this.hostElement &&
        event.animationName === 'toast-fade-out'
      ) {
        emitClose();
      }
    };

    this.hostElement.addEventListener('animationend', onAnimationEnd);
    this.hostElement.classList.add('toast-fade-out');

    // Fallback in case `animationend` is not fired (e.g. no animation applied)
    const fallbackMs = this.getAnimationDurationMs() + 50;
    setTimeout(emitClose, fallbackMs);
  }

  private getAnimationDurationMs() {
    const { animationDuration } = window.getComputedStyle(this.hostElement);
    const value = parseFloat(animationDuration);

    if (!Number.isFinite(value)) {
      return 0;
    }

    return animationDuration.trim().endsWith('ms') ? value : value * 1000;
  }

  @Watch('autoCloseDelay')
  onAutoCloseDelayChange() {
    this.restartAutoCloseCountdown();
  }

  private restartAutoCloseCountdown() {
    if (this.isClosing) {
      return;
    }
    this.autoCloseCycle++;
  }

  /**
   * Restart the auto-close countdown with the full delay. Has no effect once
   * the toast has started closing.
   *
   * @internal
   */
  @Method()
  async restartAutoClose() {
    this.restartAutoCloseCountdown();
  }

  /**
   * Pause the toast's auto-close progress bar and timer.
   */
  @Method()
  async pause() {
    this.paused = true;
  }

  /**
   * Resume the toast's auto-close progress bar and timer if previously paused.
   */
  @Method()
  async resume() {
    this.paused = false;
  }

  /**
   * Returns whether the toast is currently paused (auto-close is paused).
   */
  @Method()
  async isPaused(): Promise<boolean> {
    return this.paused || this.touched;
  }

  render() {
    const icon = this.hideIcon ? null : this.getIcon();
    let progressBarStyle: Record<string, string>;

    const progressBarClass = ['toast-progress-bar'];

    progressBarStyle = {
      animationDuration: `${this.autoCloseDelay}ms`,
      animationPlayState: this.touched || this.paused ? 'paused' : 'running',
    };

    progressBarClass.push('toast-progress-bar--animated');

    return (
      <Host role="alert" aria-live="polite" aria-atomic="true">
        <div
          class="toast-body"
          onPointerLeave={() => {
            this.touched = false;
          }}
          onPointerEnter={() => {
            this.touched = true;
          }}
        >
          {icon ? (
            <div class="toast-icon" aria-hidden="true">
              {icon}
            </div>
          ) : null}
          <div class="toast-content">
            {this.toastTitle ? (
              <ix-typography class="toast-title" format="h5">
                {this.toastTitle}
              </ix-typography>
            ) : null}
            <div class="toast-message">
              <slot></slot>
            </div>
            <div
              class={{
                'toast-action': true,
                'toast-action--empty': !this.hasAction,
              }}
            >
              <slot
                name="action"
                onSlotchange={(event) => {
                  this.hasAction = hasSlottedContent(
                    event.target as HTMLSlotElement
                  );
                }}
              ></slot>
            </div>
          </div>
          <div class="toast-close">
            <ix-icon-button
              icon={iconClose}
              iconColor="--si-sys-color-text-secondary"
              variant="tertiary"
              onClick={() => this.closeToast.emit()}
              aria-label={this.ariaLabelCloseIconButton}
            />
          </div>
        </div>
        {!this.preventAutoClose && (
          <div
            key={this.autoCloseCycle}
            class={progressBarClass.join(' ')}
            style={progressBarStyle}
            onAnimationEnd={() => {
              this.close();
            }}
            onTransitionEnd={() => {
              if (this.progress === 0) {
                this.close();
              }
            }}
          ></div>
        )}
      </Host>
    );
  }
}
