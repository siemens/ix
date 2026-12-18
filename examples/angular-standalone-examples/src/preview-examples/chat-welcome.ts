/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import {
  IxButton,
  IxChat,
  IxChatInput,
  IxChatUserMessage,
} from '@siemens/ix-angular/standalone';
import { iconRefresh } from '@siemens/ix-icons/icons';

@Component({
  selector: 'app-example',
  templateUrl: './chat-welcome.html',
  styleUrls: ['./chat-welcome.css'],
  imports: [IxButton, IxChat, IxChatInput, IxChatUserMessage],
})
export default class ChatWelcome {
  readonly iconRefresh = iconRefresh;

  prompts = [
    'Summarize the open alarms',
    'Which assets need maintenance first?',
    'Draft a status update for the plant manager',
  ];

  messages: string[] = [];
}
