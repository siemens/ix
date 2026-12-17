/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { Components } from '@siemens/ix/components';
import { createHighlightJs } from '@siemens/ix/code-highlight';
import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { stencil } from '@utils/stencil-render';

type Element = Components.IxCodeBlock;

const sampleCode = `import { Component, h } from '@stencil/core';

@Component({ tag: 'my-greeting', shadow: true })
export class Greeting {
  // Renders a static greeting
  render() {
    const count = 3;
    return <p>Hello iX, {count} times!</p>;
  }
}`;

const longLineCode = `const columns = ['timestamp', 'deviceId', 'temperature', 'pressure', 'vibration', 'status', 'operator', 'location', 'firmwareVersion'];
const rows = await fetch('https://example.com/api/v1/plants/plant-42/lines/line-7/machines/machine-13/telemetry?from=2026-01-01&to=2026-01-31');`;

const highlight = createHighlightJs();

const meta = {
  title: 'Example/Code Block',
  tags: [],
  render: stencil((args) => (
    <ix-code-block highlight={highlight} {...args}></ix-code-block>
  )),
  argTypes: {
    code: { control: 'text' },
    language: { control: 'text' },
    filename: { control: 'text' },
    hideLineNumbers: { control: 'boolean' },
    disableCopy: { control: 'boolean' },
    i18nCopy: { control: 'text' },
    i18nCopied: { control: 'text' },
    i18nPlainText: { control: 'text' },
  },
  args: {
    code: sampleCode,
    language: 'tsx',
    hideLineNumbers: false,
    disableCopy: false,
  },
} satisfies Meta<Element>;

export default meta;
type Story = StoryObj<Element>;

export const Default: Story = {};

export const WithFilename: Story = {
  args: {
    filename: 'greeting.tsx',
  },
};

export const LanguageFromFilename: Story = {
  args: {
    language: undefined,
    filename: 'greeting.tsx',
  },
};

export const PlainText: Story = {
  args: {
    language: undefined,
  },
};

export const WithoutLineNumbers: Story = {
  args: {
    hideLineNumbers: true,
  },
};

export const CopyDisabled: Story = {
  args: {
    disableCopy: true,
  },
};

export const LongLines: Story = {
  args: {
    code: longLineCode,
    language: 'typescript',
    filename: 'telemetry.ts',
  },
};

export const Localized: Story = {
  args: {
    i18nCopy: 'Code kopieren',
    i18nCopied: 'Kopiert',
  },
};

/**
 * Without a `highlight` function the code is shown without syntax highlighting,
 * even when `language` is set. The language is only used for the label.
 */
export const WithoutHighlight: Story = {
  render: stencil((args) => <ix-code-block {...args}></ix-code-block>),
  args: {
    filename: 'greeting.tsx',
  },
};
