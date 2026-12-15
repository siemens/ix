<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { IxSystemBanner } from '@siemens/ix-vue';
</script>

<style scoped src="./system-banner-custom-message.css"></style>

<template>
  <div class="system-banners">
    <IxSystemBanner variant="caution">
      The system is unavailable on
      <strong>Saturday, 22:00 to 23:00 UTC</strong>.
    </IxSystemBanner>
  </div>
</template>
