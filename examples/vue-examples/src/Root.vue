<!--
  SPDX-FileCopyrightText: 2022 Siemens AG

  SPDX-License-Identifier: MIT

  This source code is licensed under the MIT license found in the
  LICENSE file in the root directory of this source tree.
-->

<script setup lang="ts">
import { computed, ref } from 'vue';

import { IxApplicationContext } from '@siemens/ix-vue';

import App from './App.vue';
import AboutAndLegal from './preview-examples/about-and-legal.vue';
import AboutAndLegalLegacy from './preview-examples/about-and-legal-legacy.vue';
import ActionCard from './preview-examples/action-card.vue';
import AddIcons from './preview-examples/add-icons.vue';
import AgGrid from './preview-examples/aggrid.vue';
import AgGridStriped from './preview-examples/aggrid-striped.vue';
import ApplicationAppSwitch from './preview-examples/application-app-switch.vue';
import ApplicationBreakpoints from './preview-examples/application-breakpoints.vue';
import ApplicationHeader from './preview-examples/application-header.vue';
import Application from './preview-examples/application.vue';
import ApplicationAdvanced from './preview-examples/application-advanced.vue';
import AvatarImage from './preview-examples/avatar-image.vue';
import AvatarInitials from './preview-examples/avatar-initials.vue';
import Avatar from './preview-examples/avatar.vue';
import Badge from './preview-examples/badge.vue';
import BadgeCounter from './preview-examples/badge-counter.vue';
import BadgeDot from './preview-examples/badge-dot.vue';
import BadgeLabel from './preview-examples/badge-label.vue';
import BadgeStatusIcon from './preview-examples/badge-status-icon.vue';
import BlindHeaderActions from './preview-examples/blind-header-actions.vue';
import BlindVariants from './preview-examples/blind-variants.vue';
import Blind from './preview-examples/blind.vue';
import BreadcrumbNextItems from './preview-examples/breadcrumb-next-items.vue';
import BreadcrumbTruncate from './preview-examples/breadcrumb-truncate.vue';
import Breadcrumb from './preview-examples/breadcrumb.vue';
import ButtonDangerTertiary from './preview-examples/button-danger-tertiary.vue';
import ButtonDangerSecondary from './preview-examples/button-danger-secondary.vue';
import ButtonDangerPrimary from './preview-examples/button-danger-primary.vue';
import ButtonTertiary from './preview-examples/button-tertiary.vue';
import ButtonSubtleTertiary from './preview-examples/button-subtle-tertiary.vue';
import ButtonSubtleSecondary from './preview-examples/button-subtle-secondary.vue';
import ButtonSubtlePrimary from './preview-examples/button-subtle-primary.vue';
import ButtonGroup from './preview-examples/button-group.vue';
import ButtonLoading from './preview-examples/button-loading.vue';
import ButtonSecondary from './preview-examples/button-secondary.vue';
import ButtonTextIcon from './preview-examples/button-text-icon.vue';
import ButtonWithIcon from './preview-examples/button-with-icon.vue';
import ButtonWithLink from './preview-examples/button-with-link.vue';
import Buttons from './preview-examples/buttons.vue';
import CardList from './preview-examples/card-list.vue';
import Card from './preview-examples/card.vue';
import CategoryFilterSuggestions from './preview-examples/category-filter-suggestions.vue';
import CategoryFilter from './preview-examples/category-filter.vue';
import Chat from './preview-examples/chat.vue';
import ChatAiMessage from './preview-examples/chat-ai-message.vue';
import ChatInput from './preview-examples/chat-input.vue';
import ChatUserMessage from './preview-examples/chat-user-message.vue';
import CheckboxIndeterminate from './preview-examples/checkbox-indeterminate.vue';
import Checkbox from './preview-examples/checkbox.vue';
import Chip from './preview-examples/chip.vue';
import ContentHeaderNoBack from './preview-examples/content-header-no-back.vue';
import ContentHeader from './preview-examples/content-header.vue';
import ContentHeaderTextOverflow from './preview-examples/content-header-text-overflow.vue';
import ContentHeaderWithSlot from './preview-examples/content-header-with-slot.vue';
import Content from './preview-examples/content.vue';
import CustomFieldValidation from './preview-examples/custom-field-validation.vue';
import CustomField from './preview-examples/custom-field.vue';
import DateDropdownPresets from './preview-examples/date-dropdown-presets.vue';
import DateDropdownDisplayFormat from './preview-examples/date-dropdown-display-format.vue';
import DateDropdownRequireConfirmation from './preview-examples/date-dropdown-require-confirmation.vue';
import DateDropdown from './preview-examples/date-dropdown.vue';
import DateRange from './preview-examples/date-range.vue';
import DatetimeRange from './preview-examples/datetime-range.vue';
import DateInputWithSlots from './preview-examples/date-input-with-slots.vue';
import DatePickerRequireConfirmation from './preview-examples/date-picker-require-confirmation.vue';
import DateInputMinMaxDate from './preview-examples/date-input-min-max-date.vue';
import DateInputDisabled from './preview-examples/date-input-disabled.vue';
import DateInputLabel from './preview-examples/date-input-label.vue';
import DateInputReadonly from './preview-examples/date-input-readonly.vue';
import DateInputValidation from './preview-examples/date-input-validation.vue';
import DateInput from './preview-examples/date-input.vue';
import DateInputDisplayFormat from './preview-examples/date-input-display-format.vue';
import DateInputRequireConfirmation from './preview-examples/date-input-require-confirmation.vue';
import DatepickerLocale from './preview-examples/datepicker-locale.vue';
import DatetimeInput from './preview-examples/datetime-input.vue';
import DatetimeInputDisabled from './preview-examples/datetime-input-disabled.vue';
import DatetimeInputLabel from './preview-examples/datetime-input-label.vue';
import DatetimeInputMinMaxDate from './preview-examples/datetime-input-min-max-date.vue';
import DatetimeInputReadonly from './preview-examples/datetime-input-readonly.vue';
import DatetimeInputDisplayFormat from './preview-examples/datetime-input-display-format.vue';
import DatetimeInputRequireConfirmation from './preview-examples/datetime-input-require-confirmation.vue';
import DatetimeInputValidation from './preview-examples/datetime-input-validation.vue';
import DatetimeInputWithSlots from './preview-examples/datetime-input-with-slots.vue';
import DatetimePickerRequireConfirmation from './preview-examples/datetime-picker-require-confirmation.vue';
import DatepickerRange from './preview-examples/datepicker-range.vue';
import Datepicker from './preview-examples/datepicker.vue';
import Datetimepicker from './preview-examples/datetimepicker.vue';
import DatetimepickerLocale from './preview-examples/datetimepicker-locale.vue';
import Divider from './preview-examples/divider.vue';
import DropdownButtonIcon from './preview-examples/dropdown-button-icon.vue';
import DropdownButton from './preview-examples/dropdown-button.vue';
import DropdownIcon from './preview-examples/dropdown-icon.vue';
import DropdownQuickActions from './preview-examples/dropdown-quick-actions.vue';
import DropdownRovingTabindex from './preview-examples/dropdown-roving-tabindex.vue';
import DropdownSubmenu from './preview-examples/dropdown-submenu.vue';
import Dropdown from './preview-examples/dropdown.vue';
import EchartsBarHorizontalStacked from './preview-examples/echarts-bar-horizontal-stacked.vue';
import EchartsBarSimple from './preview-examples/echarts-bar-simple.vue';
import EchartsCircle from './preview-examples/echarts-circle.vue';
import EchartsEmptyState from './preview-examples/echarts-empty-state.vue';
import EchartsGauge from './preview-examples/echarts-gauge.vue';
import EchartsLineAdvanced from './preview-examples/echarts-line-advanced.vue';
import EchartsLineMultipleYAxis from './preview-examples/echarts-line-multiple-y-axis.vue';
import EchartsLineSimple from './preview-examples/echarts-line-simple.vue';
import EchartsPie from './preview-examples/echarts-pie.vue';
import EchartsProgressArc from './preview-examples/echarts-progress-arc.vue';
import EchartsProgressCircle from './preview-examples/echarts-progress-circle.vue';
import EchartsSpecial3d from './preview-examples/echarts-special-3d.vue';
import EchartsSpecialToolbox from './preview-examples/echarts-special-toolbox.vue';
import EchartsSpecialZoom from './preview-examples/echarts-special-zoom.vue';
import Echarts from './preview-examples/echarts.vue';
import EmptyStateCompactBreak from './preview-examples/empty-state-compact-break.vue';
import EmptyStateCompact from './preview-examples/empty-state-compact.vue';
import EmptyState from './preview-examples/empty-state.vue';
import InfoPage from './preview-examples/info-page.vue';
import InfoPageIllustration from './preview-examples/info-page-illustration.vue';
import InlineNotification from './preview-examples/inline-notification.vue';
import InlineNotificationVariants from './preview-examples/inline-notification-variants.vue';
import InlineNotificationSizes from './preview-examples/inline-notification-sizes.vue';
import InlineNotificationActions from './preview-examples/inline-notification-actions.vue';
import InlineNotificationDismissible from './preview-examples/inline-notification-dismissible.vue';
import InlineNotificationCustomMessage from './preview-examples/inline-notification-custom-message.vue';
import EventListCompact from './preview-examples/event-list-compact.vue';
import EventListCustomItemHeight from './preview-examples/event-list-custom-item-height.vue';
import EventListCustomItemHeightInNumber from './preview-examples/event-list-custom-item-height-in-number.vue';
import EventListFilled from './preview-examples/event-list-filled.vue';
import EventListSelected from './preview-examples/event-list-selected.vue';
import EventList from './preview-examples/event-list.vue';
import ExpandingSearch from './preview-examples/expanding-search.vue';
import FlipTile from './preview-examples/flip-tile.vue';
import FormCheckboxDisabled from './preview-examples/form-checkbox-disabled.vue';
import FormCheckboxGroupIndeterminate from './preview-examples/form-checkbox-group-indeterminate.vue';
import FormCheckboxGroup from './preview-examples/form-checkbox-group.vue';
import FormCheckboxValidation from './preview-examples/form-checkbox-validation.vue';
import FormCheckbox from './preview-examples/form-checkbox.vue';
import FormLayoutAuto from './preview-examples/form-layout-auto.vue';
import FormLayoutGrid from './preview-examples/form-layout-grid.vue';
import FormValidation from './preview-examples/form-validation.vue';
import GenericListActionOnHover from './preview-examples/generic-list-action-on-hover.vue';
import GenericListAdditionalOptions from './preview-examples/generic-list-additional-options.vue';
import GenericListBasic from './preview-examples/generic-list-basic.vue';
import GenericListCustomContent from './preview-examples/generic-list-custom-content.vue';
import GenericListDraggable from './preview-examples/generic-list-draggable.vue';
import GenericListNotificationIcon from './preview-examples/generic-list-notification-icon.vue';
import GenericListUsers from './preview-examples/generic-list-users.vue';
import GenericListVariants from './preview-examples/generic-list-variants.vue';
import GridPadding from './preview-examples/grid-padding.vue';
import GridSize from './preview-examples/grid-size.vue';
import Grid from './preview-examples/grid.vue';
import GroupContextMenu from './preview-examples/group-context-menu.vue';
import GroupCustomEntry from './preview-examples/group-custom-entry.vue';
import GroupHeaderSuppressed from './preview-examples/group-header-suppressed.vue';
import Group from './preview-examples/group.vue';
import HtmlTable from './preview-examples/html-table.vue';
import HtmlTableStriped from './preview-examples/html-table-striped.vue';
import IconToggleButtonTertiary from './preview-examples/icon-toggle-button-tertiary.vue';
import IconToggleButtonSubtleTertiary from './preview-examples/icon-toggle-button-subtle-tertiary.vue';
import IconToggleButtonSubtleSecondary from './preview-examples/icon-toggle-button-subtle-secondary.vue';
import IconToggleButtonSubtlePrimary from './preview-examples/icon-toggle-button-subtle-primary.vue';
import IconToggleButtonSecondary from './preview-examples/icon-toggle-button-secondary.vue';
import InputDisabled from './preview-examples/input-disabled.vue';
import InputLabel from './preview-examples/input-label.vue';
import InputLegacyDisabled from './preview-examples/input-legacy-disabled.vue';
import InputLegacyReadonly from './preview-examples/input-legacy-readonly.vue';
import InputLegacy from './preview-examples/input-legacy.vue';
import InputPattern from './preview-examples/input-pattern.vue';
import InputReadonly from './preview-examples/input-readonly.vue';
import InputTypes from './preview-examples/input-types.vue';
import InputValidation from './preview-examples/input-validation.vue';
import InputWithSlots from './preview-examples/input-with-slots.vue';
import Input from './preview-examples/input.vue';
import KeyValueListStriped from './preview-examples/key-value-list-striped.vue';
import KeyValueListWithCustomValue from './preview-examples/key-value-list-with-custom-value.vue';
import KeyValueListWithIcon from './preview-examples/key-value-list-with-icon.vue';
import KeyValueListWithoutDivider from './preview-examples/key-value-list-without-divider.vue';
import KeyValueList from './preview-examples/key-value-list.vue';
import KeyValueWithCustomValue from './preview-examples/key-value-with-custom-value.vue';
import KeyValueWithIcon from './preview-examples/key-value-with-icon.vue';
import KeyValueWithLabelLeft from './preview-examples/key-value-with-label-left.vue';
import KeyValue from './preview-examples/key-value.vue';
import Kpi from './preview-examples/kpi.vue';
import LayoutAutoCustom from './preview-examples/layout-auto-custom.vue';
import LayoutAuto from './preview-examples/layout-auto.vue';
import LinkButtonDisabled from './preview-examples/link-button-disabled.vue';
import LinkButton from './preview-examples/link-button.vue';
import LinkButtonInternal from './preview-examples/link-button-internal.vue';
import LinkButtonExternal from './preview-examples/link-button-external.vue';
import LinkButtonFile from './preview-examples/link-button-file.vue';
import LinkButtonAction from './preview-examples/link-button-action.vue';
import Loading from './preview-examples/loading.vue';
import MenuCategory from './preview-examples/menu-category.vue';
import MenuWithBottomTabs from './preview-examples/menu-with-bottom-tabs.vue';
import MessageBar from './preview-examples/message-bar.vue';
import MessageBarRemoval from './preview-examples/message-bar-removal.vue';
import Message from './preview-examples/message.vue';
import ModalSizes from './preview-examples/modal-sizes.vue';
import ModalExample from './preview-examples/modal.vue';
import ModalClose from './preview-examples/modal-close.vue';
import NumberInputDisabled from './preview-examples/number-input-disabled.vue';
import NumberInputLabel from './preview-examples/number-input-label.vue';
import NumberInputReadOnly from './preview-examples/number-input-readonly.vue';
import NumberInputStepperButton from './preview-examples/number-input-stepper-button.vue';
import NumberInputWithSlots from './preview-examples/number-input-with-slots.vue';
import NumberInputValidation from './preview-examples/number-input-validation.vue';
import NumberInput from './preview-examples/number-input.vue';
import PaginationAdvanced from './preview-examples/pagination-advanced.vue';
import Pagination from './preview-examples/pagination.vue';
import PaneLayout from './preview-examples/pane-layout.vue';
import Pane from './preview-examples/pane.vue';
import PillVariants from './preview-examples/pill-variants.vue';
import Pill from './preview-examples/pill.vue';
import Popover from './preview-examples/popover.vue';
import PopoverNews from './preview-examples/popover-news.vue';
import PushCard from './preview-examples/push-card.vue';
import RadioButton from './preview-examples/radio-button.vue';
import RadioDisabled from './preview-examples/radio-disabled.vue';
import RadioGroup from './preview-examples/radio-group.vue';
import RadioValidation from './preview-examples/radio-validation.vue';
import Radio from './preview-examples/radio.vue';
import RangeField from './preview-examples/range-field.vue';
import SelectEditable from './preview-examples/select-editable.vue';
import SelectMultiple from './preview-examples/select-multiple.vue';
import SelectValidation from './preview-examples/select-validation.vue';
import Select from './preview-examples/select.vue';
import Settings from './preview-examples/settings.vue';
import SettingsLegacy from './preview-examples/settings-legacy.vue';
import SliderError from './preview-examples/slider-error.vue';
import SliderMarker from './preview-examples/slider-marker.vue';
import SliderTrace from './preview-examples/slider-trace.vue';
import SliderValidation from './preview-examples/slider-validation.vue';
import Slider from './preview-examples/slider.vue';
import SpinnerLarge from './preview-examples/spinner-large.vue';
import Spinner from './preview-examples/spinner.vue';
import SplitButtonIcons from './preview-examples/split-button-icons.vue';
import SplitButton from './preview-examples/split-button.vue';
import TabsRounded from './preview-examples/tabs-rounded.vue';
import Tabs from './preview-examples/tabs.vue';
import TabsOverflow from './preview-examples/tabs-overflow.vue';
import TextareaFieldDisabled from './preview-examples/textarea-disabled.vue';
import TextareaLegacyDisabled from './preview-examples/textarea-legacy-disabled.vue';
import TextareaLegacyReadonly from './preview-examples/textarea-legacy-readonly.vue';
import TextareaLegacy from './preview-examples/textarea-legacy.vue';
import TextareaFieldReadonly from './preview-examples/textarea-readonly.vue';
import TextareaFieldRowsCols from './preview-examples/textarea-rows-cols.vue';
import TextareaFieldValidation from './preview-examples/textarea-validation.vue';
import TextareaField from './preview-examples/textarea.vue';
import ThemeSwitcher from './preview-examples/theme-switcher.vue';
import Tile from './preview-examples/tile.vue';
import TimeInput from './preview-examples/time-input.vue';
import TimeInputDisabled from './preview-examples/time-input-disabled.vue';
import TimeInputLabel from './preview-examples/time-input-label.vue';
import TimeInputReadonly from './preview-examples/time-input-readonly.vue';
import TimeInputValidation from './preview-examples/time-input-validation.vue';
import TimeInputWithSlots from './preview-examples/time-input-with-slots.vue';
import TimeRange from './preview-examples/time-range.vue';
import Timepicker from './preview-examples/timepicker.vue';
import TimepickerFormatAdjusted from './preview-examples/timepicker-format-adjusted.vue';
import TimepickerIntervals from './preview-examples/timepicker-intervals.vue';
import TimepickerMinMaxTime from './preview-examples/timepicker-min-max-time.vue';
import ToastCustom from './preview-examples/toast-custom.vue';
import ToastPosition from './preview-examples/toast-position.vue';
import ToastUpdate from './preview-examples/toast-update.vue';
import Toast from './preview-examples/toast.vue';
import ToggleButtonTertiary from './preview-examples/toggle-button-tertiary.vue';
import ToggleButtonSubtleTertiary from './preview-examples/toggle-button-subtle-tertiary.vue';
import ToggleButtonPrimary from './preview-examples/toggle-button-primary.vue';
import ToggleButtonSubtleSecondary from './preview-examples/toggle-button-subtle-secondary.vue';
import ToggleButtonSubtlePrimary from './preview-examples/toggle-button-subtle-primary.vue';
import ToggleButtonSecondary from './preview-examples/toggle-button-secondary.vue';
import ToggleChecked from './preview-examples/toggle-checked.vue';
import ToggleCustomLabel from './preview-examples/toggle-custom-label.vue';
import ToggleDisabled from './preview-examples/toggle-disabled.vue';
import ToggleIndeterminate from './preview-examples/toggle-indeterminate.vue';
import Toggle from './preview-examples/toggle.vue';
import Tooltip from './preview-examples/tooltip.vue';
import TooltipWithIcon from './preview-examples/tooltip-with-icon.vue';
import TreeCustom from './preview-examples/tree-custom.vue';
import Tree from './preview-examples/tree.vue';
import Upload from './preview-examples/upload.vue';
import ValidationSelect from './preview-examples/validation-select.vue';
import Validation from './preview-examples/validation.vue';
import VerticalTabsWithAvatar from './preview-examples/vertical-tabs-with-avatar.vue';
import VerticalTabs from './preview-examples/vertical-tabs.vue';
import WorkflowVertical from './preview-examples/workflow-vertical.vue';
import Workflow from './preview-examples/workflow.vue';
import ModalFormIxButtonSubmit from './preview-examples/modal-form-ix-button-submit.vue';
import ProgressIndicatorLinearStatus from './preview-examples/progress-indicator-linear-status.vue';
import ProgressIndicatorCircularStatus from './preview-examples/progress-indicator-circular-status.vue';
import ProgressIndicatorLinearSizes from './preview-examples/progress-indicator-linear-sizes.vue';
import ProgressIndicatorCircularSizes from './preview-examples/progress-indicator-circular-sizes.vue';
import ProgressIndicatorCircular from './preview-examples/progress-indicator-circular.vue';
import ProgressIndicator from './preview-examples/progress-indicator.vue';
import { testIds } from 'framework-tests/tests/test-ids';

const exampleNames = [...testIds, ...'validation'] as const;
type IxPreviewRoutes = {
  '/': any;
} & {
  [K in (typeof exampleNames)[number] as `/preview/${K}`]: any;
};

const routes: IxPreviewRoutes = {
  '/': App,
  '/preview/about-and-legal': AboutAndLegal,
  '/preview/about-and-legal-legacy': AboutAndLegalLegacy,
  '/preview/action-card': ActionCard,
  '/preview/add-icons': AddIcons,
  '/preview/aggrid': AgGrid,
  '/preview/aggrid-striped': AgGridStriped,
  '/preview/application': Application,
  '/preview/application-advanced': ApplicationAdvanced,
  '/preview/application-header': ApplicationHeader,
  '/preview/application-breakpoints': ApplicationBreakpoints,
  '/preview/application-app-switch': ApplicationAppSwitch,
  '/preview/content': Content,
  '/preview/avatar-image': AvatarImage,
  '/preview/avatar-initials': AvatarInitials,
  '/preview/avatar': Avatar,
  '/preview/badge': Badge,
  '/preview/badge-counter': BadgeCounter,
  '/preview/badge-dot': BadgeDot,
  '/preview/badge-label': BadgeLabel,
  '/preview/badge-status-icon': BadgeStatusIcon,
  '/preview/blind-header-actions': BlindHeaderActions,
  '/preview/blind-variants': BlindVariants,
  '/preview/blind': Blind,
  '/preview/breadcrumb-next-items': BreadcrumbNextItems,
  '/preview/breadcrumb-truncate': BreadcrumbTruncate,
  '/preview/breadcrumb': Breadcrumb,
  '/preview/button-tertiary': ButtonTertiary,
  '/preview/button-subtle-tertiary': ButtonSubtleTertiary,
  '/preview/button-subtle-secondary': ButtonSubtleSecondary,
  '/preview/button-subtle-primary': ButtonSubtlePrimary,
  '/preview/button-group': ButtonGroup,
  '/preview/button-loading': ButtonLoading,
  '/preview/button-secondary': ButtonSecondary,
  '/preview/button-text-icon': ButtonTextIcon,
  '/preview/button-with-icon': ButtonWithIcon,
  '/preview/button-with-link': ButtonWithLink,
  '/preview/buttons': Buttons,
  '/preview/card': Card,
  '/preview/card-list': CardList,
  '/preview/category-filter-suggestions.vue': CategoryFilterSuggestions,
  '/preview/category-filter': CategoryFilter,
  '/preview/chat': Chat,
  '/preview/chat-ai-message': ChatAiMessage,
  '/preview/chat-input': ChatInput,
  '/preview/chat-user-message': ChatUserMessage,
  '/preview/checkbox-indeterminate': CheckboxIndeterminate,
  '/preview/form-checkbox-group-indeterminate': FormCheckboxGroupIndeterminate,
  '/preview/checkbox': Checkbox,
  '/preview/chip': Chip,
  '/preview/custom-field': CustomField,
  '/preview/custom-field-validation': CustomFieldValidation,
  '/preview/date-dropdown': DateDropdown,
  '/preview/date-dropdown-presets': DateDropdownPresets,
  '/preview/date-dropdown-display-format': DateDropdownDisplayFormat,
  '/preview/date-dropdown-require-confirmation':
    DateDropdownRequireConfirmation,
  '/preview/date-range': DateRange,
  '/preview/datetime-range': DatetimeRange,
  '/preview/content-header-no-back': ContentHeaderNoBack,
  '/preview/content-header': ContentHeader,
  '/preview/content-header-text-overflow': ContentHeaderTextOverflow,
  '/preview/content-header-with-slot': ContentHeaderWithSlot,
  '/preview/datepicker-range': DatepickerRange,
  '/preview/datepicker': Datepicker,
  '/preview/datepicker-locale': DatepickerLocale,
  '/preview/datetimepicker': Datetimepicker,
  '/preview/datetimepicker-locale': DatetimepickerLocale,
  '/preview/divider': Divider,
  '/preview/dropdown-button-icon': DropdownButtonIcon,
  '/preview/dropdown-button': DropdownButton,
  '/preview/dropdown-icon': DropdownIcon,
  '/preview/dropdown-quick-actions': DropdownQuickActions,
  '/preview/dropdown-roving-tabindex': DropdownRovingTabindex,
  '/preview/dropdown-submenu': DropdownSubmenu,
  '/preview/dropdown': Dropdown,
  '/preview/echarts': Echarts,
  '/preview/echarts-bar-horizontal-stacked': EchartsBarHorizontalStacked,
  '/preview/echarts-bar-simple': EchartsBarSimple,
  '/preview/echarts-circle': EchartsCircle,
  '/preview/echarts-empty-state': EchartsEmptyState,
  '/preview/echarts-gauge': EchartsGauge,
  '/preview/echarts-line-advanced': EchartsLineAdvanced,
  '/preview/echarts-line-simple': EchartsLineSimple,
  '/preview/echarts-line-multiple-y-axis': EchartsLineMultipleYAxis,
  '/preview/echarts-pie': EchartsPie,
  '/preview/echarts-progress-circle': EchartsProgressCircle,
  '/preview/echarts-progress-arc': EchartsProgressArc,
  '/preview/echarts-special-3d': EchartsSpecial3d,
  '/preview/echarts-special-toolbox': EchartsSpecialToolbox,
  '/preview/echarts-special-zoom': EchartsSpecialZoom,
  '/preview/empty-state-compact-break': EmptyStateCompactBreak,
  '/preview/empty-state-compact': EmptyStateCompact,
  '/preview/empty-state': EmptyState,
  '/preview/info-page': InfoPage,
  '/preview/info-page-illustration': InfoPageIllustration,
  '/preview/inline-notification': InlineNotification,
  '/preview/inline-notification-variants': InlineNotificationVariants,
  '/preview/inline-notification-sizes': InlineNotificationSizes,
  '/preview/inline-notification-actions': InlineNotificationActions,
  '/preview/inline-notification-dismissible': InlineNotificationDismissible,
  '/preview/inline-notification-custom-message': InlineNotificationCustomMessage,
  '/preview/event-list': EventList,
  '/preview/event-list-compact': EventListCompact,
  '/preview/event-list-custom-item-height': EventListCustomItemHeight,
  '/preview/event-list-custom-item-height-in-number': EventListCustomItemHeightInNumber,
  '/preview/event-list-filled': EventListFilled,
  '/preview/event-list-selected': EventListSelected,
  '/preview/expanding-search': ExpandingSearch,
  '/preview/flip-tile': FlipTile,
  '/preview/form-checkbox': FormCheckbox,
  '/preview/form-checkbox-disabled': FormCheckboxDisabled,
  '/preview/form-checkbox-group': FormCheckboxGroup,
  '/preview/form-checkbox-validation': FormCheckboxValidation,
  '/preview/generic-list-action-on-hover': GenericListActionOnHover,
  '/preview/generic-list-additional-options': GenericListAdditionalOptions,
  '/preview/generic-list-basic': GenericListBasic,
  '/preview/generic-list-custom-content': GenericListCustomContent,
  '/preview/generic-list-draggable': GenericListDraggable,
  '/preview/generic-list-notification-icon': GenericListNotificationIcon,
  '/preview/generic-list-users': GenericListUsers,
  '/preview/generic-list-variants': GenericListVariants,
  '/preview/group': Group,
  '/preview/grid-padding': GridPadding,
  '/preview/grid-size': GridSize,
  '/preview/grid': Grid,
  '/preview/group-context-menu': GroupContextMenu,
  '/preview/group-custom-entry': GroupCustomEntry,
  '/preview/html-table': HtmlTable,
  '/preview/html-table-striped': HtmlTableStriped,
  '/preview/group-header-suppressed': GroupHeaderSuppressed,
  '/preview/icon-toggle-button-tertiary': IconToggleButtonTertiary,
  '/preview/icon-toggle-button-subtle-tertiary': IconToggleButtonSubtleTertiary,
  '/preview/icon-toggle-button-subtle-secondary':
    IconToggleButtonSubtleSecondary,
  '/preview/icon-toggle-button-subtle-primary': IconToggleButtonSubtlePrimary,
  '/preview/icon-toggle-button-secondary': IconToggleButtonSecondary,
  '/preview/input-legacy-disabled': InputLegacyDisabled,
  '/preview/input-legacy-readonly': InputLegacyReadonly,
  '/preview/message-bar': MessageBar,
  '/preview/message-bar-removal': MessageBarRemoval,
  '/preview/pill': Pill,
  '/preview/pill-variants': PillVariants,
  '/preview/radio-button': RadioButton,
  '/preview/radio': Radio,
  '/preview/radio-disabled': RadioDisabled,
  '/preview/radio-group': RadioGroup,
  '/preview/radio-validation': RadioValidation,
  '/preview/range-field': RangeField,
  '/preview/select': Select,
  '/preview/select-editable': SelectEditable,
  '/preview/select-multiple': SelectMultiple,
  '/preview/select-validation': SelectValidation,
  '/preview/pane': Pane,
  '/preview/pane-layout': PaneLayout,
  '/preview/spinner': Spinner,
  '/preview/spinner-large': SpinnerLarge,
  '/preview/split-button': SplitButton,
  '/preview/split-button-icons': SplitButtonIcons,
  '/preview/tabs': Tabs,
  '/preview/tabs-overflow': TabsOverflow,
  '/preview/textarea-legacy': TextareaLegacy,
  '/preview/textarea-legacy-disabled': TextareaLegacyDisabled,
  '/preview/textarea-legacy-readonly': TextareaLegacyReadonly,
  '/preview/textarea': TextareaField,
  '/preview/textarea-readonly': TextareaFieldReadonly,
  '/preview/textarea-disabled': TextareaFieldDisabled,
  '/preview/textarea-rows-cols': TextareaFieldRowsCols,
  '/preview/textarea-validation': TextareaFieldValidation,
  '/preview/input': Input,
  '/preview/input-disabled': InputDisabled,
  '/preview/input-label': InputLabel,
  '/preview/input-pattern': InputPattern,
  '/preview/input-readonly': InputReadonly,
  '/preview/input-types': InputTypes,
  '/preview/input-validation': InputValidation,
  '/preview/input-with-slots': InputWithSlots,
  '/preview/tile': Tile,
  '/preview/time-input': TimeInput,
  '/preview/time-input-disabled': TimeInputDisabled,
  '/preview/time-input-label': TimeInputLabel,
  '/preview/time-input-readonly': TimeInputReadonly,
  '/preview/time-input-validation': TimeInputValidation,
  '/preview/time-input-with-slots': TimeInputWithSlots,
  '/preview/time-range': TimeRange,
  '/preview/timepicker': Timepicker,
  '/preview/timepicker-format-adjusted': TimepickerFormatAdjusted,
  '/preview/timepicker-intervals': TimepickerIntervals,
  '/preview/timepicker-min-max-time': TimepickerMinMaxTime,
  '/preview/toast': Toast,
  '/preview/toast-custom': ToastCustom,
  '/preview/toast-position': ToastPosition,
  '/preview/toast-update': ToastUpdate,
  '/preview/toggle': Toggle,
  '/preview/toggle-disabled': ToggleDisabled,
  '/preview/toggle-custom-toggle': ToggleCustomLabel,
  '/preview/tree': Tree,
  '/preview/tree-custom': TreeCustom,
  '/preview/popover': Popover,
  '/preview/popover-news': PopoverNews,
  '/preview/settings': Settings,
  '/preview/settings-legacy': SettingsLegacy,
  '/preview/kpi': Kpi,
  '/preview/modal': ModalExample,
  '/preview/modal-close': ModalClose,
  '/preview/modal-form-ix-button-submit': ModalFormIxButtonSubmit,
  '/preview/number-input': NumberInput,
  '/preview/number-input-disabled': NumberInputDisabled,
  '/preview/number-input-label': NumberInputLabel,
  '/preview/number-input-readonly': NumberInputReadOnly,
  '/preview/number-input-stepper-button': NumberInputStepperButton,
  '/preview/number-input-with-slots': NumberInputWithSlots,
  '/preview/number-input-validation': NumberInputValidation,
  '/preview/date-input': DateInput,
  '/preview/date-input-display-format': DateInputDisplayFormat,
  '/preview/date-input-require-confirmation': DateInputRequireConfirmation,
  '/preview/date-input-with-slots': DateInputWithSlots,
  '/preview/date-picker-require-confirmation': DatePickerRequireConfirmation,
  '/preview/date-input-min-max-date': DateInputMinMaxDate,
  '/preview/date-input-disabled': DateInputDisabled,
  '/preview/date-input-label': DateInputLabel,
  '/preview/date-input-readonly': DateInputReadonly,
  '/preview/date-input-validation': DateInputValidation,
  '/preview/datetime-input': DatetimeInput,
  '/preview/datetime-input-disabled': DatetimeInputDisabled,
  '/preview/datetime-input-label': DatetimeInputLabel,
  '/preview/datetime-input-min-max-date': DatetimeInputMinMaxDate,
  '/preview/datetime-input-readonly': DatetimeInputReadonly,
  '/preview/datetime-input-display-format': DatetimeInputDisplayFormat,
  '/preview/datetime-input-require-confirmation':
    DatetimeInputRequireConfirmation,
  '/preview/datetime-input-validation': DatetimeInputValidation,
  '/preview/datetime-input-with-slots': DatetimeInputWithSlots,
  '/preview/datetime-picker-require-confirmation':
    DatetimePickerRequireConfirmation,
  '/preview/workflow': Workflow,
  '/preview/workflow-vertical': WorkflowVertical,
  '/preview/tooltip': Tooltip,
  '/preview/tooltip-with-icon': TooltipWithIcon,
  '/preview/push-card': PushCard,
  '/preview/page-header': ContentHeader,
  '/preview/page-header-no-back': ContentHeaderNoBack,
  '/preview/key-value': KeyValue,
  '/preview/input-legacy': InputLegacy,
  '/preview/key-value-list-striped': KeyValueListStriped,
  '/preview/key-value-list-with-custom-value': KeyValueListWithCustomValue,
  '/preview/key-value-list-with-icon': KeyValueListWithIcon,
  '/preview/key-value-list-without-divider': KeyValueListWithoutDivider,
  '/preview/key-value-list': KeyValueList,
  '/preview/key-value-with-custom-value': KeyValueWithCustomValue,
  '/preview/key-value-with-icon': KeyValueWithIcon,
  '/preview/key-value-with-label-left': KeyValueWithLabelLeft,
  '/preview/link-button-disabled': LinkButtonDisabled,
  '/preview/link-button': LinkButton,
  '/preview/link-button-internal': LinkButtonInternal,
  '/preview/link-button-external': LinkButtonExternal,
  '/preview/link-button-file': LinkButtonFile,
  '/preview/link-button-action': LinkButtonAction,
  '/preview/loading': Loading,
  '/preview/menu-category': MenuCategory,
  '/preview/menu-with-bottom-tabs': MenuWithBottomTabs,
  '/preview/message': Message,
  '/preview/modal-sizes': ModalSizes,
  '/preview/pagination-advanced': PaginationAdvanced,
  '/preview/pagination': Pagination,
  '/preview/slider-error': SliderError,
  '/preview/validation-select': ValidationSelect,
  '/preview/form-validation': FormValidation,
  '/preview/layout-auto': LayoutAuto,
  '/preview/layout-auto-custom': LayoutAutoCustom,
  '/preview/slider-marker': SliderMarker,
  '/preview/slider-trace': SliderTrace,
  '/preview/slider-validation': SliderValidation,
  '/preview/slider': Slider,
  '/preview/tabs-rounded': TabsRounded,
  '/preview/theme-switcher': ThemeSwitcher,
  '/preview/toggle-button-tertiary': ToggleButtonTertiary,
  '/preview/toggle-button-subtle-tertiary': ToggleButtonSubtleTertiary,
  '/preview/toggle-button-primary': ToggleButtonPrimary,
  '/preview/toggle-button-subtle-secondary': ToggleButtonSubtleSecondary,
  '/preview/toggle-button-subtle-primary': ToggleButtonSubtlePrimary,
  '/preview/toggle-button-secondary': ToggleButtonSecondary,
  '/preview/toggle-checked': ToggleChecked,
  '/preview/toggle-custom-label': ToggleCustomLabel,
  '/preview/toggle-indeterminate': ToggleIndeterminate,
  '/preview/upload': Upload,
  '/preview/validation': Validation,
  '/preview/vertical-tabs-with-avatar': VerticalTabsWithAvatar,
  '/preview/vertical-tabs': VerticalTabs,
  '/preview/button-danger-primary': ButtonDangerPrimary,
  '/preview/button-danger-tertiary': ButtonDangerTertiary,
  '/preview/button-danger-secondary': ButtonDangerSecondary,
  '/preview/form-layout-auto': FormLayoutAuto,
  '/preview/form-layout-grid': FormLayoutGrid,
  '/preview/progress-indicator-linear-status': ProgressIndicatorLinearStatus,
  '/preview/progress-indicator-circular-status':
    ProgressIndicatorCircularStatus,
  '/preview/progress-indicator-linear-sizes': ProgressIndicatorLinearSizes,
  '/preview/progress-indicator-circular-sizes': ProgressIndicatorCircularSizes,
  '/preview/progress-indicator-circular': ProgressIndicatorCircular,
  '/preview/progress-indicator': ProgressIndicator,
};

const currentPath = ref(window.location.pathname);
const currentView = computed(() => {
  return (routes as any)[currentPath.value || '/'] || App;
});
</script>

<template>
  <IxApplicationContext>
    <component :is="currentView"></component>
  </IxApplicationContext>
</template>
