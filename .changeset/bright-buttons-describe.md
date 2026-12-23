---
'@siemens/ix': minor
---

External ARIA references now reach the interactive control across Shadow DOM when the browser supports the corresponding reflection property. This covers `aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-details`, `aria-errormessage`, `aria-flowto`, `aria-owns`, and `aria-activedescendant` on buttons, `ix-input`, `ix-number-input`, `ix-textarea`, `ix-date-input`, `ix-time-input`, `ix-datetime-input`, `ix-select` and its options, `ix-checkbox`, `ix-slider`, menu items, tabs, `ix-popover`, and `ix-modal`. Chromium does not reflect `aria-owns` yet.

Controls such as `ix-button` and `ix-input` move naming and relationship attributes to the native control after hydration. `ix-select-item` keeps its attributes and shares them with its accessible option. `ix-date-dropdown` no longer repeats the trigger's name on its wrapper. The date popup and select listbox keep their internal relationships. `ix-dropdown-button` retains author-provided `aria-controls` on the interactive host.

**Migration:** Keep ARIA values in application state. Host selectors, `getAttribute()`, `outerHTML`, and `cloneNode()` cannot see relocated attributes. Use a class or `data-*` attribute for styling. When updating or morphing a component, call `host.setAttribute()` or `host.removeAttribute()` directly. Diffing only the remaining host attributes or calling `Element.prototype.removeAttribute` bypasses removal and can leave stale accessible names or descriptions.

Text, number, date and time inputs and `ix-textarea` combine external descriptions and error references with field feedback. `ix-select` combines descriptions with its current field message, but does not merge error references. `ix-slider` forwards external descriptions without adding field feedback. Attached badges preserve author descriptions when either changes.

Closed `ix-tooltip` elements set `aria-hidden="true"`. They remain available as descriptions without appearing separately in the accessibility tree.

Automated checkers that read ID attributes only, such as axe, can report a missing name when a control is named solely through `aria-labelledby` across a shadow root. Browsers compute the name correctly.
