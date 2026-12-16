<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { IxButton, IxInlineNotification } from '@siemens/ix-vue';
import { nextTick, ref } from 'vue';

const visible = ref(true);
const showButton = ref<InstanceType<typeof IxButton>>();

const onCloseAnimationCompleted = async () => {
  visible.value = false;
  await nextTick();
  // The close button is gone, so focus a nearby element.
  // Kept rendered, so focus doesn't wait for its first render.
  (showButton.value?.$el as HTMLIxButtonElement | undefined)?.focus();
};
</script>

<style scoped src="./inline-notification-dismissible.css"></style>

<template>
  <div class="inline-notifications">
    <IxInlineNotification
      v-if="visible"
      variant="success"
      message="Configuration saved."
      dismissible
      @closeAnimationCompleted="onCloseAnimationCompleted"
    ></IxInlineNotification>
    <IxButton ref="showButton" :hidden="visible" @click="visible = true">
      Show notification
    </IxButton>
  </div>
</template>
