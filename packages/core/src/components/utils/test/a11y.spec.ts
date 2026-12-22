/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { getAccessibleText, getFallbackLabelFromIconName } from '../a11y';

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

describe('getAccessibleText', () => {
  const element = (html: string) => {
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.appendChild(container);
    return container.firstElementChild as HTMLElement;
  };

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the text content', () => {
    expect(getAccessibleText([element('<h2>Delete item</h2>')])).toBe(
      'Delete item'
    );
  });

  it('prefers aria-label of the element over its content', () => {
    expect(
      getAccessibleText([element('<h2 aria-label="Label">Text</h2>')])
    ).toBe('Label');
  });

  it('uses aria-label and alt of nested elements', () => {
    expect(
      getAccessibleText([
        element('<h2><span aria-label="Delete">x</span> <img alt="item"></h2>'),
      ])
    ).toBe('Delete item');
  });

  it('joins multiple elements with a space and skips empty ones', () => {
    expect(
      getAccessibleText([
        element('<h2>One</h2>'),
        element('<p>  </p>'),
        element('<p>Two</p>'),
      ])
    ).toBe('One Two');
  });

  it('does not add spaces between inline elements', () => {
    expect(
      getAccessibleText([element('<h2>Del<span>ete</span><b>!</b></h2>')])
    ).toBe('Delete!');
  });

  it('adds a word boundary between block elements', () => {
    expect(
      getAccessibleText([element('<h2><div>A</div><div>B</div></h2>')])
    ).toBe('A B');
  });

  it('skips hidden descendants', () => {
    expect(
      getAccessibleText([
        element(
          '<h2>A<span hidden>1</span><span aria-hidden="true">2</span><span style="display: none">3</span><span style="visibility: hidden">4</span></h2>'
        ),
      ])
    ).toBe('A');
  });

  it('uses a hidden referenced root', () => {
    expect(getAccessibleText([element('<h2 hidden>Title</h2>')])).toBe('Title');
  });

  it('falls back to title, e.g. for images without alt', () => {
    expect(
      getAccessibleText([element('<h2><img title="Pump status"></h2>')])
    ).toBe('Pump status');
    expect(getAccessibleText([element('<h2 title="Tip">Text</h2>')])).toBe(
      'Text'
    );
  });

  it('returns an empty string without elements', () => {
    expect(getAccessibleText([])).toBe('');
  });
});
