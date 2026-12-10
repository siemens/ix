---
'@siemens/ix': patch
---

`ix-tooltip` no longer exposes an unnamed `role="tooltip"` while closed, which caused the axe rule `aria-tooltip-name`. The role is now set only while the tooltip is visible (or when the tooltip has its own `aria-label`/`aria-labelledby`), and the tooltip describes its anchor (`aria-describedby`, or `ariaDescribedByElements` when the anchor is in a nested shadow tree) while it is open. A light DOM anchor is not described by a tooltip inside a shadow root, and a nested shadow tree anchor stays undescribed in browsers without `ariaDescribedByElements`.

Fixes #3036
