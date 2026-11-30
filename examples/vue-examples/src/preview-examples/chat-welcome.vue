<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import type { ChatPromptSuggestion } from '@siemens/ix';
import {
  IxChat,
  IxChatInput,
  IxChatUserMessage,
  IxChatWelcome,
} from '@siemens/ix-vue';
import { ref } from 'vue';

const suggestions: ChatPromptSuggestion[] = [
  { label: 'Summarize the open alarms' },
  { label: 'Which assets need maintenance first?' },
  {
    label: 'Draft a status update',
    prompt: 'Draft a status update for the plant manager',
  },
];

const messages = ref<string[]>([]);

function selectSuggestion({ detail }: CustomEvent<ChatPromptSuggestion>) {
  messages.value.push(detail.prompt ?? detail.label);
}
</script>

<template>
  <IxChat class="chat-example__chat" style="height: 30rem">
    <IxChatWelcome
      slot="welcome"
      heading="How can I help you today?"
      :promptSuggestions="suggestions"
      @suggestionSelect="selectSuggestion"
    >
      <p>
        Ask about asset status, alarms or maintenance plans, or start with one
        of the suggestions below.
      </p>
    </IxChatWelcome>
    <IxChatUserMessage
      v-for="(message, index) in messages"
      :key="index"
      :message="message"
    ></IxChatUserMessage>
    <IxChatInput slot="prompt"></IxChatInput>
  </IxChat>
</template>
