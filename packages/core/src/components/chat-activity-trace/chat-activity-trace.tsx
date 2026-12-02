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
 * Without a summary the Trace items are shown flat without a header (e.g. while the response is running).
 * Once a summary is set (the `summary` property or content in the `summary` slot), a toggle header shows
 * the Trace summary and controls the visibility of the Trace items, e.g. set `summary` and
 * `expanded="false"` when the response is complete.
 * The Trace items keep their DOM identity and focus when the summary appears. To keep them visible
 * (e.g. a header from the start of the response), set `expanded` together with the summary.
 * If the Trace items are hidden while one of them has focus, focus moves to the summary toggle.
 *
 * The component is controlled and has no orchestration logic: the application decides when to show the
 * summary, which items to expand and what to announce to screen readers.
 *
 * Mapping from Element chat messages:
 * `activity-trace` maps to `ix-chat-activity-trace` in the `trace` slot of the AI message,
 * `activity` maps to `ix-chat-trace-item`, each `input` entry and the `output` map to one
 * `ix-chat-trace-item-section` each, and `loading` maps to `state="running"`.
 *
 * For nested steps (execution trace), place an `ix-chat-activity-trace` without summary in the
 * detail of an `ix-chat-trace-item`.
 *
 * @since 6.1.0
 * @slot - Trace items (`ix-chat-trace-item`)
 * @slot summary - Custom Trace summary content, e.g. text with metadata such as the duration or number of steps.
 * Replaces the `summary` property. The content is part of the toggle button, so do not place interactive elements in it.
 */
@Component({
  tag: 'ix-chat-activity-trace',
  styleUrl: 'chat-activity-trace.scss',
  shadow: true,
})
export class ChatActivityTrace {
  /**
   * Trace summary, e.g. "Answer generated from 3 sources".
   * If set, a toggle header is shown that controls the visibility of the Trace items.
   * If neither this property nor the `summary` slot is set, the Trace items are always shown without a header.
   * Content in the `summary` slot takes precedence.
   */
  @Prop() summary?: string;

  /**
   * Whether the Trace items are shown while a `summary` is set.
   */
  @Prop({ mutable: true, reflect: true }) expanded: boolean = false;

  /**
   * Emitted when the user toggles the summary, with the requested `expanded` value.
   * Call `preventDefault()` to keep the current state.
   * The event does not bubble.
   */
  @Event({ bubbles: false }) expandedChange!: EventEmitter<boolean>;

  @Element() hostElement!: HTMLIxChatActivityTraceElement;

  @State() hasSummarySlot = false;

  private toggleButton?: HTMLButtonElement;
  private itemsContainer?: HTMLDivElement;
  private moveFocusToToggle = false;

  componentWillLoad() {
    this.hasSummarySlot = hasNamedSlotContent(this.hostElement, 'summary');
  }

  private hasSummary() {
    return !!this.summary || this.hasSummarySlot;
  }

  private isListVisible() {
    return !this.hasSummary() || this.expanded;
  }

  private handleSummarySlotChange(event: Event) {
    const slot = event.target as HTMLSlotElement;
    this.hasSummarySlot = slot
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
    const hasSummary = this.hasSummary();
    const isListVisible = this.isListVisible();

    return (
      <Host class={{ 'has-summary': hasSummary }}>
        <div class="header" hidden={!hasSummary}>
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
            <span class="summary">
              <slot
                name="summary"
                onSlotchange={(event) => this.handleSummarySlotChange(event)}
              >
                {this.summary}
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
