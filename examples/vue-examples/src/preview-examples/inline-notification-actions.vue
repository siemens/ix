<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import type { InlineNotificationAction } from '@siemens/ix';
import { IxInlineNotification } from '@siemens/ix-vue';

const licenseActions: InlineNotificationAction[] = [
  { id: 'renew', label: 'Renew license' },
];

// Actions with href render as links.
const releaseActions: InlineNotificationAction[] = [
  { id: 'update', label: 'Update now' },
  {
    id: 'notes',
    label: 'Release notes',
    href: 'https://ix.siemens.io',
    target: '_blank',
  },
];

const onActionClick = (event: CustomEvent<InlineNotificationAction>) => {
  console.log('Action clicked:', event.detail.id);
};
</script>

<style scoped src="./inline-notification-actions.css"></style>

<template>
  <div class="inline-notifications">
    <IxInlineNotification
      variant="warning"
      message="Your license expires in 14 days."
      :actions="licenseActions"
      @actionClick="onActionClick"
    ></IxInlineNotification>
    <IxInlineNotification
      variant="information"
      size="large"
      heading="Version 3.2 available"
      message="The new version improves trend charts and adds CSV export."
      :actions="releaseActions"
      @actionClick="onActionClick"
    ></IxInlineNotification>
  </div>
</template>
