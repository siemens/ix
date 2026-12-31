/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from '@playwright/test';
import { regressionTest } from '@utils/test';

regressionTest(
  'visual overview of overflow configurations',
  async ({ mount, page }) => {
    const container = await mount(`
    <div style="width: fit-content">
    <style>
      .overflow-overview {
        display: grid;
        grid-template-columns: 340px 340px;
        gap: 1rem;
        padding: 1rem;
        width: fit-content;
      }
      .overflow-example {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .overflow-example h2 {
        font-family: inherit;
        font-size: 0.875rem;
        font-weight: 600;
        line-height: 1.25rem;
        margin: 0;
      }
      .overflow-example ix-overflow {
        width: 100%;
      }
      .overflow-horizontal {
        width: 300px;
        max-width: 100%;
        resize: horizontal;
        overflow: auto;
      }
      .overflow-vertical {
        width: 120px;
        height: 130px;
        resize: vertical;
        overflow: auto;
      }
      .overflow-vertical ix-overflow {
        height: 100%;
      }
      .overflow-custom {
        width: 420px;
      }
      .overflow-chip {
        grid-column: 1 / -1;
      }
      .overflow-open {
        padding-bottom: 160px;
      }
    </style>
    <div class="overflow-overview">
      <section class="overflow-example">
        <h2>Horizontal actions</h2>
        <div class="overflow-horizontal">
          <ix-overflow aria-label="Document actions">
            <ix-overflow-item item-id="save"><ix-button>Save</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="edit"><ix-button>Edit</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="duplicate"><ix-button>Duplicate</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="archive"><ix-button>Archive</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="share"><ix-button>Share</ix-button></ix-overflow-item>
            <ix-dropdown-button slot="overflow-menu" variant="secondary" label="+3 items" aria-label-dropdown-button="+3 items, more actions">
              <ix-dropdown-item label="Duplicate"></ix-dropdown-item>
              <ix-dropdown-item label="Archive"></ix-dropdown-item>
              <ix-dropdown-item label="Share"></ix-dropdown-item>
            </ix-dropdown-button>
          </ix-overflow>
        </div>
      </section>
      <section class="overflow-example">
        <h2>Overflow from start</h2>
        <ix-overflow aria-label="Document actions" overflow-direction="start">
          <ix-overflow-item item-id="save"><ix-button>Save</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="edit"><ix-button>Edit</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="duplicate"><ix-button>Duplicate</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="archive"><ix-button>Archive</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="share"><ix-button>Share</ix-button></ix-overflow-item>
          <ix-dropdown-button slot="overflow-menu" variant="secondary" label="+3 items" aria-label-dropdown-button="+3 items, more actions">
            <ix-dropdown-item label="Save"></ix-dropdown-item>
            <ix-dropdown-item label="Edit"></ix-dropdown-item>
            <ix-dropdown-item label="Duplicate"></ix-dropdown-item>
          </ix-dropdown-button>
        </ix-overflow>
      </section>
      <section class="overflow-example">
        <h2>Priority and pinned</h2>
        <ix-overflow aria-label="Prioritized document actions">
          <ix-overflow-item item-id="save" pinned><ix-button>Save</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="edit"><ix-button>Edit</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="duplicate" priority="2"><ix-button>Duplicate</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="archive" priority="1"><ix-button>Archive</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="share"><ix-button>Share</ix-button></ix-overflow-item>
          <ix-dropdown-button slot="overflow-menu" variant="secondary" label="+3 items" aria-label-dropdown-button="+3 items, more actions">
            <ix-dropdown-item label="Edit"></ix-dropdown-item>
            <ix-dropdown-item label="Archive"></ix-dropdown-item>
            <ix-dropdown-item label="Share"></ix-dropdown-item>
          </ix-dropdown-button>
        </ix-overflow>
      </section>
      <section class="overflow-example">
        <h2>Vertical actions</h2>
        <div class="overflow-vertical">
          <ix-overflow aria-label="View actions" orientation="vertical">
            <ix-overflow-item item-id="zoom-in"><ix-button>Zoom in</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="zoom-out"><ix-button>Zoom out</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="fit"><ix-button>Fit to view</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="reset"><ix-button>Reset view</ix-button></ix-overflow-item>
            <ix-dropdown-button slot="overflow-menu" variant="secondary" placement="right-start" label="+2 items" aria-label-dropdown-button="+2 items, more view actions">
              <ix-dropdown-item label="Fit to view"></ix-dropdown-item>
              <ix-dropdown-item label="Reset view"></ix-dropdown-item>
            </ix-dropdown-button>
          </ix-overflow>
        </div>
      </section>
      <section class="overflow-example overflow-chip">
        <h2>Custom content</h2>
        <div class="overflow-custom">
          <ix-overflow aria-label="Active filters">
            <span>Filters:</span>
            <ix-overflow-item item-id="status"><ix-chip>Status: Open</ix-chip></ix-overflow-item>
            <ix-overflow-item item-id="owner"><ix-chip>Owner: Alex</ix-chip></ix-overflow-item>
            <ix-overflow-item item-id="priority"><ix-chip>Priority: High</ix-chip></ix-overflow-item>
            <ix-overflow-item item-id="label"><ix-chip>Label: Urgent</ix-chip></ix-overflow-item>
            <ix-dropdown-button slot="overflow-menu" variant="secondary" label="+2 filters" aria-label-dropdown-button="+2 filters, more filters">
              <ix-dropdown-item label="Priority: High"></ix-dropdown-item>
              <ix-dropdown-item label="Label: Urgent"></ix-dropdown-item>
            </ix-dropdown-button>
          </ix-overflow>
        </div>
      </section>
      <section class="overflow-example overflow-open">
        <h2>Horizontal menu open</h2>
        <ix-overflow aria-label="Document actions" style="width: 300px">
          <ix-overflow-item item-id="save"><ix-button>Save</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="edit"><ix-button>Edit</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="duplicate"><ix-button>Duplicate</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="archive"><ix-button>Archive</ix-button></ix-overflow-item>
          <ix-overflow-item item-id="share"><ix-button>Share</ix-button></ix-overflow-item>
          <ix-dropdown-button slot="overflow-menu" variant="secondary" label="+3 items" aria-label-dropdown-button="+3 items, more actions">
            <ix-dropdown-item label="Duplicate"></ix-dropdown-item>
            <ix-dropdown-item label="Archive"></ix-dropdown-item>
            <ix-dropdown-item label="Share"></ix-dropdown-item>
          </ix-dropdown-button>
        </ix-overflow>
      </section>
      <section class="overflow-example overflow-open">
        <h2>Vertical menu open</h2>
        <div style="width: 120px; height: 130px">
          <ix-overflow aria-label="View actions" orientation="vertical" style="height: 100%">
            <ix-overflow-item item-id="zoom-in"><ix-button>Zoom in</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="zoom-out"><ix-button>Zoom out</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="fit"><ix-button>Fit to view</ix-button></ix-overflow-item>
            <ix-overflow-item item-id="reset"><ix-button>Reset view</ix-button></ix-overflow-item>
            <ix-dropdown-button slot="overflow-menu" variant="secondary" placement="right-start" label="+2 items" aria-label-dropdown-button="+2 items, more view actions">
              <ix-dropdown-item label="Fit to view"></ix-dropdown-item>
              <ix-dropdown-item label="Reset view"></ix-dropdown-item>
            </ix-dropdown-button>
          </ix-overflow>
        </div>
      </section>
    </div>
    </div>
  `);

    await expect(
      page.locator('ix-overflow-item[data-ix-overflow-hidden]')
    ).toHaveCount(18);
    await expect(
      page.getByRole('button', { name: '+3 items, more actions' }).first()
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '+2 items, more view actions' }).first()
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '+2 filters, more filters' })
    ).toBeVisible();

    const closedOverview = await page.screenshot({ fullPage: true });
    const horizontalMenuSection = await page
      .locator('.overflow-open')
      .nth(0)
      .boundingBox();
    const verticalMenuSection = await page
      .locator('.overflow-open')
      .nth(1)
      .boundingBox();
    if (!horizontalMenuSection || !verticalMenuSection) {
      throw new Error('Overflow menu sections must have a bounding box');
    }

    await page
      .getByRole('button', { name: '+3 items, more actions' })
      .nth(3)
      .click();
    await expect(
      page.locator('ix-dropdown-button .dropdown-menu.show')
    ).toHaveCount(1);
    await page.mouse.move(9999, 9999);
    const horizontalMenuOpen = await page.screenshot({ fullPage: true });

    await page
      .getByRole('button', { name: '+2 items, more view actions' })
      .nth(1)
      .click();
    await expect(
      page.locator('ix-dropdown-button .dropdown-menu.show')
    ).toHaveCount(1);
    await page.mouse.move(9999, 9999);
    const verticalMenuOpen = await page.screenshot({ fullPage: true });

    const compositeBase64 = await page.evaluate(
      async ({
        closed,
        horizontal,
        vertical,
        horizontalRect,
        verticalRect,
      }) => {
        const loadImage = (base64: string) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = `data:image/png;base64,${base64}`;
          });

        const [baseImage, horizontalImage, verticalImage] = await Promise.all([
          loadImage(closed),
          loadImage(horizontal),
          loadImage(vertical),
        ]);
        const canvas = document.createElement('canvas');
        canvas.width = baseImage.width;
        canvas.height = baseImage.height;
        const context = canvas.getContext('2d');
        if (!context) {
          throw new Error(
            'Unable to create a canvas context for the VRT image'
          );
        }

        context.drawImage(baseImage, 0, 0);
        const scaleX = baseImage.width / window.innerWidth;
        const scaleY = baseImage.height / document.documentElement.scrollHeight;
        for (const [image, rect] of [
          [horizontalImage, horizontalRect],
          [verticalImage, verticalRect],
        ] as const) {
          context.drawImage(
            image,
            rect.x * scaleX,
            rect.y * scaleY,
            rect.width * scaleX,
            rect.height * scaleY,
            rect.x * scaleX,
            rect.y * scaleY,
            rect.width * scaleX,
            rect.height * scaleY
          );
        }

        return canvas.toDataURL('image/png').split(',')[1];
      },
      {
        closed: closedOverview.toString('base64'),
        horizontal: horizontalMenuOpen.toString('base64'),
        vertical: verticalMenuOpen.toString('base64'),
        horizontalRect: horizontalMenuSection,
        verticalRect: verticalMenuSection,
      }
    );

    expect(Buffer.from(compositeBase64, 'base64')).toMatchSnapshot();
  }
);
