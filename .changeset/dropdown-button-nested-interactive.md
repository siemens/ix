---
'@siemens/ix': patch
---

Fix `ix-dropdown-button` so focusable menu content (e.g. links or inputs) is no longer nested inside an element with `role="button"`, which failed the axe `nested-interactive` rule (WCAG 4.1.2).

The interactive control is now an internal native `<button>` next to the menu, following the WAI-ARIA menu button pattern. Keyboard handling, focus return and the accessible name are unchanged. ARIA attributes set on the host, such as `aria-label`, `aria-describedby` or `aria-current`, are applied to the internal button. Widget-level attributes such as `aria-hidden` stay on the host.

The host no longer has `role="button"`, `tabindex`, `aria-expanded` or `aria-disabled`. Calling `focus()` on the host still focuses the button. Update tests that read these attributes from the host, or that query menu items from within `getByRole('button')`. Query the button with `getByRole('button', { name })` and the items from the `ix-dropdown-button` element instead.

Fixes EIX-645
