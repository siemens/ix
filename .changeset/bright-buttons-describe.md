---
'@siemens/ix': patch
---

External ARIA references now reach controls across Shadow DOM when the browser supports the corresponding reflection property. This includes `aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-details`, `aria-errormessage`, `aria-flowto`, `aria-owns`, and `aria-activedescendant`. Component-managed relationships such as the `ix-select` listbox remain internal. Inputs and selects combine external descriptions with their current field message. Closed `ix-tooltip` elements remain available as descriptions without appearing separately in the accessibility tree.
