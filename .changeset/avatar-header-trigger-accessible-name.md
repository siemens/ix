---
'@siemens/ix': patch
---

The `ix-avatar` trigger inside `ix-application-header` now keeps its button role (with `aria-haspopup="menu"` and `aria-expanded`) instead of the invalid `role="menu"`. The trigger is named by the host's `aria-label`, falling back to `username`.

Fixes #3046
