/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { VNode } from '@stencil/core';
import { render, h } from '@stencil/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';

globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const flushTimeout = (ms = 0) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function mountTooltip() {
  const { root, waitForChanges } = await render(
    <ix-tooltip show-delay={0}></ix-tooltip>
  );
  const tooltip = root as HTMLIxTooltipElement;
  const dialog = tooltip.shadowRoot!.querySelector('dialog')!;
  return { tooltip, dialog, waitForChanges };
}

function createAnchor() {
  const anchor = document.createElement('div');
  document.body.append(anchor);
  return anchor;
}

describe('ix-tooltip delays', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  async function renderWithFakeTimers(tooltipElement: VNode) {
    const { root } = await render(tooltipElement);
    const tooltip = root as HTMLIxTooltipElement;
    const dialog = tooltip.shadowRoot!.querySelector('dialog')!;
    const showPopover = vi.fn();
    const hidePopover = vi.fn();
    dialog.showPopover = showPopover;
    dialog.hidePopover = hidePopover;

    vi.useFakeTimers();
    return { tooltip, showPopover, hidePopover };
  }

  async function expectHideDelay(tooltipElement: VNode, expectedDelay: number) {
    const { tooltip, hidePopover } = await renderWithFakeTimers(tooltipElement);

    await tooltip.showTooltip(createAnchor());
    vi.advanceTimersByTime(0);

    await tooltip.hideTooltip();
    vi.advanceTimersByTime(expectedDelay - 1);
    expect(hidePopover).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(hidePopover).toHaveBeenCalledTimes(1);
  }

  it('shows the tooltip without delay by default', async () => {
    const { tooltip, showPopover } = await renderWithFakeTimers(
      <ix-tooltip></ix-tooltip>
    );

    await tooltip.showTooltip(createAnchor());
    expect(showPopover).not.toHaveBeenCalled();

    vi.advanceTimersByTime(0);
    expect(showPopover).toHaveBeenCalledTimes(1);
  });

  it('hides a regular tooltip after 50 ms by default', async () => {
    await expectHideDelay(<ix-tooltip></ix-tooltip>, 50);
  });

  it('hides an interactive tooltip after 150 ms by default', async () => {
    await expectHideDelay(<ix-tooltip interactive></ix-tooltip>, 150);
  });

  it('respects an explicit hideDelay of 50 ms on an interactive tooltip', async () => {
    await expectHideDelay(
      <ix-tooltip interactive hide-delay={50}></ix-tooltip>,
      50
    );
  });

  it('respects an explicit hideDelay of 0 ms on an interactive tooltip', async () => {
    const { tooltip, hidePopover } = await renderWithFakeTimers(
      <ix-tooltip interactive hide-delay={0}></ix-tooltip>
    );

    await tooltip.showTooltip(createAnchor());
    vi.advanceTimersByTime(0);

    await tooltip.hideTooltip();
    expect(hidePopover).not.toHaveBeenCalled();

    vi.advanceTimersByTime(0);
    expect(hidePopover).toHaveBeenCalledTimes(1);
  });

  it('hides on the previous anchor while the show delay for the next anchor runs', async () => {
    const { tooltip, showPopover, hidePopover } = await renderWithFakeTimers(
      <ix-tooltip show-delay={1000}></ix-tooltip>
    );

    await tooltip.showTooltip(createAnchor());
    vi.advanceTimersByTime(1000);
    expect(showPopover).toHaveBeenCalledTimes(1);

    await tooltip.hideTooltip();
    await tooltip.showTooltip(createAnchor());

    vi.advanceTimersByTime(50);
    expect(hidePopover).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(949);
    expect(showPopover).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    expect(showPopover).toHaveBeenCalledTimes(2);
  });

  it('stays visible when moving to the next anchor before the hide delay', async () => {
    const { tooltip, hidePopover } = await renderWithFakeTimers(
      <ix-tooltip></ix-tooltip>
    );

    await tooltip.showTooltip(createAnchor());
    vi.advanceTimersByTime(0);

    await tooltip.hideTooltip();
    await tooltip.showTooltip(createAnchor());

    vi.advanceTimersByTime(50);
    expect(hidePopover).not.toHaveBeenCalled();

    await tooltip.hideTooltip();
    vi.advanceTimersByTime(50);
    expect(hidePopover).toHaveBeenCalledTimes(1);
  });
});

describe('ix-tooltip accessibility semantics', () => {
  // render() resets the document body, so anchors created earlier are attached again
  function reattach(anchor: Element) {
    let node: Node = anchor;
    for (;;) {
      const root = node.getRootNode();
      if (!(root instanceof ShadowRoot)) {
        node = root;
        break;
      }
      node = root.host;
    }
    if (!node.isConnected) {
      document.body.append(node);
    }
  }

  let flushChanges: () => Promise<void> = async () => {};

  async function mountClosed(anchor: HTMLElement, id?: string) {
    const { root, waitForChanges } = await render(
      <ix-tooltip show-delay={0} id={id}></ix-tooltip>
    );
    flushChanges = waitForChanges;
    reattach(anchor);
    await waitForChanges();
    return { tooltip: root as HTMLIxTooltipElement, waitForChanges };
  }

  async function runTimers(action: () => Promise<void>) {
    vi.useFakeTimers();
    try {
      const pending = action();
      await vi.advanceTimersByTimeAsync(0);
      await pending;
      await vi.advanceTimersByTimeAsync(0);
    } finally {
      vi.useRealTimers();
    }
    await flushChanges();
  }

  const open = (tooltip: HTMLIxTooltipElement, anchor: Element) =>
    runTimers(() => tooltip.showTooltip(anchor));

  const close = (tooltip: HTMLIxTooltipElement) =>
    runTimers(() => tooltip.hideTooltip(0));

  async function mountWithElementReference(anchor: HTMLElement, id?: string) {
    const { tooltip } = await mountClosed(anchor, id);
    await open(tooltip, anchor);
    return { tooltip };
  }

  function createCrossTreeAnchor() {
    const host = document.createElement('div');
    document.body.append(host);
    const anchor = document.createElement('button');
    host.attachShadow({ mode: 'open' }).append(anchor);
    return anchor;
  }

  it('has no role while closed', async () => {
    const { tooltip } = await mountClosed(createAnchor());

    expect(tooltip).not.toHaveAttribute('role');
  });

  it('does not treat an empty aria-label as a name', async () => {
    const { root, waitForChanges } = await render(
      <ix-tooltip aria-label=" "></ix-tooltip>
    );
    await waitForChanges();

    expect(root).not.toHaveAttribute('role');
  });

  it('keeps application element references on a same-tree anchor', async () => {
    const anchor = createAnchor();
    const help = document.createElement('span');
    const state = { elements: [help] as Element[] | null };
    Object.defineProperty(anchor, 'ariaDescribedByElements', {
      get: () => state.elements,
      set: (value) => (state.elements = value),
    });
    const { tooltip } = await mountClosed(anchor);

    await open(tooltip, anchor);
    expect(state.elements).toEqual([help, tooltip]);
    expect(anchor).not.toHaveAttribute('aria-describedby');

    await close(tooltip);
    expect(state.elements).toEqual([help]);
  });

  it('describes the anchor again when an open tooltip is reconnected', async () => {
    const anchor = createAnchor();
    const { tooltip } = await mountWithElementReference(anchor);
    const parent = tooltip.parentElement as HTMLElement;

    tooltip.remove();
    expect(anchor).not.toHaveAttribute('aria-describedby');

    parent.append(tooltip);
    await open(tooltip, anchor);
    expect(anchor.getAttribute('aria-describedby')).toBe(tooltip.id);
  });

  it('keeps the tooltip role when the host has an aria-label', async () => {
    const { root, waitForChanges } = await render(
      <ix-tooltip aria-label="Label"></ix-tooltip>
    );
    await waitForChanges();

    expect(root.getAttribute('role')).toBe('tooltip');
  });

  it('removes a generated host id when closed', async () => {
    const anchor = createAnchor();
    const { tooltip } = await mountWithElementReference(anchor);
    expect(tooltip.id).not.toBe('');

    await close(tooltip);
    expect(tooltip).not.toHaveAttribute('id');
  });

  it('describes the anchor only while the tooltip is open', async () => {
    const anchor = createAnchor();
    const { tooltip, waitForChanges } = await mountClosed(anchor);
    expect(anchor).not.toHaveAttribute('aria-describedby');

    await open(tooltip, anchor);
    expect(tooltip.id).not.toBe('');
    expect(anchor.getAttribute('aria-describedby')).toBe(tooltip.id);

    await close(tooltip);
    await waitForChanges();
    expect(anchor).not.toHaveAttribute('aria-describedby');
    expect(tooltip).not.toHaveAttribute('role');
  });

  it('moves the description when switching anchors', async () => {
    const first = createAnchor();
    const second = createAnchor();
    const { tooltip } = await mountWithElementReference(first);
    reattach(second);

    await open(tooltip, second);

    expect(first).not.toHaveAttribute('aria-describedby');
    expect(second.getAttribute('aria-describedby')).toBe(tooltip.id);
  });

  it('keeps an existing host id', async () => {
    const anchor = createAnchor();
    const { tooltip } = await mountWithElementReference(anchor, 'my-tooltip');

    expect(tooltip.id).toBe('my-tooltip');
    expect(anchor.getAttribute('aria-describedby')).toBe('my-tooltip');
  });

  it('preserves existing aria-describedby tokens', async () => {
    const anchor = createAnchor();
    anchor.setAttribute('aria-describedby', 'other');
    const { tooltip } = await mountWithElementReference(anchor);

    expect(anchor.getAttribute('aria-describedby')).toBe(`other ${tooltip.id}`);

    tooltip.remove();
    expect(anchor.getAttribute('aria-describedby')).toBe('other');
  });

  it('does not remove a reference set by the application', async () => {
    const anchor = createAnchor();
    anchor.setAttribute('aria-describedby', 'my-tooltip');
    const { tooltip } = await mountWithElementReference(anchor, 'my-tooltip');

    expect(anchor.getAttribute('aria-describedby')).toBe('my-tooltip');

    tooltip.remove();
    expect(anchor.getAttribute('aria-describedby')).toBe('my-tooltip');
  });

  it('does not duplicate the id when the anchor is shown again', async () => {
    const anchor = createAnchor();
    const { tooltip } = await mountWithElementReference(anchor);

    await close(tooltip);
    await open(tooltip, anchor);

    expect(anchor.getAttribute('aria-describedby')).toBe(tooltip.id);
  });

  it('removes the description on disconnect', async () => {
    const anchor = createAnchor();
    const { tooltip } = await mountWithElementReference(anchor);

    tooltip.remove();

    expect(anchor).not.toHaveAttribute('aria-describedby');
  });

  it('uses ariaDescribedByElements for anchors in a nested shadow tree', async () => {
    const anchor = createCrossTreeAnchor();
    const unrelated = document.createElement('span');
    const state = { elements: [unrelated] as Element[] | null };
    Object.defineProperty(anchor, 'ariaDescribedByElements', {
      get: () => state.elements,
      set: (value) => (state.elements = value),
    });
    const { tooltip } = await mountWithElementReference(anchor);

    expect(anchor).not.toHaveAttribute('aria-describedby');
    expect(state.elements).toEqual([unrelated, tooltip]);

    tooltip.remove();
    expect(state.elements).toEqual([unrelated]);
  });

  it('does not throw for cross-tree anchors without ariaDescribedByElements', async () => {
    const anchor = createCrossTreeAnchor();
    const { tooltip } = await mountWithElementReference(anchor);

    expect(anchor).not.toHaveAttribute('aria-describedby');
    expect(() => tooltip.remove()).not.toThrow();
  });

  it('does not link a light DOM anchor from a tooltip inside a shadow tree', async () => {
    const anchor = createAnchor();
    const state = { elements: null as Element[] | null };
    Object.defineProperty(anchor, 'ariaDescribedByElements', {
      get: () => state.elements,
      set: (value) => (state.elements = value),
    });
    const { tooltip } = await mountClosed(anchor);

    const host = document.createElement('div');
    document.body.append(host);
    host.attachShadow({ mode: 'open' }).append(tooltip);
    await open(tooltip, anchor);

    expect(anchor).not.toHaveAttribute('aria-describedby');
    expect(state.elements).toBeNull();
  });
});

describe('ix-tooltip popover guards', () => {
  it('does not call showPopover on a dialog removed before the delay', async () => {
    const { tooltip, dialog, waitForChanges } = await mountTooltip();
    const showPopover = vi.fn();
    dialog.showPopover = showPopover;

    await tooltip.showTooltip(createAnchor());
    dialog.remove();
    await flushTimeout(20);
    await waitForChanges();

    expect(showPopover).not.toHaveBeenCalled();
  });

  it('does not throw when showPopover is not a function', async () => {
    const { tooltip, dialog, waitForChanges } = await mountTooltip();
    dialog.showPopover = undefined as unknown as typeof dialog.showPopover;

    await tooltip.showTooltip(createAnchor());
    await flushTimeout(20);
    await waitForChanges();
  });

  it('does not throw when hidePopover is not a function', async () => {
    const { tooltip, dialog, waitForChanges } = await mountTooltip();
    dialog.showPopover = vi.fn();

    await tooltip.showTooltip(createAnchor());
    await flushTimeout(20);
    await waitForChanges();

    dialog.hidePopover = undefined as unknown as typeof dialog.hidePopover;

    await tooltip.hideTooltip(0);
    await flushTimeout(20);
    await waitForChanges();
  });
});
