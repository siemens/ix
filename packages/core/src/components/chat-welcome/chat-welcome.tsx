/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Host, State, h } from '@stencil/core';
import { hasSlottedContent } from '../utils/shadow-dom';

type WelcomeRegion = 'header' | 'content' | 'action';

/**
 * Layout of the chat welcome screen. Rendered by `ix-chat`, which forwards its
 * `welcome-header`, `welcome-content` and `welcome-action` slots into it.
 *
 * @internal
 * @slot header - Greeting and description
 * @slot content - Main welcome content, e.g. prompt categories and suggestions
 * @slot action - Actions aligned to the end, e.g. "Refresh prompts"
 */
@Component({
  tag: 'ix-chat-welcome',
  styleUrl: 'chat-welcome.scss',
  shadow: true,
})
export class ChatWelcome {
  @State() filledRegions: Record<WelcomeRegion, boolean> = {
    header: false,
    content: false,
    action: false,
  };

  private handleSlotChange(region: WelcomeRegion, event: Event) {
    const hasContent = hasSlottedContent(event.target as HTMLSlotElement);
    if (this.filledRegions[region] !== hasContent) {
      this.filledRegions = { ...this.filledRegions, [region]: hasContent };
    }
  }

  private renderRegion(region: WelcomeRegion) {
    return (
      <div class={region} hidden={!this.filledRegions[region]}>
        <slot
          name={region}
          onSlotchange={(event) => this.handleSlotChange(region, event)}
        ></slot>
      </div>
    );
  }

  render() {
    return (
      <Host>
        {this.renderRegion('header')}
        <div
          class="body"
          hidden={!this.filledRegions.content && !this.filledRegions.action}
        >
          {this.renderRegion('content')}
          {this.renderRegion('action')}
        </div>
      </Host>
    );
  }
}
