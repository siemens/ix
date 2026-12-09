---
'@siemens/ix': patch
---

Scope foundation `--theme-z-index-*`, `--ix-safe-area-inset-*`, scrollbar, and reset smooth-scrolling styles to `:host` alongside `:root` / `body` so they apply inside Shadow DOM micro-frontends without global `:root` styles.

Fixes #3054
