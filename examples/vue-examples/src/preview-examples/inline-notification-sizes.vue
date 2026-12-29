<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import type { InlineNotificationAction } from '@siemens/ix';
import { IxInlineNotification } from '@siemens/ix-vue';

const smallActions: InlineNotificationAction[] = [
  { id: 'install', label: 'Install' },
];

const largeActions: InlineNotificationAction[] = [
  { id: 'install', label: 'Install' },
  { id: 'later', label: 'Remind me later' },
];
</script>

<style scoped src="./inline-notification-sizes.css"></style>

<template>
  <div class="inline-notifications">
    <IxInlineNotification
      variant="information"
      heading="Update available"
      message="Firmware 2.4 is ready to install."
      :actions="smallActions"
    ></IxInlineNotification>
    <IxInlineNotification
      variant="information"
      size="large"
      heading="Update available"
      message="Firmware 2.4 is ready to install. The controller restarts during the update, which takes about 5 minutes."
      :actions="largeActions"
    ></IxInlineNotification>
  </div>
</template>
