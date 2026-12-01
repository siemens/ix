---
'@siemens/ix': patch
---

Align component styles with the IX design tokens:

- `ix-input` and `ix-textarea`: the character counter now uses the helper text typography (`body-paragraph`), so both share the same line height.
- `ix-expanding-search`: the search button focus ring now uses the focus color instead of the current text color.
- `ix-category-filter`: the glyph of disabled dropdown items now uses the disabled text color.
- `ix-chip`: the focus ring now shows the focus color (it previously referenced an undefined variable). Outlined `accent` chips use the accent text colors on hover and active, and outlined `neutral` chips use the neutral border color.
- `ix-filter-chip`: the text uses the accent text colors (previously the accent border colors), and the border radius uses the `border-radius-full` token.
- `ix-toggle`: the off-state border of the `info` variant uses the information border color (previously the background color).
- `ix-menu-about-news`: the banner uses the accent background color (previously the accent text color).
- `ix-event-list-item`: border radii use the `border-radius-sm` system token.
- `ix-tree-item`: removed an invalid color attribute from the expand icon; the icon keeps inheriting the text color.
- `ix-date-picker`: removed the weekday font-size override; weekday headers keep their inherited font size.
