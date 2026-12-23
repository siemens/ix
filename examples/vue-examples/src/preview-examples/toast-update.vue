<!--
SPDX-FileCopyrightText: 2026 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { IxButton, showToast } from '@siemens/ix-vue';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function installPackage() {
  const steps = 3;
  const installToast = await showToast({
    title: 'Installing package',
    message: `Step 1 of ${steps}`,
    autoClose: false,
  });

  for (let step = 2; step <= steps; step++) {
    await wait(1000);
    await installToast.update({ message: `Step ${step} of ${steps}` });
  }

  await wait(1000);
  await installToast.update({
    title: 'Package installed',
    message: 'The package is ready to use.',
    type: 'success',
    autoClose: true,
    autoCloseDelay: 3000,
  });
}

async function simulateConnectionLoss() {
  const connectionToast = await showToast({
    title: 'Connection lost',
    message: 'Trying to reconnect...',
    type: 'warning',
    autoClose: false,
  });

  await wait(3000);
  await connectionToast.update({
    title: 'Connection restored',
    message: 'You are back online.',
    type: 'success',
    autoClose: true,
  });
}
</script>

<template>
  <IxButton @click="installPackage">Install package</IxButton>
  <IxButton variant="secondary" @click="simulateConnectionLoss">
    Simulate connection loss
  </IxButton>
</template>
