/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { fireEvent } from '@testing-library/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CoordinatedOverlay,
  OverlayCoordinator,
  OverlayKind,
} from '../overlay-coordinator';

type OverlayOptions = {
  kind?: OverlayKind;
  hostElement?: HTMLElement;
  triggerElement?: HTMLElement;
  isPresent?: boolean;
  dismissOnOutside?: boolean;
  adjacentFocusElement?: HTMLElement;
};

function createOverlay(key: string, options: OverlayOptions = {}) {
  let present = options.isPresent ?? true;
  const dismiss = vi.fn(() => {
    present = false;
  });
  const getAdjacentFocusElement = options.adjacentFocusElement
    ? vi.fn(() => options.adjacentFocusElement)
    : undefined;
  const entry: CoordinatedOverlay = {
    key,
    kind: options.kind ?? 'popover',
    hostElement: options.hostElement ?? document.createElement('div'),
    getTriggerElement: () => options.triggerElement,
    isPresent: () => present,
    dismissOnOutside: () => options.dismissOnOutside ?? true,
    dismiss,
    getAdjacentFocusElement,
  };

  return { dismiss, entry, getAdjacentFocusElement };
}

describe('OverlayCoordinator', () => {
  const coordinators: OverlayCoordinator[] = [];

  function createCoordinator() {
    const coordinator = new OverlayCoordinator();
    coordinators.push(coordinator);
    return coordinator;
  }

  afterEach(() => {
    coordinators.forEach((coordinator) => coordinator.dispose());
    coordinators.length = 0;
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it('removes global listeners after the last overlay disconnects', () => {
    const addListener = vi.spyOn(window, 'addEventListener');
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const coordinator = createCoordinator();
    const { entry } = createOverlay('popover:one');

    coordinator.connect(entry);
    coordinator.disconnect(entry.key);

    expect(addListener).toHaveBeenCalledWith('click', expect.any(Function));
    expect(addListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(removeListener).toHaveBeenCalledWith('click', expect.any(Function));
    expect(removeListener).toHaveBeenCalledWith(
      'keydown',
      expect.any(Function)
    );
  });

  it('dismisses the most recently presented overlay on Escape', () => {
    const coordinator = createCoordinator();
    const first = createOverlay('popover:first');
    const second = createOverlay('popover:second');
    coordinator.connect(first.entry);
    coordinator.connect(second.entry);
    coordinator.presented(first.entry.key);
    coordinator.presented(second.entry.key);

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(first.dismiss).not.toHaveBeenCalled();
    expect(second.dismiss).toHaveBeenCalledWith('escape');
  });

  it('does not cancel Escape originating outside of open overlays', () => {
    const coordinator = createCoordinator();
    const overlay = createOverlay('popover:one');
    const outside = document.createElement('button');
    document.body.append(overlay.entry.hostElement, outside);
    coordinator.connect(overlay.entry);
    coordinator.presented(overlay.entry.key);

    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    outside.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(overlay.dismiss).toHaveBeenCalledWith('escape');
  });

  it('handles Escape at the overlay host before it reaches ancestors', () => {
    const coordinator = createCoordinator();
    const container = document.createElement('div');
    const overlay = createOverlay('popover:one');
    const item = document.createElement('button');
    overlay.entry.hostElement.append(item);
    container.append(overlay.entry.hostElement);
    document.body.append(container);
    coordinator.connect(overlay.entry);
    coordinator.presented(overlay.entry.key);

    const containerListener = vi.fn((event: Event) => event.defaultPrevented);
    container.addEventListener('keydown', containerListener);

    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    item.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(containerListener).toHaveReturnedWith(true);
    expect(overlay.dismiss).toHaveBeenCalledTimes(1);
    expect(overlay.dismiss).toHaveBeenCalledWith('escape');
  });

  it('defers a parent focus trap only when the topmost overlay owns focus', () => {
    const coordinator = createCoordinator();
    const parentHost = document.createElement('div');
    const childTrigger = document.createElement('button');
    const childHost = document.createElement('div');
    const childItem = document.createElement('button');
    parentHost.append(childTrigger);
    childHost.append(childItem);
    document.body.append(parentHost, childHost);

    const parent = createOverlay('popover:parent', {
      hostElement: parentHost,
    });
    const child = createOverlay('dropdown:child', {
      kind: 'dropdown',
      hostElement: childHost,
      triggerElement: childTrigger,
    });
    coordinator.connect(parent.entry);
    coordinator.connect(child.entry);
    coordinator.presented(parent.entry.key);
    coordinator.presented(child.entry.key);

    expect(coordinator.shouldDeferFocusTrap(parentHost, childTrigger)).toBe(
      false
    );
    expect(
      coordinator.getFocusTrapExcludedHosts(parentHost, childTrigger)
    ).toEqual([childHost]);
    expect(coordinator.shouldDeferFocusTrap(parentHost, childItem)).toBe(true);
    expect(
      coordinator.getFocusTrapExcludedHosts(parentHost, childItem)
    ).toEqual([]);
  });

  it('excludes the complete child overlay hierarchy from a parent focus trap', () => {
    const coordinator = createCoordinator();
    const popoverHost = document.createElement('div');
    const dropdownTrigger = document.createElement('button');
    const dropdownHost = document.createElement('div');
    const submenuTrigger = document.createElement('button');
    const submenuHost = document.createElement('div');
    popoverHost.append(dropdownTrigger);
    dropdownHost.append(submenuTrigger);
    document.body.append(popoverHost, dropdownHost, submenuHost);

    const popover = createOverlay('popover:parent', {
      hostElement: popoverHost,
    });
    const dropdown = createOverlay('dropdown:child', {
      kind: 'dropdown',
      hostElement: dropdownHost,
      triggerElement: dropdownTrigger,
    });
    const submenu = createOverlay('dropdown:submenu', {
      kind: 'dropdown',
      hostElement: submenuHost,
      triggerElement: submenuTrigger,
    });
    coordinator.connect(popover.entry);
    coordinator.connect(dropdown.entry);
    coordinator.connect(submenu.entry);
    coordinator.presented(popover.entry.key);
    coordinator.presented(dropdown.entry.key);
    coordinator.presented(submenu.entry.key);

    expect(
      coordinator.getFocusTrapExcludedHosts(popoverHost, dropdownTrigger)
    ).toEqual([submenuHost, dropdownHost]);
  });

  it.each([2, 3])(
    'terminates traversals for trigger containment cycles of %i overlays',
    (overlayCount) => {
      const coordinator = createCoordinator();
      const unrelatedHost = document.createElement('div');
      const unrelated = createOverlay('dropdown:unrelated', {
        kind: 'dropdown',
        hostElement: unrelatedHost,
      });
      document.body.append(unrelatedHost);
      coordinator.connect(unrelated.entry);
      coordinator.presented(unrelated.entry.key);

      const hosts = Array.from({ length: overlayCount }, () =>
        document.createElement('div')
      );
      const triggers = hosts.map((host) => {
        const trigger = document.createElement('button');
        host.append(trigger);
        return trigger;
      });
      document.body.append(...hosts);

      const overlays = hosts.map((host, index) => {
        const overlay = createOverlay(`dropdown:cycle-${index}`, {
          kind: 'dropdown',
          hostElement: host,
          triggerElement: triggers[(index + 1) % overlayCount],
        });
        coordinator.connect(overlay.entry);
        coordinator.presented(overlay.entry.key);
        return overlay;
      });

      expect(
        coordinator.getFocusTrapExcludedHosts(unrelatedHost, unrelatedHost)
      ).toEqual([]);
      expect(
        coordinator.isTopmostInHierarchy(unrelated.entry.key, 'dropdown')
      ).toBe(false);
      expect(
        coordinator.pathIncludesDescendant(unrelated.entry.key, [hosts[0]])
      ).toBe(false);

      expect(
        coordinator.getFocusTrapExcludedHosts(hosts[0], unrelatedHost)
      ).toEqual([hosts[overlayCount - 1]]);
      expect(
        coordinator.isTopmostInHierarchy(overlays[0].entry.key, 'dropdown')
      ).toBe(true);
    }
  );

  it('uses the nearest composed ancestor as the parent focus scope', () => {
    const coordinator = createCoordinator();
    const grandparentHost = document.createElement('div');
    const parentHost = document.createElement('div');
    const parentShadow = parentHost.attachShadow({ mode: 'open' });
    const trigger = document.createElement('button');
    const childHost = document.createElement('div');
    const current = document.createElement('button');
    const grandparentTarget = document.createElement('button');
    const parentTarget = document.createElement('button');
    grandparentHost.append(parentHost);
    parentShadow.append(trigger);
    document.body.append(grandparentHost, childHost);

    const parent = createOverlay('popover:parent', {
      hostElement: parentHost,
      adjacentFocusElement: parentTarget,
    });
    const grandparent = createOverlay('popover:grandparent', {
      hostElement: grandparentHost,
      adjacentFocusElement: grandparentTarget,
    });
    const child = createOverlay('dropdown:child', {
      kind: 'dropdown',
      hostElement: childHost,
      triggerElement: trigger,
    });
    coordinator.connect(parent.entry);
    coordinator.connect(grandparent.entry);
    coordinator.connect(child.entry);
    coordinator.presented(parent.entry.key);
    coordinator.presented(grandparent.entry.key);
    coordinator.presented(child.entry.key);

    expect(
      coordinator.getParentFocusExitTarget(child.entry.key, current, false)
    ).toBe(parentTarget);
    expect(parent.getAdjacentFocusElement).toHaveBeenCalledWith(
      current,
      false,
      [childHost]
    );
    expect(grandparent.getAdjacentFocusElement).not.toHaveBeenCalled();
  });

  it('collects ancestors across mixed overlay types', () => {
    const coordinator = createCoordinator();
    const dropdownHost = document.createElement('div');
    const popoverTrigger = document.createElement('button');
    const popoverHost = document.createElement('div');
    const nestedDropdownTrigger = document.createElement('button');
    const nestedDropdownHost = document.createElement('div');
    dropdownHost.append(popoverTrigger);
    popoverHost.append(nestedDropdownTrigger);
    document.body.append(dropdownHost, popoverHost, nestedDropdownHost);

    const dropdown = createOverlay('dropdown:parent', {
      kind: 'dropdown',
      hostElement: dropdownHost,
    });
    const popover = createOverlay('popover:child', {
      hostElement: popoverHost,
      triggerElement: popoverTrigger,
    });
    const nestedDropdown = createOverlay('dropdown:nested', {
      kind: 'dropdown',
      hostElement: nestedDropdownHost,
      triggerElement: nestedDropdownTrigger,
    });
    coordinator.connect(dropdown.entry);
    coordinator.connect(popover.entry);
    coordinator.connect(nestedDropdown.entry);
    coordinator.presented(dropdown.entry.key);
    coordinator.presented(popover.entry.key);

    expect([...coordinator.getAncestorKeys(nestedDropdown.entry.key)]).toEqual([
      popover.entry.key,
      dropdown.entry.key,
    ]);
    expect(
      coordinator.hasAncestorOfKind(nestedDropdown.entry.key, 'popover')
    ).toBe(true);
    expect(
      coordinator.hasAncestorOfKind(nestedDropdown.entry.key, 'dropdown')
    ).toBe(true);
    coordinator.presented(nestedDropdown.entry.key);
    expect(
      coordinator.isTopmostInHierarchy(dropdown.entry.key, 'dropdown')
    ).toBe(true);
    expect(coordinator.isTopmostInHierarchy(popover.entry.key, 'popover')).toBe(
      false
    );
  });

  it('recognizes a child trigger assigned to a slot inside its parent', () => {
    const coordinator = createCoordinator();
    const wrapper = document.createElement('div');
    const wrapperShadow = wrapper.attachShadow({ mode: 'open' });
    const parentHost = document.createElement('div');
    const slot = document.createElement('slot');
    const childTrigger = document.createElement('button');
    const childHost = document.createElement('div');
    parentHost.append(slot);
    wrapperShadow.append(parentHost);
    wrapper.append(childTrigger);
    document.body.append(wrapper, childHost);

    const parent = createOverlay('dropdown:parent', {
      kind: 'dropdown',
      hostElement: parentHost,
    });
    const child = createOverlay('dropdown:child', {
      kind: 'dropdown',
      hostElement: childHost,
      triggerElement: childTrigger,
    });
    coordinator.connect(parent.entry);
    coordinator.connect(child.entry);
    coordinator.presented(parent.entry.key);

    expect(
      coordinator.pathIncludesChildTrigger(parent.entry.key, [childTrigger])
    ).toBe(true);
  });

  it('keeps a parent open when clicking inside a presented child overlay', () => {
    const coordinator = createCoordinator();
    const parentHost = document.createElement('div');
    const childTrigger = document.createElement('button');
    const childHost = document.createElement('div');
    parentHost.append(childTrigger);
    document.body.append(parentHost, childHost);

    const parent = createOverlay('dropdown:parent', {
      kind: 'dropdown',
      hostElement: parentHost,
    });
    const child = createOverlay('popover:child', {
      hostElement: childHost,
      triggerElement: childTrigger,
    });
    coordinator.connect(parent.entry);
    coordinator.connect(child.entry);
    coordinator.presented(parent.entry.key);
    coordinator.presented(child.entry.key);

    fireEvent.click(childHost);

    expect(parent.dismiss).not.toHaveBeenCalled();
    expect(child.dismiss).not.toHaveBeenCalled();
  });

  it('dismisses a child when clicking its parent outside the child', () => {
    const coordinator = createCoordinator();
    const parentHost = document.createElement('div');
    const childTrigger = document.createElement('button');
    const childHost = document.createElement('div');
    parentHost.append(childTrigger);
    document.body.append(parentHost, childHost);

    const parent = createOverlay('dropdown:parent', {
      kind: 'dropdown',
      hostElement: parentHost,
    });
    const child = createOverlay('popover:child', {
      hostElement: childHost,
      triggerElement: childTrigger,
    });
    coordinator.connect(parent.entry);
    coordinator.connect(child.entry);
    coordinator.presented(parent.entry.key);
    coordinator.presented(child.entry.key);

    fireEvent.click(parentHost);

    expect(child.dismiss).toHaveBeenCalledWith('outside');
    expect(parent.dismiss).not.toHaveBeenCalled();
  });

  it('dismisses same-type and cross-type children separately', () => {
    const coordinator = createCoordinator();
    const parentHost = document.createElement('div');
    const dropdownChildHost = document.createElement('div');
    const popoverTrigger = document.createElement('button');
    const popoverHost = document.createElement('div');
    parentHost.append(dropdownChildHost, popoverTrigger);
    document.body.append(parentHost, popoverHost);

    const parent = createOverlay('dropdown:parent', {
      kind: 'dropdown',
      hostElement: parentHost,
    });
    const dropdownChild = createOverlay('dropdown:child', {
      kind: 'dropdown',
      hostElement: dropdownChildHost,
    });
    dropdownChild.entry.getParentReferenceElement = () => dropdownChildHost;
    const popoverChild = createOverlay('popover:child', {
      hostElement: popoverHost,
      triggerElement: popoverTrigger,
    });
    coordinator.connect(parent.entry);
    coordinator.connect(dropdownChild.entry);
    coordinator.connect(popoverChild.entry);
    coordinator.presented(parent.entry.key);
    coordinator.presented(dropdownChild.entry.key);
    coordinator.presented(popoverChild.entry.key);

    coordinator.dismissSameTypeChildren(parent.entry.key, 'dropdown');

    expect(dropdownChild.dismiss).toHaveBeenCalledWith('parent-close');
    expect(popoverChild.dismiss).not.toHaveBeenCalled();
    expect(parent.dismiss).not.toHaveBeenCalled();

    coordinator.dismissCrossTypeChildren(parent.entry.key, 'dropdown');

    expect(popoverChild.dismiss).toHaveBeenCalledWith('parent-close');
    expect(parent.dismiss).not.toHaveBeenCalled();
  });
});
