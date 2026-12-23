/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { a11yAttributes } from '../../../../a11y';
import { AriaController, type AriaPolicy } from '../aria-controller';
import { observeAriaAttributes } from '../aria-attribute-observer';

describe('AriaController', () => {
  const active = new Set<AriaController>();
  const observe = vi.fn();
  const disconnect = vi.fn();
  let dispatch: (records: MutationRecord[]) => void;
  const policy: AriaPolicy = {
    target: 'control',
    forward: ['aria-hidden'],
    relocate: ['aria-label', 'aria-expanded'],
  };

  function create(route = policy) {
    const host = document.createElement('div');
    const update = vi.fn();
    const controller = new AriaController(host, route, update);
    active.add(controller);
    return { host, update, controller };
  }

  beforeEach(() => {
    vi.stubGlobal(
      'MutationObserver',
      class {
        constructor(callback: MutationCallback) {
          dispatch = (records) => callback(records, this);
        }
        observe = observe;
        disconnect = disconnect;
        takeRecords() {
          return [];
        }
      }
    );
  });

  function notify(...entries: [HTMLElement, string][]) {
    const records = entries.map(
      ([target, attributeName]): MutationRecord => ({
        type: 'attributes',
        target,
        attributeName,
        attributeNamespace: null,
        addedNodes: target.childNodes,
        removedNodes: target.childNodes,
        nextSibling: null,
        previousSibling: null,
        oldValue: null,
      })
    );
    dispatch(records);
  }

  afterEach(() => {
    active.forEach((controller) => controller.disconnect());
    active.clear();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('shares one observer, batches updates and preserves host-owned attributes', () => {
    const first = create();
    const second = create();
    first.host.setAttribute('aria-live', 'polite');
    first.host.setAttribute('aria-hidden', 'true');
    first.controller.connect();
    second.controller.connect();
    expect(observe.mock.contexts[0]).toBe(observe.mock.contexts[1]);
    expect(first.host.getAttribute('aria-hidden')).toBe('true');
    expect(first.host.getAttribute('aria-live')).toBe('polite');
    first.update.mockClear();
    first.host.setAttribute('aria-label', 'Menu');
    first.host.setAttribute('aria-expanded', 'false');
    notify(
      [first.host, 'aria-label'],
      [first.host, 'aria-expanded'],
      [first.host, 'aria-label']
    );
    expect(first.update).toHaveBeenCalledExactlyOnceWith({
      'aria-hidden': 'true',
      'aria-label': 'Menu',
      'aria-expanded': 'false',
    });
    expect(second.update).not.toHaveBeenCalled();
    first.controller.disconnect();
    expect(disconnect).not.toHaveBeenCalled();
    second.controller.disconnect();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('rejects a second writer without replacing the original observer', () => {
    const { host, controller } = create();
    controller.connect();
    expect(() => observeAriaAttributes(host, vi.fn())).toThrow(
      'already registered'
    );
    host.setAttribute('aria-label', 'Original');
    notify([host, 'aria-label']);
    expect(controller.attributes['aria-label']).toBe('Original');
  });

  it('reserves component-owned attributes independently of relocation', () => {
    const { host, controller } = create({
      ...policy,
      reserved: ['aria-controls'],
    });
    host.setAttribute('aria-controls', 'other');
    controller.connect();
    expect(host.hasAttribute('aria-controls')).toBe(false);
    expect(controller.attributes).not.toHaveProperty('aria-controls');
  });

  it.each(a11yAttributes)('relocates and clears opted-in %s', (name) => {
    const { host, controller } = create({
      target: 'control',
      forward: [],
      relocate: [name],
    });
    host.setAttribute(name, 'initial');
    controller.connect();
    expect(controller.attributes[name]).toBe('initial');
    for (const value of ['updated', 'updated', '']) {
      host.setAttribute(name, value);
      notify([host, name]);
      expect(host.hasAttribute(name)).toBe(false);
      expect(controller.attributes[name]).toBe(value);
    }
    host.removeAttribute(name);
    expect(controller.attributes).not.toHaveProperty(name);
  });

  it('reconciles detached removals and queued replacements on reconnect', () => {
    const { host, controller } = create();
    host.setAttribute('aria-label', 'before');
    host.setAttribute('aria-expanded', 'false');
    controller.connect();
    host.setAttribute('aria-label', 'queued');
    controller.disconnect();
    host.removeAttribute('aria-expanded');
    controller.connect();
    notify([host, 'aria-label']);
    expect(controller.attributes).toEqual({ 'aria-label': 'queued' });
  });

  it('reports a handler failure without dropping the next host update', () => {
    const first = create();
    const second = create();
    const report = vi.fn();
    vi.stubGlobal('reportError', report);
    first.controller.connect();
    second.controller.connect();
    const error = new Error('update failed');
    first.update.mockImplementation(() => {
      throw error;
    });
    first.host.setAttribute('aria-label', 'First');
    second.host.setAttribute('aria-label', 'Second');
    notify([first.host, 'aria-label'], [second.host, 'aria-label']);
    expect(report).toHaveBeenCalledWith(error);
    expect(second.controller.attributes['aria-label']).toBe('Second');
  });
});
