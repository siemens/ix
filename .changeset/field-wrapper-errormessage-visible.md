---
'@siemens/ix': patch
---

Fix invalid text inputs (`ix-input`, `ix-textarea`, `ix-number-input`, `ix-date-input`, `ix-time-input`, `ix-datetime-input`) so `aria-errormessage` no longer points at a `display: none` element, which removes the axe `aria-valid-attr-value` violation. The error text is now exposed to assistive technology once: the visible error line is hidden from assistive technology while the referenced error message is announced politely when it appears. The field wrapper no longer uses `role="alert"` for these controls, which may affect custom accessibility snapshots.

Fixes #3058
