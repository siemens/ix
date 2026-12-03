---
'@siemens/ix': patch
---

Fix `aria-errormessage` of invalid form controls referencing a `display: none` element, which caused an axe `aria-valid-attr-value` violation. The referenced error message is now visually hidden but still rendered, and is cleared once the control is valid again.

The `ix-field-wrapper` styles now visually hide the slotted error message container (instead of using the `hidden` attribute) because `aria-errormessage` must reference an element that is rendered and not `display: none`, while the text is already shown visibly below the field and must not be duplicated or shift the layout.

Fixes #3058
