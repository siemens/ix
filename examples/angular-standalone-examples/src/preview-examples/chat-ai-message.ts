/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import type { ChatSource } from '@siemens/ix';
import {
  IxChat,
  IxChatAiMessage,
  IxChatSourceChip,
  IxIconButton,
} from '@siemens/ix-angular/standalone';
import { addIcons } from '@siemens/ix-icons';
import {
  iconCopy,
  iconRefresh,
  iconThumbDown,
  iconThumbUp,
} from '@siemens/ix-icons/icons';

@Component({
  selector: 'app-example',
  templateUrl: './chat-ai-message.html',
  imports: [IxChat, IxChatAiMessage, IxChatSourceChip, IxIconButton],
})
export default class ChatAiMessage {
  sources: ChatSource[] = [
    {
      title: 'Compressor manual',
      description: 'Section 4.2 – Vibration limits',
      url: 'https://www.siemens.com',
    },
    {
      title: 'Shift report',
      description: 'Acknowledged alarms from the last shift',
    },
  ];

  constructor() {
    addIcons({
      iconCopy,
      iconRefresh,
      iconThumbDown,
      iconThumbUp,
    });
  }
}
