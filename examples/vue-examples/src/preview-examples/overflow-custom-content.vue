<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
-->

<script setup lang="ts">
import type { IxOverflowCustomEvent, OverflowChangeEvent } from '@siemens/ix';
import {
  IxChip,
  IxDropdownButton,
  IxDropdownItem,
  IxOverflow,
  IxOverflowItem,
} from '@siemens/ix-vue';
import { computed, ref } from 'vue';

const filters = [
  { id: 'status', label: 'Status: Open' },
  { id: 'owner', label: 'Owner: Alex' },
  { id: 'priority', label: 'Priority: High' },
  { id: 'label', label: 'Label: Urgent' },
];
const hiddenIds = ref<string[]>([]);
const menuLabel = computed(
  () =>
    `+${hiddenIds.value.length} ${
      hiddenIds.value.length === 1 ? 'filter' : 'filters'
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
      width: '420px',
      maxWidth: '100%',
      resize: 'horizontal',
      overflow: 'auto',
    }"
  >
    <IxOverflow aria-label="Active filters" @overflowChange="onOverflowChange">
      <span>Filters:</span>
      <IxOverflowItem
        v-for="filter in filters"
        :key="filter.id"
        :item-id="filter.id"
      >
        <IxChip>{{ filter.label }}</IxChip>
      </IxOverflowItem>
      <IxDropdownButton
        slot="overflow-menu"
        variant="secondary"
        :label="menuLabel"
        :aria-label-dropdown-button="`${menuLabel}, more filters`"
      >
        <IxDropdownItem
          v-for="filter in filters.filter(({ id }) => hiddenIds.includes(id))"
          :key="filter.id"
          :label="filter.label"
        />
      </IxDropdownButton>
    </IxOverflow>
  </div>
</template>
