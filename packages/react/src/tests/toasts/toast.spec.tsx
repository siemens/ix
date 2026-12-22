/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { cleanup, render, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { screen } from 'shadow-dom-testing-library';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { showToast } from '../..';
import Content from './toast';
import { iconStar } from '@siemens/ix-icons/icons';

let toastContainer: Element | null = null;

afterEach(() => {
  cleanup();
  toastContainer?.remove();
  toastContainer = null;
});

describe(`toast`, () => {
  it(`basic`, async () => {
    const { getByText } = render(<Content />);

    const button = getByText('Hallo');
    button.click();

    await customElements.whenDefined('ix-toast');
    await customElements.whenDefined('ix-toast-container');
    toastContainer = document.querySelector('ix-toast-container');

    const toast = await screen.findByText('Foobar');

    await waitFor(() => {
      expect(toast).not.toBeNull();
    });

    const icon = (await screen.findByShadowTestId(
      'toast-icon'
    )) as HTMLIxIconElement;

    expect(icon.name).toEqual(iconStar);
  });

  it(`unmounts message and action content on close`, async () => {
    const onUnmount = vi.fn();

    const Tracked = ({ name }: { name: string }) => {
      useEffect(() => () => onUnmount(name), [name]);
      return <span>{name}</span>;
    };

    const instance = await showToast({
      message: <Tracked name="message" />,
      action: <Tracked name="action" />,
    });
    toastContainer = document.querySelector('ix-toast-container');

    await screen.findByText('message');
    await screen.findByText('action');

    instance.close();

    await waitFor(() => {
      expect(onUnmount).toHaveBeenCalledWith('message');
      expect(onUnmount).toHaveBeenCalledWith('action');
    });
  });

  describe('update', () => {
    const onMount = vi.fn();
    const onUnmount = vi.fn();

    const Mounted = ({ label }: { label: string }) => {
      useEffect(() => {
        onMount(label);
        return () => onUnmount(label);
      }, []);
      return <span>{label}</span>;
    };

    afterEach(() => {
      onMount.mockReset();
      onUnmount.mockReset();
    });

    it(`re-renders a React message in place`, async () => {
      const instance = await showToast({
        message: <Mounted label="Step 1 of 2" />,
        autoClose: false,
      });
      toastContainer = document.querySelector('ix-toast-container');

      const first = await screen.findByText('Step 1 of 2');
      const messageElement = first.parentElement;

      await instance.update({
        title: 'Almost done',
        message: <Mounted label="Step 2 of 2" />,
      });

      // `update()` resolves once React has rendered the new message.
      const toastElement = document.querySelector('ix-toast')!;
      expect(toastElement.toastTitle).toBe('Almost done');
      expect(toastElement).toHaveTextContent('Step 2 of 2');
      const second = screen.getByText('Step 2 of 2');
      expect(second).toBe(first);
      expect(second.parentElement).toBe(messageElement);
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(onUnmount).not.toHaveBeenCalled();
    });

    it(`switches between string and React messages`, async () => {
      const instance = await showToast({
        title: 'Connection lost',
        message: 'Reconnecting',
        autoClose: false,
      });
      toastContainer = document.querySelector('ix-toast-container');
      const toastElement = document.querySelector('ix-toast')!;

      await screen.findByText('Reconnecting');

      await instance.update({ message: <Mounted label="Rich" /> });
      expect(toastElement).toHaveTextContent('Rich');
      expect(toastElement).not.toHaveTextContent('Reconnecting');

      await instance.update({ message: 'Plain again' });
      expect(toastElement).toHaveTextContent('Plain again');
      await waitFor(() => expect(onUnmount).toHaveBeenCalledWith('Rich'));

      const element = document.createElement('strong');
      element.textContent = 'Element message';
      await instance.update({ message: element, type: 'success' });
      expect(toastElement).toContainElement(element);
      expect(toastElement).not.toHaveTextContent('Plain again');
      expect(toastElement.type).toBe('success');
      expect(toastElement.toastTitle).toBe('Connection lost');

      await instance.update({ message: <Mounted label="Rich again" /> });
      expect(toastElement).toHaveTextContent('Rich again');

      instance.close();
      await waitFor(() => expect(onUnmount).toHaveBeenCalledWith('Rich again'));
    });

    it(`keeps line breaks of a string after a React message`, async () => {
      const instance = await showToast({
        message: <Mounted label="Rich" />,
        autoClose: false,
      });
      toastContainer = document.querySelector('ix-toast-container');
      await screen.findByText('Rich');

      await instance.update({ message: 'First line\nSecond line' });

      // Same as a string message without a React root, which core renders
      // with `<br>` between the lines.
      const lineBreak = document.querySelector('ix-toast br');
      expect(lineBreak?.previousSibling?.textContent).toBe('First line');
      expect(lineBreak?.nextSibling?.textContent).toBe('Second line');
    });

    it(`applies overlapping updates in call order`, async () => {
      const instance = await showToast({
        message: <Mounted label="Working" />,
        autoClose: false,
      });
      toastContainer = document.querySelector('ix-toast-container');
      await screen.findByText('Working');
      const toastElement = document.querySelector('ix-toast')!;

      // The first update waits for React; the second one must still win.
      const first = instance.update({
        message: <Mounted label="Almost done" />,
        type: 'warning',
      });
      const second = instance.update({ type: 'success' });
      await Promise.all([first, second]);

      expect(toastElement).toHaveTextContent('Almost done');
      expect(toastElement.type).toBe('success');
    });

    it(`doesn't block later updates while a message never commits`, async () => {
      const Suspended = () => {
        throw new Promise(() => {});
      };
      const instance = await showToast({
        message: <Mounted label="Working" />,
        autoClose: false,
      });
      toastContainer = document.querySelector('ix-toast-container');
      await screen.findByText('Working');
      const toastElement = document.querySelector('ix-toast')!;

      void instance.update({ message: <Suspended /> });
      await instance.update({ type: 'success', title: 'Done' });

      expect(toastElement.type).toBe('success');
      expect(toastElement.toastTitle).toBe('Done');
    });

    it(`resolves a pending update when the toast closes`, async () => {
      const instance = await showToast({
        message: <Mounted label="Working" />,
        autoClose: false,
      });
      toastContainer = document.querySelector('ix-toast-container');
      await screen.findByText('Working');

      const pending = instance.update({ message: <Mounted label="Late" /> });
      instance.close();

      await expect(pending).resolves.toBeUndefined();
      expect(document.querySelector('ix-toast')).toBeNull();
    });

    it(`rejects an update whose message throws and recovers on the next one`, async () => {
      // React reports the caught render error to the console.
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      const Broken = () => {
        throw new Error('Render failed');
      };

      try {
        const instance = await showToast({
          message: <Mounted label="Working" />,
          autoClose: false,
        });
        toastContainer = document.querySelector('ix-toast-container');
        await screen.findByText('Working');

        await expect(
          instance.update({ message: <Broken />, title: 'Failed' })
        ).rejects.toThrow('Render failed');
        // The settings still apply; the failed message renders nothing.
        const toastElement = document.querySelector('ix-toast')!;
        expect(toastElement.toastTitle).toBe('Failed');
        expect(screen.queryByText('Working')).toBeNull();

        await instance.update({ message: <Mounted label="Recovered" /> });
        expect(screen.getByText('Recovered')).not.toBeNull();
      } finally {
        consoleError.mockRestore();
      }
    });

    it(`ignores updates after the toast is closed`, async () => {
      const instance = await showToast({
        message: 'Closing',
        autoClose: false,
      });
      toastContainer = document.querySelector('ix-toast-container');
      await screen.findByText('Closing');

      instance.close();
      await instance.update({ message: <Mounted label="Too late" /> });

      expect(onMount).not.toHaveBeenCalled();
      expect(document.querySelector('ix-toast')).toBeNull();
    });
  });
});
