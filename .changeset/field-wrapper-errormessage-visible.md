---
'@siemens/ix': patch
---

Fix invalid form controls so `aria-errormessage` no longer points at a `display: none` element. This removes the axe `aria-valid-attr-value` violation without showing the error text twice.

Fixes #3058
