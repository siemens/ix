---
'@siemens/ix': patch
---

External ARIA references now reach the interactive control across Shadow DOM when the browser supports the corresponding reflection property. This covers `aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-details`, `aria-errormessage`, `aria-flowto`, `aria-owns`, and `aria-activedescendant` on buttons, `ix-input`, `ix-number-input`, `ix-textarea`, `ix-date-input`, `ix-time-input`, `ix-datetime-input`, `ix-select` and its options, `ix-checkbox`, `ix-slider`, menu items, tabs, `ix-popover`, and `ix-modal`. Chromium does not reflect `aria-owns` yet.

These components move naming and relationship attributes such as `aria-label` and `aria-describedby` from the host to the interactive control, so the host no longer returns them from `getAttribute()`. `ix-date-dropdown` no longer repeats the trigger's name on its wrapper. Server-rendered markup keeps the attributes on the host until the client hydrates. Component-managed relationships such as the `ix-select` listbox stay internal. Fields combine external descriptions and error messages with their current field message.

Closed `ix-tooltip` elements set `aria-hidden="true"`. They remain available as descriptions without appearing separately in the accessibility tree.

Automated checkers that read ID attributes only, such as axe, can report a missing name when a control is named solely through `aria-labelledby` across a shadow root. Browsers compute the name correctly.
