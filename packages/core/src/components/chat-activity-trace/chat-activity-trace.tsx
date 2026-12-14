/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconChevronRightSmall } from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  Host,
  Prop,
  State,
  h,
} from '@stencil/core';
import { a11yBoolean } from '../utils/a11y';
import {
  hasFocusInDefaultSlot,
  hasNamedSlotContent,
  isContentNode,
} from '../utils/shadow-dom';

/**
 * Activity trace of an AI response: the ordered list of `ix-chat-trace-item` elements that shows how
 * the AI produced the response. Place it in the `trace` slot of `ix-chat-ai-message`.
 *
 * Without a label the Trace items are shown flat without a header (e.g. while the response is running).
 * Once a label is set (the `label` property or content in the `label` slot), a toggle header shows
 * the label and controls the visibility of the Trace items, e.g. set `label` and
 * `expanded="false"` when the response is complete.
 * The Trace items keep their DOM identity and focus when the label appears. To keep them visible
 * (e.g. a header from the start of the response), set `expanded` together with the label.
 * If the Trace items are hidden while one of them has focus, focus moves to the label toggle.
 *
 * The component is controlled and has no orchestration logic: the application decides when to show the
 * label, which items to expand and what to announce to screen readers.
 *
 * Mapping from Element chat messages:
 * `activity-trace` maps to `ix-chat-activity-trace` in the `trace` slot of the AI message,
 * `activity` maps to `ix-chat-trace-item` (with `input` and `output` as custom detail content),
 * and `loading` maps to `state="running"`.
 *
 * For nested steps (execution trace), place an `ix-chat-activity-trace` without label in the
 * detail of an `ix-chat-trace-item`. Use `hide-connector-line` only for nested input and output items.
 *
 * @since 6.1.0
 * @slot - Trace items (`ix-chat-trace-item`)
 * @slot label - Custom label content, e.g. text with metadata such as the duration or number of steps.
 * Replaces the `label` property. The content is part of the toggle button, so do not place interactive elements in it.
 */
@Component({
  tag: 'ix-chat-activity-trace',
  styleUrl: 'chat-activity-trace.scss',
  shadow: true,
})
export class ChatActivityTrace {
  /**
   * Label of the Activity trace, e.g. "Answer generated from 3 sources".
   * If set, a toggle header is shown that controls the visibility of the Trace items.
   * If neither this property nor the `label` slot is set, the Trace items are always shown without a header.
   * Content in the `label` slot takes precedence.
   */
  @Prop() label?: string;

  /**
   * Whether the Trace items are shown while a `label` is set.
   */
  @Prop({ mutable: true, reflect: true }) expanded: boolean = false;

  /**
   * Hides the line that connects the markers of the Trace items,
   * e.g. for nested input and output items.
   */
  @Prop() hideConnectorLine: boolean = false;

  /**
   * Emitted when the user toggles the label, with the requested `expanded` value.
   * Call `preventDefault()` to keep the current state.
   * The event does not bubble.
   */
  @Event({ bubbles: false }) expandedChange!: EventEmitter<boolean>;

  @Element() hostElement!: HTMLIxChatActivityTraceElement;

  @State() hasLabelSlot = false;

  private toggleButton?: HTMLButtonElement;
  private itemsContainer?: HTMLDivElement;
  private moveFocusToToggle = false;

  componentWillLoad() {
    this.hasLabelSlot = hasNamedSlotContent(this.hostElement, 'label');
  }

  private hasLabel() {
    return !!this.label || this.hasLabelSlot;
  }

  private isListVisible() {
    return !this.hasLabel() || this.expanded;
  }

  private handleLabelSlotChange(event: Event) {
    const slot = event.target as HTMLSlotElement;
    this.hasLabelSlot = slot
      .assignedNodes()
      .some((node) => isContentNode(node));
  }

  componentWillRender() {
    const isHiding =
      !!this.itemsContainer &&
      !this.itemsContainer.hidden &&
      !this.isListVisible();
    this.moveFocusToToggle =
      isHiding && hasFocusInDefaultSlot(this.hostElement);
  }

  componentDidRender() {
    if (this.moveFocusToToggle) {
      this.moveFocusToToggle = false;
      this.toggleButton?.focus();
    }
  }

  private toggle() {
    const expanded = !this.expanded;
    const { defaultPrevented } = this.expandedChange.emit(expanded);
    if (!defaultPrevented) {
      this.expanded = expanded;
    }
  }

  render() {
    const hasLabel = this.hasLabel();
    const isListVisible = this.isListVisible();

    return (
      <Host
        class={{
          'has-label': hasLabel,
          'hide-connector-line': this.hideConnectorLine,
        }}
      >
        <div class="header" hidden={!hasLabel}>
          <button
            type="button"
            class="toggle"
            ref={(ref) => (this.toggleButton = ref)}
            aria-expanded={a11yBoolean(this.expanded)}
            aria-controls="items"
            onClick={() => this.toggle()}
          >
            <ix-icon
              class={{ chevron: true, expanded: this.expanded }}
              name={iconChevronRightSmall}
              size="20"
              aria-hidden="true"
            ></ix-icon>
            <span class="label">
              <slot
                name="label"
                onSlotchange={(event) => this.handleLabelSlotChange(event)}
              >
                {this.label}
              </slot>
            </span>
          </button>
        </div>
        <div
          id="items"
          class="items"
          role="list"
          hidden={!isListVisible}
          ref={(ref) => (this.itemsContainer = ref)}
        >
          <slot></slot>
        </div>
      </Host>
    );
  }
}
