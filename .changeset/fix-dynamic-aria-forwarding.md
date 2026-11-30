---
'@siemens/ix': patch
---

Remove dynamically forwarded ARIA attributes from component hosts so they remain only on the inner control, preventing accessibility violations after menu toggles and framework-bound ARIA updates.

Components that act as the control themselves keep their ARIA attributes on the host: `ix-toggle` and `ix-badge` when used without an anchor.

Removing an ARIA attribute from a component, for example by setting it to `null` or removing it in Angular, now also removes it from the inner control.

ARIA attributes that are changed while a component is detached from the DOM are now correctly applied when it is added back.

Fixes #3001.
