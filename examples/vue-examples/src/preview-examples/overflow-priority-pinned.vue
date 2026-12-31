<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
-->

<script setup lang="ts">
import type { IxOverflowCustomEvent, OverflowChangeEvent } from '@siemens/ix';
import {
  IxButton,
  IxDropdownButton,
  IxDropdownItem,
  IxOverflow,
  IxOverflowItem,
} from '@siemens/ix-vue';
import { computed, ref } from 'vue';

const actions = [
  { id: 'save', label: 'Save', pinned: true },
  { id: 'edit', label: 'Edit' },
  { id: 'duplicate', label: 'Duplicate', priority: 2 },
  { id: 'archive', label: 'Archive', priority: 1 },
  { id: 'share', label: 'Share' },
];
const hiddenIds = ref<string[]>([]);
const menuLabel = computed(
  () =>
    `+${hiddenIds.value.length} ${
      hiddenIds.value.length === 1 ? 'item' : 'items'
    }`
);

const onOverflowChange = (
  event: IxOverflowCustomEvent<OverflowChangeEvent>
) => {
  hiddenIds.value = event.detail.hiddenIds;
};
</script>

<template>
  <div
    :style="{
      width: '340px',
      maxWidth: '100%',
      resize: 'horizontal',
      overflow: 'auto',
    }"
  >
    <IxOverflow
      aria-label="Document actions"
      @overflowChange="onOverflowChange"
    >
      <IxOverflowItem
        v-for="action in actions"
        :key="action.id"
        :item-id="action.id"
        :priority="action.priority"
        :pinned="action.pinned"
      >
        <IxButton>{{ action.label }}</IxButton>
      </IxOverflowItem>
      <IxDropdownButton
        slot="overflow-menu"
        variant="secondary"
        :label="menuLabel"
        :aria-label-dropdown-button="`${menuLabel}, more actions`"
      >
        <IxDropdownItem
          v-for="action in actions.filter(({ id }) => hiddenIds.includes(id))"
          :key="action.id"
          :label="action.label"
        />
      </IxDropdownButton>
    </IxOverflow>
  </div>
</template>
