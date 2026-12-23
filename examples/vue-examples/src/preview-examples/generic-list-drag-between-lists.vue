<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { IxList, IxListItem, IxTypography } from '@siemens/ix-vue';
import { addIcons } from '@siemens/ix-icons';
import { iconProject } from '@siemens/ix-icons/icons';

addIcons({ iconProject });
</script>

<style scoped src="./generic-list-drag-between-lists.css"></style>

<template>
  <div class="lists">
    <section>
      <IxTypography id="active-projects" format="h4">
        Active projects
      </IxTypography>
      <IxList
        draggable
        drag-group="projects"
        aria-labelledby="active-projects"
        @itemTransfer="console.log"
      >
        <IxListItem icon="project" label="Factory overview"></IxListItem>
        <IxListItem icon="project" label="Production line 1"></IxListItem>
        <IxListItem icon="project" label="Production line 2"></IxListItem>
      </IxList>
    </section>
    <section>
      <IxTypography id="archived-projects" format="h4">
        Archived projects
      </IxTypography>
      <IxList
        draggable
        drag-group="projects"
        aria-labelledby="archived-projects"
        @itemTransfer="console.log"
      >
        <IxListItem icon="project" label="Old plant"></IxListItem>
        <IxListItem icon="project" label="Test line"></IxListItem>
      </IxList>
    </section>
  </div>
</template>
