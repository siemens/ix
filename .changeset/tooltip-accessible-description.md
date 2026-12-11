---
'@siemens/ix': patch
---

`ix-tooltip` no longer exposes an unnamed `role="tooltip"` while closed, which caused the axe rule `aria-tooltip-name`. The role is now set only while the tooltip is visible (or when the tooltip has its own `aria-label`/`aria-labelledby` with a non-empty name), and the tooltip describes its anchor from keyboard focus or while it is open (`aria-describedby`, or `ariaDescribedByElements` for a nested shadow tree anchor or the inner button/link of `ix-button`, `ix-icon-button` and `ix-toggle-button`). The role also follows later changes to `aria-label`/`aria-labelledby`. A light DOM anchor is not described by a tooltip inside a shadow root, and a nested shadow tree anchor or IX button stays undescribed in browsers without `ariaDescribedByElements`.

Fixes #3036
