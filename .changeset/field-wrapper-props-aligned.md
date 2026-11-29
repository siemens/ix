---
'@siemens/ix': patch
---

Align the field text properties (`label`, `helperText`, `infoText`, `warningText`, `invalidText`, `validText`, `showTextAsTooltip`) across `ix-input`, `ix-number-input`, `ix-textarea`, `ix-select`, `ix-date-input`, `ix-time-input`, `ix-datetime-input`, `ix-slider`, `ix-radio-group`, `ix-checkbox-group` and `ix-custom-field`. They now share the same documentation and options:

- `label` is no longer reflected to the host attribute on `ix-input`, `ix-number-input` and `ix-textarea`.
- `invalidText` is no longer reflected to the host attribute on `ix-date-input`, `ix-time-input` and `ix-datetime-input`.
- `showTextAsTooltip` no longer defaults to `false` on `ix-datetime-input`, `ix-slider` and `ix-checkbox-group`; reading the property returns `undefined` until it is set. Rendering is unchanged.

If you select these components by the `label` or `invalid-text` attribute, set the attribute in your markup or use a class instead.
