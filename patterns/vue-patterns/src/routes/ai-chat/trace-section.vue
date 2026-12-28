<!--
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { iconChevronRightSmall } from '@siemens/ix-icons/icons';
import { IxIcon, IxTypography } from '@siemens/ix-vue';
import { ref, useId } from 'vue';

const { collapsible = false } = defineProps<{
  heading: string;
  collapsible?: boolean;
}>();

const contentId = useId();
const expanded = ref(false);
</script>

<template>
  <div class="trace-section">
    <button
      v-if="collapsible"
      type="button"
      class="trace-section__heading trace-section__toggle"
      :aria-expanded="expanded"
      :aria-controls="contentId"
      @click="expanded = !expanded"
    >
      <IxIcon
        :class="[
          'trace-section__chevron',
          { 'trace-section__chevron--expanded': expanded },
        ]"
        :name="iconChevronRightSmall"
        size="16"
        aria-hidden="true"
      ></IxIcon>
      <IxTypography format="h6">{{ heading }}</IxTypography>
    </button>
    <IxTypography v-else format="h6" class="trace-section__heading">
      {{ heading }}
    </IxTypography>
    <div
      :id="contentId"
      class="trace-section__content"
      :hidden="collapsible && !expanded"
    >
      <slot></slot>
    </div>
  </div>
</template>

<style scoped>
.trace-section {
  display: flex;
  flex-direction: column;
  gap: var(--si-sys-sizing-spacing-y-40);
  min-width: 0;
  color: var(--si-sys-color-text-secondary);
}

.trace-section__heading {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--si-sys-sizing-spacing-x-20);
  color: var(--si-sys-color-text-secondary);
}

.trace-section__toggle {
  margin: 0;
  padding: 0;
  border: none;
  border-radius: var(--si-sys-sizing-border-radius-xs);
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: start;
}

.trace-section__toggle:hover {
  color: var(--si-sys-color-text-primary);
}

.trace-section__toggle:focus-visible {
  outline: var(--si-sys-sizing-focus-ring-width) solid
    var(--si-sys-color-effects-focus);
  outline-offset: var(--si-sys-sizing-focus-ring-offset);
}

.trace-section__chevron {
  flex: 0 0 auto;
  transition: transform var(--theme-default-time) ease-in-out;
}

.trace-section__chevron--expanded {
  transform: rotate(90deg);
}

.trace-section__content {
  min-width: 0;
  overflow-wrap: anywhere;
}

.trace-section__content[hidden] {
  display: none;
}
</style>
