---
'@siemens/ix': patch
---

`ix-blind` without a `label` can now have a named header button: set `aria-label` on `ix-blind` and it names the header button and the content region. It takes precedence over `label`. Only `aria-label` is forwarded; `aria-labelledby` on `ix-blind` does not name the header button. A blind with `custom-header` content but no `label` is named by that content. A blind needs a non-empty `label`, `custom-header` content, or `aria-label` to have an accessible header button.

Fixes #3049
