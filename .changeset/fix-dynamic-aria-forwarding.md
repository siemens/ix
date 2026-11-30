---
'@siemens/ix': patch
---

Remove dynamically forwarded ARIA attributes from component hosts so they remain only on the inner control, preventing accessibility violations after menu toggles and framework-bound ARIA updates.

Clearing reflected ARIA properties with `null` also removes the forwarded attributes from the inner control.

Preserve ARIA attributes removed and reapplied while a component is detached when it reconnects alongside other components.

Fixes #3001.
