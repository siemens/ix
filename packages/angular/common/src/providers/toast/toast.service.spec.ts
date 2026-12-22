/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { TemplateRef } from '@angular/core';
import { toast } from '@siemens/ix';
import { ToastService } from './toast.service';

jest.mock('@siemens/ix', () => ({
  toast: jest.fn(),
  getToastContainer: jest.fn(),
}));

type FakeView = {
  rootNodes: { name: string }[];
  detectChanges: jest.Mock;
  destroy: jest.Mock;
};

function createTemplate(name: string) {
  const view: FakeView = {
    rootNodes: [{ name }],
    detectChanges: jest.fn(),
    destroy: jest.fn(),
  };
  const createEmbeddedView = jest.fn((_context: unknown) => view);
  const template = Object.assign(Object.create(TemplateRef.prototype), {
    createEmbeddedView,
  }) as TemplateRef<any>;

  return { template, view, createEmbeddedView };
}

function mockCoreToast() {
  let closeListener: (() => void) | undefined;
  const coreUpdate = jest.fn((_config: unknown) => Promise.resolve());
  const coreClose = jest.fn(() => closeListener?.());

  jest.mocked(toast).mockResolvedValue({
    onClose: {
      once: (listener: () => void) => {
        closeListener = listener;
      },
    },
    close: coreClose,
    update: coreUpdate,
  } as any);

  return { coreUpdate, coreClose };
}

describe('ToastService update', () => {
  let service: ToastService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ToastService();
  });

  test('swaps a template message and destroys the old view after the update', async () => {
    const { coreUpdate } = mockCoreToast();
    const first = createTemplate('first');
    const second = createTemplate('second');

    const result = await service.show({ message: first.template });

    let resolveCoreUpdate!: () => void;
    coreUpdate.mockImplementationOnce(
      () => new Promise<void>((resolve) => (resolveCoreUpdate = resolve))
    );

    const pending = result.update({
      title: 'Done',
      message: second.template,
    });

    expect(second.createEmbeddedView).toHaveBeenCalledWith({
      $implicit: { close: expect.any(Function) },
    });
    expect(second.view.detectChanges).toHaveBeenCalled();
    expect(coreUpdate).toHaveBeenCalledWith({
      title: 'Done',
      message: second.view.rootNodes[0],
    });
    // The old view stays until the new message is in place.
    expect(first.view.destroy).not.toHaveBeenCalled();

    resolveCoreUpdate();
    await pending;

    expect(first.view.destroy).toHaveBeenCalledTimes(1);
    expect(second.view.destroy).not.toHaveBeenCalled();
  });

  test('destroys the template view when the message becomes a string', async () => {
    const { coreUpdate, coreClose } = mockCoreToast();
    const first = createTemplate('first');

    const result = await service.show({ message: first.template });
    await result.update({ message: 'Plain text', type: 'success' });

    expect(coreUpdate).toHaveBeenCalledWith({
      message: 'Plain text',
      type: 'success',
    });
    expect(first.view.destroy).toHaveBeenCalledTimes(1);

    result.close();
    expect(coreClose).toHaveBeenCalled();
    expect(first.view.destroy).toHaveBeenCalledTimes(1);
  });

  test('keeps the template view when the message is not passed', async () => {
    const { coreUpdate } = mockCoreToast();
    const first = createTemplate('first');

    const result = await service.show({ message: first.template });
    await result.update({ autoClose: false });

    expect(coreUpdate).toHaveBeenCalledWith({ autoClose: false });
    expect(first.view.destroy).not.toHaveBeenCalled();
  });

  test('destroys both views when the toast closes during an update', async () => {
    const { coreUpdate } = mockCoreToast();
    const first = createTemplate('first');
    const second = createTemplate('second');

    const result = await service.show({ message: first.template });

    let resolveCoreUpdate!: () => void;
    coreUpdate.mockImplementationOnce(
      () => new Promise<void>((resolve) => (resolveCoreUpdate = resolve))
    );

    const pending = result.update({ message: second.template });
    result.close();
    resolveCoreUpdate();
    await pending;

    expect(first.view.destroy).toHaveBeenCalledTimes(1);
    expect(second.view.destroy).toHaveBeenCalledTimes(1);
  });

  test('destroys the new view when it closes the toast while rendering', async () => {
    const { coreUpdate } = mockCoreToast();
    const first = createTemplate('first');
    const second = createTemplate('second');

    const result = await service.show({ message: first.template });

    // E.g. a child component calls `close()` from ngOnInit.
    second.createEmbeddedView.mockImplementationOnce((context: any) => {
      context.$implicit.close();
      return second.view;
    });

    await result.update({ message: second.template });

    expect(coreUpdate).not.toHaveBeenCalled();
    expect(first.view.destroy).toHaveBeenCalledTimes(1);
    expect(second.view.destroy).toHaveBeenCalledTimes(1);
  });

  test('ignores updates after the toast is closed', async () => {
    const { coreUpdate } = mockCoreToast();
    const first = createTemplate('first');
    const second = createTemplate('second');

    const result = await service.show({ message: first.template });
    result.close();
    await result.update({ message: second.template });

    expect(coreUpdate).not.toHaveBeenCalled();
    expect(second.createEmbeddedView).not.toHaveBeenCalled();
    expect(first.view.destroy).toHaveBeenCalledTimes(1);
  });
});
