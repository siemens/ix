---
'@siemens/ix': patch
---

`ix-tooltip` is now inert while closed and only sets `role="tooltip"` while visible, so it no longer exposes an unnamed role (axe rule `aria-tooltip-name`). `ix-badge` no longer sets `aria-label` on its tooltip. Each anchor is linked to its tooltip once when it is registered (`aria-describedby`, or `ariaDescribedByElements` for a nested shadow tree anchor or the inner button/link of `ix-button`, `ix-icon-button` and `ix-toggle-button`), so it is described while the tooltip is closed, waiting for `showDelay` or open. A light DOM anchor is not described by a tooltip inside a shadow root.

Fixes #3036
