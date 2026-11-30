---
'@siemens/ix': patch
---

Remove dynamically forwarded ARIA attributes from component hosts so they remain only on the inner control, preventing accessibility violations after menu toggles and framework-bound ARIA updates.

Components that act as the control themselves keep their ARIA attributes on the host: `ix-toggle` and `ix-badge` when used without an anchor.

Clearing reflected ARIA properties with `null` also removes the forwarded attributes from the inner control.

Preserve ARIA attributes removed and reapplied while a component is detached when it reconnects alongside other components.

Fixes #3001.
