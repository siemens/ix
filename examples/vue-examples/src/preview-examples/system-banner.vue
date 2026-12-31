<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import type { SystemBannerAction } from '@siemens/ix';
import {
  IxApplication,
  IxApplicationHeader,
  IxContent,
  IxContentHeader,
  IxMenu,
  IxMenuItem,
  IxSystemBanner,
} from '@siemens/ix-vue';

const action: SystemBannerAction = { id: 'details', label: 'Details' };

const onActionClick = (event: CustomEvent<SystemBannerAction>) => {
  console.log('Action clicked:', event.detail.id);
};
</script>

<template>
  <IxApplication>
    <IxSystemBanner
      slot="banner"
      variant="warning"
      message="Scheduled maintenance on Saturday from 22:00 to 23:00 UTC. Some services may be unavailable."
      :action="action"
      dismissible
      @actionClick="onActionClick"
    ></IxSystemBanner>

    <IxApplicationHeader name="My Application">
      <div class="placeholder-logo" slot="logo"></div>
    </IxApplicationHeader>

    <IxMenu>
      <IxMenuItem>Item 1</IxMenuItem>
      <IxMenuItem>Item 2</IxMenuItem>
    </IxMenu>

    <IxContent>
      <IxContentHeader
        slot="header"
        header-title="My Content Page"
      ></IxContentHeader>
    </IxContent>
  </IxApplication>
</template>
