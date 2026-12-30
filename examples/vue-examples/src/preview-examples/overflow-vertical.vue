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
  { id: 'zoom-in', label: 'Zoom in' },
  { id: 'zoom-out', label: 'Zoom out' },
  { id: 'fit', label: 'Fit to view' },
  { id: 'reset', label: 'Reset view' },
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
      width: '120px',
      height: '130px',
      maxHeight: '100%',
      resize: 'vertical',
      overflow: 'auto',
    }"
  >
    <IxOverflow
      aria-label="View actions"
      orientation="vertical"
      style="height: 100%"
      @overflowChange="onOverflowChange"
    >
      <IxOverflowItem
        v-for="action in actions"
        :key="action.id"
        :item-id="action.id"
      >
        <IxButton>{{ action.label }}</IxButton>
      </IxOverflowItem>
      <IxDropdownButton
        slot="overflow-menu"
        variant="secondary"
        placement="right-start"
        :label="menuLabel"
        :aria-label-dropdown-button="`${menuLabel}, more view actions`"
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
