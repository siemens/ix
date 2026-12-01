---
'@siemens/ix': patch
---

`ix-toggle-button` is now named by its visible text. The icon-derived `aria-label` fallback only applies to icon-only toggle buttons, so it no longer overrides the text with "Unknown" or the icon name. An explicit `aria-label` is still respected.

Fixes #3038
