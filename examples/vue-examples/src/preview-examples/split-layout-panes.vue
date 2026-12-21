<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import {
  IxSplitLayout,
  IxSplitLayoutPane,
  IxTypography,
} from '@siemens/ix-vue';
</script>

<template>
  <IxSplitLayout style="height: 20rem">
    <IxSplitLayoutPane size="25%" min-size="10rem" collapsible>
      <div style="padding: 1rem">
        <IxTypography format="h4">Navigation</IxTypography>
      </div>
    </IxSplitLayoutPane>
    <IxSplitLayoutPane>
      <div style="padding: 1rem">
        <IxTypography format="h4">Content</IxTypography>
      </div>
    </IxSplitLayoutPane>
    <IxSplitLayoutPane size="15rem" max-size="25rem" disable-scrolling>
      <div style="padding: 1rem">
        <IxTypography format="h4">Details</IxTypography>
      </div>
    </IxSplitLayoutPane>
  </IxSplitLayout>
</template>
