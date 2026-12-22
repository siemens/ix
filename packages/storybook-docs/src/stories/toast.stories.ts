/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { ToastConfig } from '@siemens/ix';
import { toast } from '@siemens/ix';

type Element = ToastConfig;

const toastTypes: NonNullable<ToastConfig['type']>[] = [
  'base',
  'danger',
  'warning',
  'caution',
  'information',
  'critical',
  'success',
  'error',
];

const meta = {
  title: 'Example/Toast',
  tags: [],
  render: (args) => {
    function showToast() {
      toast(args);
    }

    const triggerToast = document.createElement('ix-button');
    triggerToast.innerText = 'Show Toast';
    triggerToast.addEventListener('click', showToast);

    setTimeout(showToast, 500);
    return triggerToast;
  },
  argTypes: {
    type: {
      control: { type: 'select' },
      options: toastTypes,
    },
  },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/r2nqdNNXXZtPmWuVjIlM1Q/iX-Components---Brand-Dark?node-id=6396-139860&m=dev',
    },
  },
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {
  args: {
    title: 'Default Toast',
    message: 'This is a default toast message.',
    type: 'information',
    autoClose: true,
    autoCloseDelay: 5000,
  },
};

export const Danger: Story = {
  args: {
    ...Default.args,
    title: 'Danger Toast',
    message: 'This is a danger toast message.',
    type: 'danger',
  },
};

export const Base: Story = {
  args: {
    ...Default.args,
    title: 'Base Toast',
    message: 'This toast has a neutral information icon and no status strip.',
    type: 'base',
  },
};

export const Warning: Story = {
  args: {
    ...Default.args,
    title: 'Warning Toast',
    message: 'This is a warning toast message.',
    type: 'warning',
  },
};

export const Caution: Story = {
  args: {
    ...Default.args,
    title: 'Caution Toast',
    message: 'This is a caution toast message.',
    type: 'caution',
  },
};

export const Critical: Story = {
  args: {
    ...Default.args,
    title: 'Critical Toast',
    message: 'This is a critical toast message.',
    type: 'critical',
  },
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Shows the progress of a task in one toast, then replaces it with the final
 * state. The controls set the final state.
 */
export const Update: Story = {
  args: {
    title: 'Package installed',
    message: 'The package is ready to use.',
    type: 'success',
    autoClose: true,
    autoCloseDelay: 3000,
  },
  render: (args) => {
    async function showProgressToast() {
      const steps = 3;
      const installToast = await toast({
        title: 'Installing package',
        message: `Step 1 of ${steps}`,
        autoClose: false,
      });

      for (let step = 2; step <= steps; step++) {
        await wait(1000);
        await installToast.update({ message: `Step ${step} of ${steps}` });
      }

      await wait(1000);
      await installToast.update(args);
    }

    const triggerToast = document.createElement('ix-button');
    triggerToast.innerText = 'Install package';
    triggerToast.addEventListener('click', showProgressToast);

    setTimeout(showProgressToast, 500);
    return triggerToast;
  },
};
