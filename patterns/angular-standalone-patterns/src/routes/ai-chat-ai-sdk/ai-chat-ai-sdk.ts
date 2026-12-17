/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Chat } from '@ai-sdk/angular';
import { Component, signal } from '@angular/core';
import type { MarkdownAction, MarkdownOptions } from '@siemens/ix';
import { createHighlightJs } from '@siemens/ix/code-highlight';
import {
  IxButton,
  IxChat,
  IxChatActivityTrace,
  IxChatAiMessage,
  IxChatAttachment,
  IxChatInput,
  IxChatSourceChip,
  IxChatTraceItem,
  IxChatUserMessage,
  IxIconButton,
  IxList,
  IxListItem,
  IxMarkdown,
  IxMessageBar,
  IxTypography,
} from '@siemens/ix-angular/standalone';
import { addIcons } from '@siemens/ix-icons';
import {
  iconAdd,
  iconAttach,
  iconCopy,
  iconError,
  iconInfo,
  iconRefresh,
  iconShare,
  iconSuccess,
  iconTrend,
  iconWarning,
} from '@siemens/ix-icons/icons';
import {
  getFileIcon,
  getFiles,
  getFollowUps,
  getSources,
  getText,
  getTraceLabel,
  getTraceSteps,
} from './message-parts';
import { createMockTransport } from './mock-transport';
import type { ChatMessage } from './mock-transport';

const markdownActionPrompts: Record<string, string> = {
  'create-work-order': 'Create a work order for press 13',
};

const mockFiles = [
  { filename: 'shift_report.pdf', mediaType: 'application/pdf' },
  { filename: 'vibration_trend.csv', mediaType: 'text/csv' },
  { filename: 'press_13.jpg', mediaType: 'image/jpeg' },
];

@Component({
  selector: 'app-ai-chat-ai-sdk',
  templateUrl: './ai-chat-ai-sdk.html',
  styleUrl: './ai-chat-ai-sdk.css',
  imports: [
    IxButton,
    IxChat,
    IxChatActivityTrace,
    IxChatAiMessage,
    IxChatAttachment,
    IxChatInput,
    IxChatSourceChip,
    IxChatTraceItem,
    IxChatUserMessage,
    IxIconButton,
    IxList,
    IxListItem,
    IxMarkdown,
    IxMessageBar,
    IxTypography,
  ],
})
export class AiChatAiSdk {
  readonly chat = new Chat<ChatMessage>({ transport: createMockTransport() });
  readonly markdownOptions: MarkdownOptions = { highlight: createHighlightJs() };
  readonly welcomePrompts = [
    'Summarize the open alarms',
    'Which assets need maintenance first?',
    'Draft a status update for the plant manager',
    'Simulate a failed request',
  ];
  readonly draft = signal('');
  readonly attachments = signal<typeof mockFiles>([]);

  readonly getFileIcon = getFileIcon;
  readonly getFiles = getFiles;
  readonly getSources = getSources;
  readonly getText = getText;
  readonly getTraceLabel = getTraceLabel;
  readonly getTraceSteps = getTraceSteps;

  constructor() {
    // Icons referenced by name in markdown directives (e.g. `icon=add`) must be registered.
    addIcons({
      iconAdd,
      iconAttach,
      iconCopy,
      iconError,
      iconInfo,
      iconRefresh,
      iconShare,
      iconSuccess,
      iconTrend,
      iconWarning,
    });
  }

  get busy() {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  get followUps() {
    const last = this.chat.messages.at(-1);
    return !this.busy && last?.role === 'assistant' ? getFollowUps(last) : [];
  }

  isActive(index: number) {
    return this.busy && index === this.chat.messages.length - 1;
  }

  send(text: string) {
    if (!text.trim() || this.busy) {
      return;
    }

    this.chat.sendMessage({
      text,
      files: this.attachments().map(({ filename, mediaType }) => ({
        type: 'file' as const,
        filename,
        mediaType,
        url: `data:${mediaType};base64,`,
      })),
    });
    this.attachments.set([]);
    this.draft.set('');
  }

  handleMarkdownAction({ detail }: CustomEvent<MarkdownAction>) {
    const prompt = markdownActionPrompts[detail.name];
    if (prompt) {
      this.send(prompt);
    }
  }

  attachFile() {
    this.attachments.update((current) => [
      ...current,
      mockFiles[current.length % mockFiles.length],
    ]);
  }

  removeAttachment(index: number) {
    this.attachments.update((current) => current.filter((_, i) => i !== index));
  }

  copy(text: string) {
    navigator.clipboard?.writeText(text);
  }
}
