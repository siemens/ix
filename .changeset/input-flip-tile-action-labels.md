---
'@siemens/ix': minor
---

Icon buttons inside components are now named after their action instead of their icon:

- The password toggle of `ix-input` is announced as "Show password" or "Hide password" instead of "Eye" or "Eye Cancelled". Use the new `aria-label-show-password` and `aria-label-hide-password` properties to provide translated accessible names.
- The flip button of `ix-flip-tile` is announced as "Show next content" instead of "Eye" when `aria-label-eye-icon-button` is not set.
