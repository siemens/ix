<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import type { SystemBannerAction } from '@siemens/ix';
import { IxSystemBanner } from '@siemens/ix-vue';

const updateAction: SystemBannerAction = { id: 'update', label: 'Update now' };

// An action with href renders as a link.
const licenseAction: SystemBannerAction = {
  id: 'renew',
  label: 'Renew license',
  href: 'https://ix.siemens.io',
  target: '_blank',
};

const onActionClick = (event: CustomEvent<SystemBannerAction>) => {
  console.log('Action clicked:', event.detail.id);
};
</script>

<style scoped src="./system-banner-action.css"></style>

<template>
  <div class="system-banners">
    <IxSystemBanner
      variant="information"
      message="A new version is available."
      :action="updateAction"
      @actionClick="onActionClick"
    ></IxSystemBanner>
    <IxSystemBanner
      variant="warning"
      message="Your license expires in 14 days."
      :action="licenseAction"
      @actionClick="onActionClick"
    ></IxSystemBanner>
  </div>
</template>
