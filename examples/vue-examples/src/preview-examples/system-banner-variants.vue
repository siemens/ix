<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { IxSystemBanner } from '@siemens/ix-vue';
</script>

<style scoped src="./system-banner-variants.css"></style>

<template>
  <div class="system-banners">
    <IxSystemBanner
      variant="information"
      message="A new version is available."
      has-icon
    ></IxSystemBanner>
    <IxSystemBanner
      variant="success"
      message="The connection was restored."
      has-icon
    ></IxSystemBanner>
    <IxSystemBanner
      variant="warning"
      message="Some services respond slowly."
      has-icon
    ></IxSystemBanner>
    <IxSystemBanner
      variant="caution"
      message="Scheduled maintenance on Saturday from 22:00 to 23:00 UTC."
      has-icon
    ></IxSystemBanner>
    <IxSystemBanner
      variant="danger"
      message="The connection to the server was lost."
      has-icon
    ></IxSystemBanner>
    <IxSystemBanner
      variant="critical"
      message="The plant is in emergency stop."
      has-icon
    ></IxSystemBanner>
    <IxSystemBanner
      variant="error"
      message="Changes could not be synchronized."
      has-icon
    ></IxSystemBanner>
  </div>
</template>
