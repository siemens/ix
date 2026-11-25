---
'@siemens/ix': patch
---

Align the behavior of `ix-input`, `ix-number-input` and `ix-textarea`:

- `ix-number-input` now exposes `aria-required` and `aria-invalid` on its native input like `ix-input` and `ix-textarea`.
- `ix-number-input` no longer renders the same id on two elements, which produced invalid HTML.
- `ix-number-input` and `ix-textarea` now reflect `disabled` and `readonly` to the host element like `ix-input`, so host attribute selectors such as `ix-textarea[disabled]` work consistently.
