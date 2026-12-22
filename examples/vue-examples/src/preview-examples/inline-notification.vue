<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import type { InlineNotificationAction } from '@siemens/ix';
import { IxInlineNotification } from '@siemens/ix-vue';

const updateActions: InlineNotificationAction[] = [
  { id: 'install', label: 'Install' },
];

const reportActions: InlineNotificationAction[] = [
  { id: 'retry', label: 'Try again' },
  { id: 'settings', label: 'Open settings' },
];

const onActionClick = (event: CustomEvent<InlineNotificationAction>) => {
  console.log('Action clicked:', event.detail.id);
};
</script>

<style scoped src="./inline-notification.css"></style>

<template>
  <div class="inline-notifications">
    <IxInlineNotification
      variant="information"
      heading="Update available"
      message="Firmware 2.4 is ready to install."
      :actions="updateActions"
      dismissible
      @actionClick="onActionClick"
    ></IxInlineNotification>
    <IxInlineNotification
      variant="warning"
      message="Sensor S-12 reports values outside the expected range."
    ></IxInlineNotification>
    <IxInlineNotification
      variant="error"
      size="large"
      heading="Report could not be generated"
      message="The data source did not respond in time. Try again or check the connection settings."
      :actions="reportActions"
      dismissible
      @actionClick="onActionClick"
    ></IxInlineNotification>
  </div>
</template>
