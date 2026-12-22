<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { IxInlineNotification } from '@siemens/ix-vue';
</script>

<style scoped src="./inline-notification-custom-message.css"></style>

<template>
  <div class="inline-notifications">
    <IxInlineNotification variant="caution" heading="Scheduled maintenance">
      The system is unavailable on
      <strong>Saturday, 02:00 to 04:00 UTC</strong>.
    </IxInlineNotification>
  </div>
</template>
