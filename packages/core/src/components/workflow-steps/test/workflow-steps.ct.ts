/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, type Page } from '@playwright/test';
import { regressionTest } from '@utils/test';

async function expectHydrated(page: Page) {
  await expect(
    page.locator(':is(ix-workflow-steps, ix-workflow-step):not([hydrated])')
  ).toHaveCount(0);
}

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-workflow-steps>
      <ix-workflow-step>Test 1</ix-workflow-step>
      <ix-workflow-step>Test 2</ix-workflow-step>
      <ix-workflow-step>Test 3</ix-workflow-step>
    </ix-workflow-steps>
  `);
  const workflowSteps = page.locator('ix-workflow-steps');
  workflowSteps.evaluate(
    (step: HTMLIxWorkflowStepsElement) => (step.selectedIndex = 1)
  );
  const step = workflowSteps
    .locator('ix-workflow-step')
    .nth(1)
    .locator('.step .selected');
  await expect(workflowSteps).toHaveAttribute('hydrated');
  await expect(step).toBeVisible();
});

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(`
    <ix-workflow-step status="warning">Standalone</ix-workflow-step>
    <ix-workflow-step disabled>Standalone disabled</ix-workflow-step>
    <ix-workflow-steps>
      <ix-workflow-step status="done">Step 1</ix-workflow-step>
      <ix-workflow-step status="success">Step 2</ix-workflow-step>
      <ix-workflow-step status="open" disabled>Step 3</ix-workflow-step>
    </ix-workflow-steps>
    <ix-workflow-steps clickable>
      <ix-workflow-step status="done">Step 1</ix-workflow-step>
      <ix-workflow-step disabled>Step 2</ix-workflow-step>
    </ix-workflow-steps>
  `);

  await expectHydrated(page);

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest(
  'should have correct aria attributes for accessibility',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps clickable>
        <ix-workflow-step status="error">Step 1</ix-workflow-step>
        <ix-workflow-step status="error" disabled>Step 2</ix-workflow-step>
        <ix-workflow-step status="error">Step 3</ix-workflow-step>
      </ix-workflow-steps>
    `);

    const workflowSteps = page.locator('ix-workflow-steps');
    const steps = page.locator('ix-workflow-step');

    await expect(workflowSteps).toHaveAttribute('hydrated');

    await workflowSteps.evaluate(
      (el: HTMLIxWorkflowStepsElement) => (el.selectedIndex = 2)
    );

    const step1Div = steps.nth(0).locator('.step');
    const step2Div = steps.nth(1).locator('.step');
    const step3Div = steps.nth(2).locator('.step');

    await expect(step1Div).toHaveAttribute('role', 'button');
    await expect(step1Div).toHaveAttribute('tabindex', '0');
    await expect(steps.nth(0).locator('ix-icon').first()).toHaveAttribute(
      'aria-hidden',
      'true'
    );

    await expect(step2Div).toHaveAttribute('role', 'button');
    await expect(step2Div).toHaveAttribute('aria-disabled', 'true');
    await expect(step2Div).not.toHaveAttribute('tabindex');

    await expect(step3Div).toHaveAttribute('aria-current', 'step');
  }
);

regressionTest('should be clickable', async ({ mount, page }) => {
  await mount(`
    <ix-workflow-steps clickable>
      <ix-workflow-step>Test 1</ix-workflow-step>
      <ix-workflow-step>Test 2</ix-workflow-step>
      <ix-workflow-step>Test 3</ix-workflow-step>
    </ix-workflow-steps>
  `);
  const workflowSteps = page.locator('ix-workflow-steps');
  const lastStep = workflowSteps.locator('ix-workflow-step').nth(2);
  const selectedDiv = lastStep.locator('.step');
  await lastStep.click();

  await expect(workflowSteps).toHaveAttribute('hydrated');
  await expect(selectedDiv).toHaveClass(/selected/);
});

regressionTest('should prevent click navigation', async ({ mount, page }) => {
  await mount(`
    <ix-workflow-steps clickable>
      <ix-workflow-step>Test 1</ix-workflow-step>
      <ix-workflow-step>Test 2</ix-workflow-step>
      <ix-workflow-step>Test 3</ix-workflow-step>
    </ix-workflow-steps>
  `);
  const workflowSteps = page.locator('ix-workflow-steps');

  await workflowSteps.evaluate((steps: HTMLIxWorkflowStepsElement) => {
    steps.addEventListener('stepSelected', (event) => {
      event.preventDefault();
    });
  });

  const firstStep = workflowSteps.locator('ix-workflow-step').nth(0);
  const lastStep = workflowSteps.locator('ix-workflow-step').nth(2);
  const firstStepDiv = firstStep.locator('.step');
  const lastStepDiv = lastStep.locator('.step');

  await lastStep.click();

  await expect(workflowSteps).toHaveAttribute('hydrated');
  await expect(firstStepDiv).toHaveClass(/selected/);
  await expect(lastStepDiv).not.toHaveClass(/selected/);
});

regressionTest(
  'keeps a selection set by a stepSelected listener',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps clickable>
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step>Step 2</ix-workflow-step>
        <ix-workflow-step>Step 3</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expectHydrated(page);

    await page
      .locator('ix-workflow-steps')
      .evaluate((el: HTMLIxWorkflowStepsElement) => {
        el.addEventListener('stepSelected', () => (el.selectedIndex = 1));
      });

    const steps = page.getByRole('button');
    await steps.nth(2).click();

    await expect(steps.nth(1)).toHaveAttribute('aria-current', 'step');
    await expect(steps.nth(2)).not.toHaveAttribute('aria-current');
  }
);

regressionTest(
  'supports keyboard selection via Enter and Space',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps clickable>
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step>Step 2</ix-workflow-step>
      </ix-workflow-steps>
    `);

    const first = page.locator('ix-workflow-step').nth(0).locator('.step');
    const second = page.locator('ix-workflow-step').nth(1).locator('.step');

    await first.focus();
    await first.press('Enter');
    await expect(first).toHaveClass(/selected/);

    await second.focus();
    await second.press('Space');
    await expect(second).toHaveClass(/selected/);
  }
);

regressionTest(
  'should have the correct visuals after toggling state from open to error and back again to open',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps clickable vertical>
        <ix-workflow-step id="step1" status='open'>Step 1</ix-workflow-step>
        <ix-workflow-step status='success'>Step 2</ix-workflow-step>
        <ix-workflow-step status='error'>Step 3</ix-workflow-step>
      </ix-workflow-steps>
    `);

    const workflowSteps = page.locator('ix-workflow-steps');
    await expect(workflowSteps).toHaveAttribute('hydrated');

    const step1 = page.locator('#step1');
    await expect(step1).toHaveAttribute('hydrated');

    const selectedDiv = step1.locator('.step');

    await expect(workflowSteps).toHaveAttribute('hydrated');
    await expect(selectedDiv).toHaveClass(/selected/);

    await step1.evaluate((el) => {
      el.setAttribute('status', 'error');
    });

    await expect(step1).toHaveAttribute('status', 'error');
    await expect(step1.getByRole('button')).toHaveAccessibleName(
      'Step 1 of 3, Error Step 1'
    );

    await step1.evaluate((el) => {
      el.setAttribute('status', 'open');
    });
    await expect(step1).toHaveAttribute('status', 'open');

    await expect(step1.getByRole('button')).toHaveAccessibleName(
      'Step 1 of 3, Open Step 1'
    );
    await expect(selectedDiv).toHaveClass(/selected/);
  }
);

regressionTest(
  'announces step position and status',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps clickable>
        <ix-workflow-step status="done">First</ix-workflow-step>
        <ix-workflow-step status="open">Second</ix-workflow-step>
        <ix-workflow-step status="warning">Third</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expectHydrated(page);

    await expect(
      page.getByRole('button', { name: 'Step 1 of 3, Done First' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Step 2 of 3, Open Second' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Step 3 of 3, Warning Third' })
    ).toBeVisible();
  }
);

regressionTest('supports translated labels', async ({ mount, page }) => {
  await mount(`
    <ix-workflow-steps
      clickable
      i18n-step="Schritt"
      i18n-of="von"
      i18n-status-done="Erledigt"
    >
      <ix-workflow-step status="done">Eins</ix-workflow-step>
      <ix-workflow-step>Zwei</ix-workflow-step>
    </ix-workflow-steps>
  `);

  await expectHydrated(page);

  await expect(
    page.getByRole('button', { name: 'Schritt 1 von 2, Erledigt Eins' })
  ).toBeVisible();
});

regressionTest(
  'exposes a list instead of buttons when not clickable',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps>
        <ix-workflow-step status="done">First</ix-workflow-step>
        <ix-workflow-step disabled>Second</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expect(page.locator('ix-workflow-steps')).toHaveAttribute('hydrated');
    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(page.getByRole('listitem').nth(1)).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    await expect(page.getByRole('listitem').nth(0)).not.toHaveAttribute(
      'aria-disabled'
    );
    await expect(page.locator('ix-workflow-steps')).toMatchAriaSnapshot(`
      - list:
        - listitem: Step 1 of 2, Done First
        - listitem: Step 2 of 2, Open Second
    `);
  }
);

regressionTest(
  'announces status of a standalone step',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-step status="error">Upload</ix-workflow-step>
      <ix-workflow-step status="done" clickable>Review</ix-workflow-step>
    `);

    await expectHydrated(page);

    const steps = page.locator('ix-workflow-step');
    await expect(steps.nth(0)).not.toHaveAttribute('role');
    await expect(steps.nth(0).locator('.visually-hidden')).toHaveText('Error');
    await expect(
      page.getByRole('button', { name: 'Done Review' })
    ).toBeVisible();
  }
);

regressionTest(
  'is focusable only when clickable and not disabled',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps clickable>
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step disabled>Step 2</ix-workflow-step>
        <ix-workflow-step>Step 3</ix-workflow-step>
      </ix-workflow-steps>
    `);

    const steps = page.locator('ix-workflow-step');
    await expect(page.locator('ix-workflow-steps')).toHaveAttribute('hydrated');
    await expect(steps.nth(2)).toHaveAttribute('hydrated');
    await steps.nth(0).locator('.step').focus();
    await expect(steps.nth(0).locator('.step')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(steps.nth(2).locator('.step')).toBeFocused();

    await steps.nth(1).click({ force: true });
    await expect(steps.nth(1).locator('.step')).not.toBeFocused();

    await page
      .locator('ix-workflow-steps')
      .evaluate((el: HTMLIxWorkflowStepsElement) => (el.clickable = false));
    for (let i = 0; i < 3; i++) {
      await expect(steps.nth(i).locator('.step')).not.toHaveAttribute(
        'tabindex'
      );
    }
  }
);

regressionTest(
  'shows pointer cursor only when interactive',
  async ({ mount, page }) => {
    await mount(`
    <ix-workflow-steps clickable>
      <ix-workflow-step>Step 1</ix-workflow-step>
      <ix-workflow-step disabled>Step 2</ix-workflow-step>
    </ix-workflow-steps>
  `);

    await expectHydrated(page);

    const steps = page.locator('ix-workflow-step .step');
    await expect(steps.nth(0)).toHaveCSS('cursor', 'pointer');
    await expect(steps.nth(1)).not.toHaveCSS('cursor', 'pointer');
  }
);

regressionTest(
  'keeps a clicked step selected when labels change',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps clickable>
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step>Step 2</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expectHydrated(page);

    const workflowSteps = page.locator('ix-workflow-steps');
    const second = page.getByRole('button', { name: /Step 2 of 2/ });
    await second.click();
    await expect(second).toHaveAttribute('aria-current', 'step');

    await workflowSteps.evaluate(
      (el: HTMLIxWorkflowStepsElement) => (el.i18nStep = 'Schritt')
    );

    const translated = page.getByRole('button', { name: /Schritt 2 of 2/ });
    await expect(translated).toBeVisible();
    await expect(translated).toHaveAttribute('aria-current', 'step');
  }
);

regressionTest(
  'drops workflow position when a step is moved out',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps>
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step>Step 2</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expectHydrated(page);

    const steps = page.locator('ix-workflow-step');
    await expect(steps.nth(1)).toHaveAttribute('role', 'listitem');

    await steps.nth(1).evaluate((el) => el.ownerDocument.body.appendChild(el));

    const moved = page.locator('body > ix-workflow-step');
    await expect(moved).not.toHaveAttribute('role');
    await expect(moved.locator('.visually-hidden')).toHaveText('Open');
  }
);

regressionTest(
  'selects a step added while loading',
  async ({ mount, page }) => {
    // Hold back the step chunk so the workflow is still loading.
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/*.entry.js', async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (/\bix_workflow_step\b/.test(body)) {
        await released;
      }
      await route.fulfill({ response, body });
    });

    await mount(`
      <ix-workflow-steps selected-index="2">
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step>Step 2</ix-workflow-step>
      </ix-workflow-steps>
    `);

    const workflowSteps = page.locator('ix-workflow-steps');
    const steps = page.locator('ix-workflow-step');
    // Set by the workflow before its steps have loaded.
    await expect(steps.nth(1)).toHaveJSProperty('stepNumber', 2);
    await expect(workflowSteps).not.toHaveAttribute('hydrated');

    await workflowSteps.evaluate((el) =>
      el.appendChild(document.createElement('ix-workflow-step'))
    );
    release();

    await expectHydrated(page);
    await expect(steps.nth(2)).toHaveAttribute('aria-current', 'step');
  }
);

regressionTest(
  'updates steps after the workflow is reattached',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps>
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step>Step 2</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expectHydrated(page);

    const workflowSteps = page.locator('ix-workflow-steps');
    const labels = page.locator('ix-workflow-step .visually-hidden');

    await workflowSteps.evaluate((el) => {
      const parent = el.parentElement;
      el.remove();
      el.appendChild(document.createElement('ix-workflow-step'));
      parent?.appendChild(el);
    });
    await expect(labels).toHaveText([
      'Step 1 of 3, Open',
      'Step 2 of 3, Open',
      'Step 3 of 3, Open',
    ]);

    await workflowSteps.evaluate((el) =>
      el.appendChild(document.createElement('ix-workflow-step'))
    );
    await expect(labels).toHaveText([
      'Step 1 of 4, Open',
      'Step 2 of 4, Open',
      'Step 3 of 4, Open',
      'Step 4 of 4, Open',
    ]);
    await expect(page.getByRole('listitem')).toHaveCount(4);
  }
);

regressionTest(
  'falls back to default labels for unset values',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps i18n-step="Schritt">
        <ix-workflow-step status="done">Step 1</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expectHydrated(page);

    const label = page.locator('ix-workflow-step .visually-hidden');
    await expect(label).toHaveText('Schritt 1 of 1, Done');

    await page
      .locator('ix-workflow-steps')
      .evaluate((el) => Object.assign(el, { i18nStep: undefined }));
    await expect(label).toHaveText('Step 1 of 1, Done');

    await page
      .locator('ix-workflow-step')
      .evaluate((el) => Object.assign(el, { status: undefined }));
    await expect(label).toHaveText('Step 1 of 1, Open');
  }
);

regressionTest(
  'marks the current step on the list item',
  async ({ mount, page }) => {
    await mount(`
      <ix-workflow-steps selected-index="1">
        <ix-workflow-step>Step 1</ix-workflow-step>
        <ix-workflow-step>Step 2</ix-workflow-step>
      </ix-workflow-steps>
    `);

    await expectHydrated(page);

    const items = page.getByRole('listitem');
    await expect(items.nth(0)).not.toHaveAttribute('aria-current');
    await expect(items.nth(1)).toHaveAttribute('aria-current', 'step');
    await expect(items.nth(1).locator('.step')).not.toHaveAttribute(
      'aria-current'
    );
  }
);
