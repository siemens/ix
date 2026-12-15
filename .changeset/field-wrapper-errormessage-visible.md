---
'@siemens/ix': patch
---

Fix invalid text inputs (e.g. `ix-input`, `ix-textarea`) so `aria-errormessage` no longer points at a `display: none` element, which removes the axe `aria-valid-attr-value` violation. Screen readers now read the error text once: the visible error line is hidden from assistive technology while the referenced error message is announced politely when it appears.

Fixes #3058
