<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import {
  IxApplication,
  IxApplicationHeader,
  IxButton,
  IxContent,
  IxContentHeader,
  IxMenu,
  IxMenuItem,
  IxSystemBanner,
} from '@siemens/ix-vue';
import { ref } from 'vue';

// ix-application moves focus from the close button to the main content.
const visible = ref(true);
</script>

<style scoped src="./system-banner-dismissible.css"></style>

<template>
  <IxApplication>
    <IxSystemBanner
      v-if="visible"
      slot="banner"
      variant="danger"
      message="The connection to the server was lost. Changes are saved locally."
      dismissible
      @closeAnimationCompleted="visible = false"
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
      <div class="content">
        <IxButton v-if="!visible" @click="visible = true">Show banner</IxButton>
      </div>
    </IxContent>
  </IxApplication>
</template>
