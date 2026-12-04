/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import type { ChatPromptSuggestion } from '@siemens/ix';
import {
  IxChat,
  IxChatInput,
  IxChatUserMessage,
  IxChatWelcome,
} from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  templateUrl: './chat-welcome.html',
  imports: [IxChat, IxChatInput, IxChatUserMessage, IxChatWelcome],
})
export default class ChatWelcome {
  suggestions: ChatPromptSuggestion[] = [
    { label: 'Summarize the open alarms' },
    { label: 'Which assets need maintenance first?' },
    {
      label: 'Draft a status update',
      prompt: 'Draft a status update for the plant manager',
    },
  ];

  messages: string[] = [];

  selectSuggestion({ detail }: CustomEvent<ChatPromptSuggestion>) {
    this.messages.push(detail.prompt ?? detail.label);
  }
}

