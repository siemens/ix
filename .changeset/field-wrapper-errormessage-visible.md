---
'@siemens/ix': patch
---

Fix the axe `aria-valid-attr-value` violation on invalid form controls (e.g. `ix-input`, `ix-textarea`, `ix-number-input`, `ix-date-input`, `ix-time-input`, `ix-datetime-input`). The native input no longer sets `aria-errormessage`, which pointed at a `display: none` element. The error text is still exposed to assistive technology through `aria-describedby`, and is read once by NVDA and VoiceOver.

Fixes #3058
