/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { describe, expect, it } from 'vitest';
import {
  getFallbackLabelFromIconName,
  getHostTextContent,
  HOST_DESCRIPTION_SLOT,
  syncDescription,
} from '../a11y';

const svgDataUrl = (body: string) =>
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

describe('getFallbackLabelFromIconName', () => {
  it('derives a label from an icon name', () => {
    expect(getFallbackLabelFromIconName('arrow-left-filled')).toBe(
      'Arrow Left'
    );
  });

  it('reads the description of an SVG data URL', () => {
    expect(
      getFallbackLabelFromIconName(svgDataUrl('<desc>star-filled</desc>'))
    ).toBe('Star');
  });

  it('uses the last description when multiple are present', () => {
    expect(
      getFallbackLabelFromIconName(
        svgDataUrl('<desc>first-icon</desc><g></g><desc>second-icon</desc>')
      )
    ).toBe('Second Icon');
  });

  it('returns Unknown when an SVG data URL has no description', () => {
    expect(getFallbackLabelFromIconName(svgDataUrl('<g></g>'))).toBe('Unknown');
    expect(getFallbackLabelFromIconName(svgDataUrl('<desc>open'))).toBe(
      'Unknown'
    );
    expect(getFallbackLabelFromIconName(svgDataUrl('close</desc>'))).toBe(
      'Unknown'
    );
  });

  it('handles large SVG data URLs without excessive backtracking', () => {
    const malicious = svgDataUrl('<desc>'.repeat(50_000));

    const start = performance.now();
    expect(getFallbackLabelFromIconName(malicious)).toBe('Unknown');
    expect(performance.now() - start).toBeLessThan(100);
  });
});

describe('syncDescription', () => {
  const getDescription = (host: HTMLElement) =>
    host.querySelector<HTMLElement>(`[slot="${HOST_DESCRIPTION_SLOT}"]`);

  it('adds, updates and removes a light DOM description', () => {
    const host = document.createElement('div');

    syncDescription(host, '3');
    const description = getDescription(host);
    expect(description?.textContent).toBe('3');
    expect(host.getAttribute('aria-describedby')).toBe(description?.id);

    syncDescription(host, '99+');
    expect(getDescription(host)).toBe(description);
    expect(description?.textContent).toBe('99+');

    syncDescription(host, null);
    expect(getDescription(host)).toBeNull();
    expect(host.hasAttribute('aria-describedby')).toBe(false);
  });

  it('preserves consumer-provided aria-describedby ids', () => {
    const host = document.createElement('div');
    host.setAttribute('aria-describedby', 'hint');

    syncDescription(host, '3');
    const id = getDescription(host)?.id;
    expect(host.getAttribute('aria-describedby')).toBe(`hint ${id}`);

    syncDescription(host, '3');
    expect(host.getAttribute('aria-describedby')).toBe(`hint ${id}`);

    syncDescription(host, undefined);
    expect(host.getAttribute('aria-describedby')).toBe('hint');
  });

  it('does nothing without text or an existing description', () => {
    const host = document.createElement('div');

    syncDescription(host, '');

    expect(host.children).toHaveLength(0);
    expect(host.hasAttribute('aria-describedby')).toBe(false);
  });

  it('reuses the id when the description element was removed externally', () => {
    const host = document.createElement('div');

    syncDescription(host, '3');
    const description = getDescription(host);
    const id = description?.id;
    description?.remove();

    syncDescription(host, '3');
    expect(getDescription(host)?.id).toBe(id);
    expect(host.getAttribute('aria-describedby')).toBe(id);
  });
});

describe('syncDescription with targets', () => {
  it('describes the targets from a custom slot of the owner', () => {
    const owner = document.createElement('div');
    const anchor = document.createElement('button');
    owner.appendChild(anchor);

    syncDescription(owner, 'New', { slot: 'description', targets: [anchor] });
    const description = owner.querySelector('[slot="description"]');
    expect(description?.textContent).toBe('New');
    expect(anchor.getAttribute('aria-describedby')).toBe(description?.id);
    expect(owner.hasAttribute('aria-describedby')).toBe(false);

    syncDescription(owner, null, { slot: 'description', targets: [anchor] });
    expect(owner.querySelector('[slot="description"]')).toBeNull();
    expect(anchor.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('getHostTextContent', () => {
  it('excludes the managed description', () => {
    const host = document.createElement('div');
    host.textContent = 'Label';

    syncDescription(host, '3');

    expect(host.textContent).toBe('Label3');
    expect(getHostTextContent(host)).toBe('Label');
  });
});
