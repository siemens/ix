---
'@siemens/ix': patch
---

Fix the axe `aria-valid-attr-value` violation on invalid `ix-input`, `ix-textarea`, `ix-number-input`, `ix-date-input`, `ix-time-input` and `ix-datetime-input`. The native input no longer sets `aria-errormessage`, which pointed at a `display: none` element. The error text is exposed to assistive technology through `aria-describedby`. These controls also no longer set `role="alert"` around the error, so screen readers do not read it twice.

Fixes #3058
