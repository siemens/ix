<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { useChat } from '@ai-sdk/vue';
import type { MarkdownAction, MarkdownOptions } from '@siemens/ix';
import { createHighlightJs } from '@siemens/ix/code-highlight';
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
  IxMarkdown,
  IxMessageBar,
  IxTypography,
} from '@siemens/ix-vue';
import { computed, ref } from 'vue';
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

// Icons referenced by name in markdown directives (e.g. `icon=add`) must be registered.
addIcons({
  iconAdd,
  iconError,
  iconInfo,
  iconShare,
  iconSuccess,
  iconTrend,
  iconWarning,
});

const markdownOptions: MarkdownOptions = { highlight: createHighlightJs() };

const welcomePrompts = [
  'Summarize the open alarms',
  'Which assets need maintenance first?',
  'Draft a status update for the plant manager',
  'Simulate a failed request',
];

const markdownActionPrompts: Record<string, string> = {
  'create-work-order': 'Create a work order for press 13',
};

const mockFiles = [
  { filename: 'shift_report.pdf', mediaType: 'application/pdf' },
  { filename: 'vibration_trend.csv', mediaType: 'text/csv' },
  { filename: 'press_13.jpg', mediaType: 'image/jpeg' },
];

const { messages, status, error, sendMessage, regenerate, stop } =
  useChat<ChatMessage>({ transport: createMockTransport() });

const draft = ref('');
const attachments = ref<typeof mockFiles>([]);

const busy = computed(
  () => status.value === 'submitted' || status.value === 'streaming'
);
const followUps = computed(() => {
  const last = messages.value.at(-1);
  return !busy.value && last?.role === 'assistant' ? getFollowUps(last) : [];
});

function isActive(index: number) {
  return busy.value && index === messages.value.length - 1;
}

function send(text: string) {
  if (!text.trim() || busy.value) {
    return;
  }

  sendMessage({
    text,
    files: attachments.value.map(({ filename, mediaType }) => ({
      type: 'file',
      filename,
      mediaType,
      url: `data:${mediaType};base64,`,
    })),
  });
  attachments.value = [];
  draft.value = '';
}

function handleMarkdownAction({ detail }: CustomEvent<MarkdownAction>) {
  const prompt = markdownActionPrompts[detail.name];
  if (prompt) {
    send(prompt);
  }
}

function attachFile() {
  attachments.value = [
    ...attachments.value,
    mockFiles[attachments.value.length % mockFiles.length],
  ];
}

function removeAttachment(index: number) {
  attachments.value = attachments.value.filter((_, i) => i !== index);
}

function copy(text: string) {
  navigator.clipboard?.writeText(text);
}
</script>

<template>
  <IxChat style="height: 36rem">
    <div slot="welcome-header">
      <h2 class="chat-welcome__greeting">
        Hello, Jennie.
        <br />
        How can I help you today?
      </h2>
      <IxTypography format="body" text-color="secondary">
        Choose a suggested prompt below or type your own to begin. The Vercel AI
        SDK manages the conversation, the answers are mocked in the transport.
      </IxTypography>
    </div>
    <div slot="welcome-content" class="chat-welcome__prompts">
      <IxButton
        v-for="prompt in welcomePrompts"
        :key="prompt"
        variant="secondary"
        alignment="start"
        @click="send(prompt)"
      >
        {{ prompt }}
      </IxButton>
    </div>

    <template v-for="(message, index) in messages" :key="message.id">
      <IxChatUserMessage
        v-if="message.role === 'user'"
        :message="getText(message)"
      >
        <IxChatAttachment
          v-for="(file, fileIndex) in getFiles(message)"
          :key="fileIndex"
          slot="attachments"
          :fileName="file.name"
          :icon="file.icon"
          hideRemoveButton
        ></IxChatAttachment>
      </IxChatUserMessage>

      <IxChatAiMessage v-else>
        <IxChatActivityTrace
          v-if="getTraceSteps(message, isActive(index)).length > 0"
          slot="trace"
          :label="
            getTraceLabel(
              message,
              getTraceSteps(message, isActive(index)).length
            )
          "
        >
          <IxChatTraceItem
            v-for="(step, stepIndex) in getTraceSteps(message, isActive(index))"
            :key="stepIndex"
            :label="step.label"
            :icon="step.icon"
            :state="step.state"
          >
            <div v-if="step.input || step.output" class="trace-detail">
              <p v-if="step.input">{{ step.input }}</p>
              <p v-if="step.output">{{ step.output }}</p>
            </div>
          </IxChatTraceItem>
        </IxChatActivityTrace>

        <IxMarkdown
          v-if="getText(message)"
          :markdown="getText(message)"
          :streaming="isActive(index) && status === 'streaming'"
          :sources="getSources(message)"
          :options="markdownOptions"
          @actionClick="handleMarkdownAction"
        ></IxMarkdown>

        <template v-if="!isActive(index)">
          <IxIconButton
            slot="actions"
            aria-label="Copy"
            :icon="iconCopy"
            size="24"
            variant="subtle-tertiary"
            @click="copy(getText(message))"
          ></IxIconButton>
          <IxIconButton
            slot="actions"
            aria-label="Regenerate"
            :icon="iconRefresh"
            size="24"
            variant="subtle-tertiary"
            @click="regenerate({ messageId: message.id })"
          ></IxIconButton>
          <IxChatSourceChip
            v-if="getSources(message).length > 0"
            slot="sources"
            :sources="getSources(message)"
          ></IxChatSourceChip>
        </template>
      </IxChatAiMessage>
    </template>

    <IxMessageBar v-if="error" type="danger" persistent>
      {{ error.message }}
      <IxButton variant="tertiary" @click="regenerate()">Retry</IxButton>
    </IxMessageBar>

    <IxChatInput
      v-model="draft"
      slot="prompt"
      placeholder="Ask about alarms, maintenance or the line status..."
      :characterLimit="500"
      interruptible
      :state="busy ? 'processing' : 'input'"
      @promptSubmit="send($event.detail)"
      @promptInterrupt="stop()"
    >
      <IxChatAttachment
        v-for="(file, index) in attachments"
        :key="index"
        slot="attachments"
        :fileName="file.filename"
        :icon="getFileIcon(file.mediaType)"
        @removeClick="removeAttachment(index)"
      ></IxChatAttachment>
      <IxIconButton
        slot="start"
        aria-label="Attach file"
        :icon="iconAttach"
        size="24"
        variant="subtle-tertiary"
        @click="attachFile()"
      ></IxIconButton>

      <IxButton
        v-for="prompt in followUps"
        :key="prompt"
        slot="follow-up"
        variant="secondary"
        @click="send(prompt)"
      >
        {{ prompt }}
      </IxButton>
    </IxChatInput>
  </IxChat>
</template>

<style scoped>
.chat-welcome__greeting {
  margin: 0 0 var(--si-sys-sizing-spacing-y-40);
  font: var(--si-sys-typography-h1);
}

.chat-welcome__prompts {
  display: flex;
  flex-direction: column;
  gap: var(--si-sys-sizing-spacing-y-40);
}

.trace-detail {
  display: flex;
  flex-direction: column;
  gap: var(--si-sys-sizing-spacing-y-40);
  margin: 0;
  color: var(--si-sys-color-text-secondary);
  overflow-wrap: anywhere;
}

.trace-detail p {
  margin: 0;
}
</style>
