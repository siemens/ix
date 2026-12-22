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
  Watch,
} from '@stencil/core';
import { a11yBoolean } from '../utils/a11y';
import { animate, Easing } from '../utils/animate';
import { createMutationObserver } from '../utils/mutation-observer';
import { hasSlottedContent } from '../utils/shadow-dom';
import type { StatusVariant } from '../utils/status.types';
import type {
  InlineNotificationAction,
  InlineNotificationSize,
} from './inline-notification.types';

type Variant = InlineNotification['variant'];

const STATUS_LABELS: Record<Variant, string> = {
  information: 'Information',
  success: 'Success',
  caution: 'Caution',
  warning: 'Warning',
  error: 'Error',
  danger: 'Danger',
  critical: 'Critical',
};

// Variants that need immediate attention are announced assertively.
const ALERT_VARIANTS: ReadonlySet<Variant> = new Set([
  'warning',
  'error',
  'danger',
  'critical',
]);

const MAX_ACTIONS = 2;

// TODO(EIX-358): add @documentation once the ix.siemens.io guide page is published.
/**
 * Contextual message shown inside a section of a page, for example above a
 * form, inside a card or inside a table.
 *
 * @figma-main-component-id 149997:25224
 * @since 6.2.0
 *
 * @slot - Message content. Replaces the `message` property when provided.
 */
@Component({
  tag: 'ix-inline-notification',
  styleUrl: 'inline-notification.scss',
  shadow: true,
})
export class InlineNotification {
  @Element() hostElement!: HTMLIxInlineNotificationElement;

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
   * Layout size. `small` shows the actions next to the title and message,
   * `large` stacks title, message and actions.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) size: InlineNotificationSize = 'small';

  /**
   * Optional title shown before the message.
   *
   * @since 6.2.0
   */
  @Prop() heading?: string;

  /**
   * Message text. Slotted content takes precedence.
   *
   * @since 6.2.0
   */
  @Prop() message?: string;

  /**
   * Link-style actions, at most 2 are rendered.
   * Clicking an action emits `actionClick` with the action object.
   *
   * @since 6.2.0
   */
  @Prop() actions: InlineNotificationAction[] = [];

  /**
   * Shows a close button that lets the user dismiss the notification.
   * A dismissed notification stays hidden; render a new one to show it again.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) dismissible = false;

  /**
   * Accessible label of the close button.
   *
   * @since 6.2.0
   */
  @Prop() ariaLabelCloseButton = 'Close notification';

  /**
   * Accessible label of the status icon. Defaults to the variant name, for
   * example "Warning".
   *
   * @since 6.2.0
   */
  @Prop() ariaLabelIcon?: string;

  /**
   * Emitted when an action is clicked. Call `preventDefault()` on the event to
   * cancel the navigation of an action with `href`.
   *
   * @since 6.2.0
   */
  @Event() actionClick!: EventEmitter<InlineNotificationAction>;

  /**
   * Emitted when the close button is clicked. Call `preventDefault()` on the
   * event to keep the notification open.
   *
   * @since 6.2.0
   */
  @Event() closeClick!: EventEmitter<void>;

  /**
   * Emitted after the close animation has finished and the notification is
   * hidden. Move focus to a suitable element in this event.
   *
   * @since 6.2.0
   */
  @Event() closeAnimationCompleted!: EventEmitter<void>;

  @State() private closed = false;
  @State() private hasSlottedMessage = false;

  private closing = false;
  private closeEventPending = false;
  private messageSlot?: HTMLSlotElement;
  // slotchange misses in-place text edits, e.g. Vue/Angular interpolation.
  private readonly textObserver = createMutationObserver(() =>
    this.updateHasSlottedMessage()
  );

  private static readonly closeDuration = 300;

  @Watch('variant')
  validateVariant() {
    if (!Object.hasOwn(STATUS_LABELS, this.variant)) {
      console.warn(
        `ix-inline-notification: unsupported variant "${this.variant}", falling back to "information".`,
        this.hostElement
      );
    }
  }

  @Watch('actions')
  validateActions() {
    if (this.actions != null && !Array.isArray(this.actions)) {
      console.warn(
        'ix-inline-notification: actions must be an array, set it as a property instead of an attribute.',
        this.hostElement
      );
      return;
    }

    const actions = this.getActions();
    if (actions.length > MAX_ACTIONS) {
      console.warn(
        `ix-inline-notification: supports at most ${MAX_ACTIONS} actions, the remaining actions are not rendered.`
      );
    }

    if (actions.some((action) => !action.label?.trim())) {
      console.warn(
        'ix-inline-notification: actions without a label are not rendered.'
      );
    }

    const ids = actions.map((action) => action.id);
    if (new Set(ids).size !== ids.length) {
      console.warn(
        'ix-inline-notification: action ids must be unique to tell them apart in actionClick.'
      );
    }
  }

  connectedCallback() {
    this.textObserver.observe(this.hostElement, {
      characterData: true,
      subtree: true,
    });
  }

  disconnectedCallback() {
    this.textObserver.disconnect();
    // A detached host doesn't re-render, so componentDidRender won't emit.
    if (this.closeEventPending) {
      this.closeEventPending = false;
      this.closeAnimationCompleted.emit();
    }
  }

  componentWillLoad() {
    this.validateVariant();
    this.validateActions();
  }

  componentDidLoad() {
    // slotchange may not fire for the initial assignment.
    this.updateHasSlottedMessage();
  }

  componentDidRender() {
    // Emitted once the closed state is rendered, so listeners see it hidden.
    if (this.closeEventPending && this.closed) {
      this.closeEventPending = false;
      this.closeAnimationCompleted.emit();
    }
  }

  private updateHasSlottedMessage() {
    this.hasSlottedMessage = hasSlottedContent(this.messageSlot);
  }

  private get resolvedVariant(): Variant {
    return Object.hasOwn(STATUS_LABELS, this.variant)
      ? this.variant
      : 'information';
  }

  private getActions(): InlineNotificationAction[] {
    return Array.isArray(this.actions) ? this.actions : [];
  }

  private onActionClick(event: MouseEvent, action: InlineNotificationAction) {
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
      if (this.hostElement.isConnected) {
        this.closeEventPending = true;
      } else {
        this.closeAnimationCompleted.emit();
      }
    };
    animate(this.hostElement, [{ opacity: 1 }, { opacity: 0 }], {
      duration: InlineNotification.closeDuration,
      easing: Easing.easeOutQuad,
      onComplete: finishClose,
      // An interrupted fade still closes; otherwise the close button stays dead.
      onStop: finishClose,
    });
  }

  private renderAction(action: InlineNotificationAction) {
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
    const actions = this.getActions()
      .filter((action) => action.label?.trim())
      .slice(0, MAX_ACTIONS);
    const variant = this.resolvedVariant;
    const statusLabel = this.ariaLabelIcon?.trim() || STATUS_LABELS[variant];
    const hasMessage = this.hasSlottedMessage || !!this.message;
    const role = ALERT_VARIANTS.has(variant) ? 'alert' : 'status';

    return (
      <Host class={{ closed: this.closed }}>
        <div class="notification">
          {/* Keyed by role: a new live region is announced reliably. */}
          <div class="content" role={role} key={role}>
            <ix-badge
              class="status-icon"
              type="status-icon"
              variant={variant}
              role="img"
              aria-label={statusLabel}
            ></ix-badge>
            <div class="text">
              {this.heading && (
                <span class="heading">
                  {this.heading}
                  {/* Screen readers otherwise run heading and message together. */}
                  {hasMessage && <span class="separator">. </span>}
                </span>
              )}
              {/* Hidden, not removed: the slot must stay to detect content. */}
              <span class="message" hidden={!hasMessage}>
                {/* Not slot fallback: whitespace-only light DOM would hide it. */}
                <slot
                  ref={(slot) => (this.messageSlot = slot)}
                  onSlotchange={() => this.updateHasSlottedMessage()}
                ></slot>
                {!this.hasSlottedMessage && this.message}
              </span>
            </div>
          </div>
          {actions.length > 0 && (
            <div class="actions">
              {actions.map((action) => this.renderAction(action))}
            </div>
          )}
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
