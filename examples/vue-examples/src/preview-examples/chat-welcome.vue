<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { iconRefresh } from '@siemens/ix-icons/icons';
import {
  IxButton,
  IxChat,
  IxChatInput,
  IxChatUserMessage,
} from '@siemens/ix-vue';
import { ref } from 'vue';

const prompts = [
  'Summarize the open alarms',
  'Which assets need maintenance first?',
  'Draft a status update for the plant manager',
];

const messages = ref<string[]>([]);
</script>

<style scoped src="./chat-welcome.css"></style>

<template>
  <IxChat class="chat-example__chat" style="height: 30rem">
    <div slot="welcome-header" class="welcome-header">
      <h2>How can I help you today?</h2>
      <p>Choose a suggested prompt below or type your own to begin.</p>
    </div>
    <div slot="welcome-content" class="welcome-prompts">
      <IxButton
        v-for="prompt in prompts"
        :key="prompt"
        variant="secondary"
        alignment="start"
        @click="messages.push(prompt)"
      >
        {{ prompt }}
      </IxButton>
    </div>
    <IxButton slot="welcome-action" variant="tertiary" :icon="iconRefresh">
      Refresh prompts
    </IxButton>
    <IxChatUserMessage
      v-for="(message, index) in messages"
      :key="index"
      :message="message"
    ></IxChatUserMessage>
    <IxChatInput slot="prompt"></IxChatInput>
  </IxChat>
</template>
