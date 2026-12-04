/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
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
  Host,
  Prop,
  State,
  h,
} from '@stencil/core';
import { hasDefaultSlotContent, hasSlottedContent } from '../utils/shadow-dom';
import type { ChatPromptSuggestion } from './chat-welcome.types';

/**
 * Welcome screen of a chat: a greeting, free content and Prompt suggestions.
 * Place it in the `welcome` slot of `ix-chat`, which shows it only while the chat has no messages.
 *
 * @since 6.1.0
 * @slot - Free content displayed below the heading, e.g. a short description of what the assistant can do
 * @slot suggestions - Additional Prompt suggestions displayed after `promptSuggestions`. Use `ix-button variant="secondary"` and handle its `click` event in the application.
 */
@Component({
  tag: 'ix-chat-welcome',
  styleUrl: 'chat-welcome.scss',
  shadow: true,
})
export class ChatWelcome {
  @Element() hostElement!: HTMLIxChatWelcomeElement;
  /**
   * Greeting displayed as heading, e.g. "How can I help you today?"
   */
  @Prop() heading?: string;

  /**
   * Prompt suggestions rendered as secondary buttons before the `suggestions` slot
   */
  @Prop() promptSuggestions?: ChatPromptSuggestion[];

  /**
   * Emitted when the user selects an item of `promptSuggestions`, with the item as detail
   */
  @Event() suggestionSelect!: EventEmitter<ChatPromptSuggestion>;

  @State() hasContent = false;
  @State() hasSlottedSuggestions = false;

  componentWillLoad() {
    this.hasContent = hasDefaultSlotContent(this.hostElement);
    this.hasSlottedSuggestions = Array.from(this.hostElement.children).some(
      (el) => el.getAttribute('slot') === 'suggestions'
    );
  }

  render() {
    const promptSuggestions = this.promptSuggestions ?? [];
    const hasSuggestions =
      promptSuggestions.length > 0 || this.hasSlottedSuggestions;

    return (
      <Host>
        {this.heading && <h2 class="heading">{this.heading}</h2>}
        <div class="content" hidden={!this.hasContent}>
          <slot
            onSlotchange={(event) =>
              (this.hasContent = hasSlottedContent(
                event.target as HTMLSlotElement
              ))
            }
          ></slot>
        </div>
        <div class="suggestions" hidden={!hasSuggestions}>
          {promptSuggestions.map((suggestion) => (
            <ix-button
              class="suggestion"
              variant="secondary"
              icon={suggestion.icon}
              onClick={() => this.suggestionSelect.emit(suggestion)}
            >
              {suggestion.label}
            </ix-button>
          ))}
          <slot
            name="suggestions"
            onSlotchange={(event) =>
              (this.hasSlottedSuggestions = hasSlottedContent(
                event.target as HTMLSlotElement
              ))
            }
          ></slot>
        </div>
      </Host>
    );
  }
}
