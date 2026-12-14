/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconArrowDown } from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Host,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import Animation from '../utils/animation';
import { hasNamedSlotContent, hasSlottedContent } from '../utils/shadow-dom';

const WELCOME_SLOTS = [
  'welcome-header',
  'welcome-content',
  'welcome-action',
] as const;

type WelcomeSlot = (typeof WELCOME_SLOTS)[number];

const BOTTOM_THRESHOLD = 8;

/**
 * @documentation https://ix.siemens.io/docs/components/chat/guide.md
 * @figma-main-component-id 133528:33258
 * @since 5.2.0
 * @slot - Chat messages, for example ix-chat-user-message and ix-chat-ai-message
 * @slot prompt - Chat input displayed below the chat messages
 * @slot welcome-header - Welcome screen greeting and description. The welcome screen is displayed only while the chat has no messages.
 * @slot welcome-content - Welcome screen content, for example prompt categories and suggestions
 * @slot welcome-action - Welcome screen actions aligned to the end, for example to refresh the suggestions
 */
@Component({
  tag: 'ix-chat',
  styleUrl: 'chat.scss',
  shadow: true,
})
export class Chat {
  @Element() hostElement!: HTMLIxChatElement;

  /**
   * If true, the chat does not keep the latest content in view (Auto-scroll)
   * and does not show the scroll-to-latest button.
   * Use `scrollToBottom()` and `scrollToTop()` to scroll programmatically.
   *
   * By default, the chat follows added messages and growing message content
   * while the user is at the bottom. Auto-scroll stops when the user scrolls
   * away from the bottom and resumes when the user returns to the bottom,
   * activates the scroll-to-latest button or a new `ix-chat-user-message` is added
   * as the latest message (a direct child of `ix-chat`).
   *
   * @since 6.1.0
   */
  @Prop() suppressAutoScroll: boolean = false;

  /**
   * i18n accessible label for the scroll-to-latest button.
   *
   * @since 6.1.0
   */
  // eslint-disable-next-line @stencil-community/decorators-style
  @Prop({ attribute: 'i18n-scroll-to-latest' })
  i18nScrollToLatest = 'Scroll to latest';

  @State() hasPrompt = false;
  @State() hasMessages = false;
  @State() filledWelcomeSlots: WelcomeSlot[] = [];
  @State() isAtBottom = true;

  private messagesRef?: HTMLDivElement;
  private contentRef?: HTMLDivElement;
  private resizeObserver?: ResizeObserver;
  private followLatest = true;
  private lastScrollTop = 0;
  private readonly knownUserMessages = new WeakSet<Element>();
  private lastKnownMessage?: Element;

  @Watch('suppressAutoScroll')
  onSuppressAutoScrollChange() {
    this.updateIsAtBottom();
    this.followLatest = this.isAtBottom;
  }

  /**
   * Scrolls to the latest content and resumes Auto-scroll.
   * Scrolling is animated unless the user prefers reduced motion.
   *
   * @since 6.1.0
   */
  @Method()
  async scrollToBottom(): Promise<void> {
    this.followLatest = true;
    this.scrollMessagesTo('bottom', this.getScrollBehavior());
  }

  /**
   * Scrolls to the first message. Auto-scroll stops until the user returns to the bottom.
   * Scrolling is animated unless the user prefers reduced motion.
   *
   * @since 6.1.0
   */
  @Method()
  async scrollToTop(): Promise<void> {
    this.followLatest = false;
    this.scrollMessagesTo('top', this.getScrollBehavior());
  }

  connectedCallback() {
    this.observeContent();
  }

  componentWillLoad() {
    this.hasMessages = Array.from(this.hostElement.children).some(
      (element) => !element.getAttribute('slot')
    );
    this.filledWelcomeSlots = WELCOME_SLOTS.filter((name) =>
      hasNamedSlotContent(this.hostElement, name)
    );
  }

  componentDidLoad() {
    this.observeContent();
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
  }

  private observeContent() {
    if (
      !this.messagesRef ||
      !this.contentRef ||
      this.resizeObserver ||
      typeof ResizeObserver === 'undefined'
    ) {
      return;
    }

    // Observe the content (new or growing messages) and the viewport (e.g. a growing prompt)
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.contentRef);
    this.resizeObserver.observe(this.messagesRef);
  }

  private getScrollBehavior(): ScrollBehavior {
    return Animation.prefersReducedMotion() ? 'auto' : 'smooth';
  }

  private scrollMessagesTo(
    position: 'top' | 'bottom',
    behavior: ScrollBehavior
  ) {
    const messages = this.messagesRef;
    if (!messages) {
      return;
    }

    messages.scrollTo({
      top: position === 'top' ? 0 : messages.scrollHeight,
      behavior,
    });
  }

  private getDistanceFromBottom() {
    const messages = this.messagesRef;
    if (!messages) {
      return 0;
    }

    return messages.scrollHeight - messages.clientHeight - messages.scrollTop;
  }

  private isScrolledToBottom() {
    return this.getDistanceFromBottom() <= BOTTOM_THRESHOLD;
  }

  private updateIsAtBottom() {
    this.isAtBottom = this.isScrolledToBottom();
  }

  private handleResize() {
    // The welcome screen is read from the top, so only follow actual messages
    if (!this.suppressAutoScroll && this.followLatest && this.hasMessages) {
      this.scrollMessagesTo('bottom', 'auto');
    }

    this.updateIsAtBottom();

    if (!this.suppressAutoScroll && this.isAtBottom) {
      this.followLatest = true;
    }
  }

  private handleScroll() {
    const messages = this.messagesRef;
    if (!messages) {
      return;
    }

    const scrollTop = messages.scrollTop;

    if (this.isScrolledToBottom()) {
      this.followLatest = true;
    } else if (scrollTop < this.lastScrollTop) {
      this.followLatest = false;
    }

    this.lastScrollTop = scrollTop;
    this.updateIsAtBottom();
  }

  private handleMessagesSlotChange(event: Event) {
    const slot = event.target as HTMLSlotElement;
    const messages = slot.assignedElements({ flatten: true });
    this.hasMessages = messages.length > 0;
    const userMessages = messages.filter(
      (element) => element.tagName === 'IX-CHAT-USER-MESSAGE'
    );
    const latestUserMessage = userMessages[userMessages.length - 1];
    // Only a new latest user message (a sent prompt) re-engages Auto-scroll, not prepended history
    const hasNewLatestUserMessage =
      !!latestUserMessage &&
      !this.knownUserMessages.has(latestUserMessage) &&
      this.isAfterLastKnownMessage(latestUserMessage, messages);

    userMessages.forEach((element) => this.knownUserMessages.add(element));
    this.lastKnownMessage = messages[messages.length - 1];

    if (hasNewLatestUserMessage && !this.suppressAutoScroll) {
      this.followLatest = true;
      this.scrollMessagesTo('bottom', 'auto');
    }
  }

  private isAfterLastKnownMessage(element: Element, messages: Element[]) {
    const lastKnownMessage = this.lastKnownMessage;
    if (!lastKnownMessage || !messages.includes(lastKnownMessage)) {
      return true;
    }

    return !!(
      lastKnownMessage.compareDocumentPosition(element) &
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  }

  private handleScrollToLatestClick() {
    // The button disappears at the bottom; keep focus in the conversation.
    this.messagesRef?.focus({ preventScroll: true });
    this.scrollToBottom();
  }

  private hasAssignedContent(slot: HTMLSlotElement) {
    return slot.assignedNodes({ flatten: true }).some((node) => {
      return node.nodeType === 1 || !!node.textContent?.trim();
    });
  }

  private handleWelcomeSlotChange(name: WelcomeSlot, event: Event) {
    const hasContent = hasSlottedContent(event.target as HTMLSlotElement);
    const others = this.filledWelcomeSlots.filter((slot) => slot !== name);
    this.filledWelcomeSlots = hasContent ? [...others, name] : others;
  }

  private renderWelcome() {
    const hidden = this.hasMessages || this.filledWelcomeSlots.length === 0;

    return (
      <div class="welcome" hidden={hidden}>
        <ix-chat-welcome>
          {WELCOME_SLOTS.map((name) => (
            <slot
              name={name}
              slot={name.replace('welcome-', '')}
              onSlotchange={(event) =>
                this.handleWelcomeSlotChange(name, event)
              }
            ></slot>
          ))}
        </ix-chat-welcome>
      </div>
    );
  }

  private handlePromptSlotChange(event: Event) {
    this.hasPrompt = this.hasAssignedContent(event.target as HTMLSlotElement);
  }

  render() {
    const showScrollToLatest =
      this.hasMessages && !this.suppressAutoScroll && !this.isAtBottom;
    // Anchored to the prompt so the offset is measured from the chat input
    const scrollToLatest = showScrollToLatest && (
      <ix-icon-button
        class="scroll-to-latest"
        aria-label={this.i18nScrollToLatest}
        icon={iconArrowDown}
        oval
        size="16"
        variant="primary"
        onClick={() => this.handleScrollToLatestClick()}
      ></ix-icon-button>
    );

    return (
      <Host
        class={{
          'has-prompt': this.hasPrompt,
        }}
      >
        <div class="conversation">
          <div
            class={{
              messages: true,
              'has-content-below': !this.isAtBottom,
            }}
            part="messages"
            tabIndex={0}
            ref={(ref) => (this.messagesRef = ref)}
            onScroll={() => this.handleScroll()}
          >
            {this.renderWelcome()}
            <div
              class="messages-content"
              ref={(ref) => (this.contentRef = ref)}
            >
              <slot
                onSlotchange={(event) => this.handleMessagesSlotChange(event)}
              ></slot>
            </div>
          </div>
          {!this.hasPrompt && scrollToLatest}
        </div>
        <div class="prompt" part="prompt">
          <div class="prompt-content">
            {this.hasPrompt && scrollToLatest}
            <slot
              name="prompt"
              onSlotchange={(event) => this.handlePromptSlotChange(event)}
            ></slot>
          </div>
        </div>
      </Host>
    );
  }
}
