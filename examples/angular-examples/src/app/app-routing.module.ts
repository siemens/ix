/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import AboutAndLegal from '../preview-examples/about-and-legal';
import AboutAndLegalLegacy from '../preview-examples/about-and-legal-legacy';
import ActionCard from '../preview-examples/action-card';
import AddIcons from '../preview-examples/add-icons';
import AgGrid from '../preview-examples/aggrid';
import AgGridStriped from '../preview-examples/aggrid-striped';
import ApplicationExample from '../preview-examples/application';
import ApplicationAdvancedExample from '../preview-examples/application-advanced';
import ApplicationAppSwitchExample from '../preview-examples/application-app-switch';
import ApplicationBreakpointExample from '../preview-examples/application-breakpoints';
import ApplicationHeaderExample from '../preview-examples/application-header';
import Avatar from '../preview-examples/avatar';
import Badge from '../preview-examples/badge';
import BadgeCounter from '../preview-examples/badge-counter';
import BadgeDot from '../preview-examples/badge-dot';
import BadgeLabel from '../preview-examples/badge-label';
import BadgeStatusIcon from '../preview-examples/badge-status-icon';
import AvatarImage from '../preview-examples/avatar-image';
import AvatarInitials from '../preview-examples/avatar-initials';
import Blind from '../preview-examples/blind';
import BlindHeaderActions from '../preview-examples/blind-header-actions';
import BlindVariants from '../preview-examples/blind-variants';
import Breadcrumb from '../preview-examples/breadcrumb';
import BreadcrumbNextItems from '../preview-examples/breadcrumb-next-items';
import BreadcrumbTruncate from '../preview-examples/breadcrumb-truncate';
import ButtonTertiary from '../preview-examples/button-tertiary';
import ButtonSubtlePrimary from '../preview-examples/button-subtle-primary';
import ButtonSubtleTertiary from '../preview-examples/button-subtle-tertiary';
import ButtonSubtleSecondary from '../preview-examples/button-subtle-secondary';
import ButtonGroup from '../preview-examples/button-group';
import ButtonLoading from '../preview-examples/button-loading';
import ButtonSecondary from '../preview-examples/button-secondary';
import ButtonTextIcon from '../preview-examples/button-text-icon';
import ButtonWithIcon from '../preview-examples/button-with-icon';
import ButtonWithLink from '../preview-examples/button-with-link';
import Buttons from '../preview-examples/buttons';
import ButtonDangerPrimary from '../preview-examples/button-danger-primary';
import ButtonDangerSecondary from '../preview-examples/button-danger-secondary';
import ButtonDangerTertiary from '../preview-examples/button-danger-tertiary';
import Card from '../preview-examples/card';
import CardList from '../preview-examples/card-list';
import CategoryFilter from '../preview-examples/category-filter';
import CategoryFilterSuggestions from '../preview-examples/category-filter-suggestions';
import Chat from '../preview-examples/chat';
import ChatAiMessage from '../preview-examples/chat-ai-message';
import ChatInput from '../preview-examples/chat-input';
import ChatUserMessage from '../preview-examples/chat-user-message';
import Checkbox from '../preview-examples/checkbox';
import CheckboxIndeterminate from '../preview-examples/checkbox-indeterminate';
import Chip from '../preview-examples/chip';
import ContentExample from '../preview-examples/content';
import ContentHeader from '../preview-examples/content-header';
import ContentHeaderNoBack from '../preview-examples/content-header-no-back';
import ContentHeaderTextOverflow from '../preview-examples/content-header-text-overflow';
import ContentHeaderWithSlot from '../preview-examples/content-header-with-slot';
import CustomField from '../preview-examples/custom-field';
import CustomFieldValidation from '../preview-examples/custom-field-validation';
import DateDropdown from '../preview-examples/date-dropdown';
import DateDropdownPresets from '../preview-examples/date-dropdown-presets';
import DateDropdownDisplayFormat from '../preview-examples/date-dropdown-display-format';
import DateDropdownRequireConfirmation from '../preview-examples/date-dropdown-require-confirmation';
import DateRange from '../preview-examples/date-range';
import DatetimeRange from '../preview-examples/datetime-range';
import DateInput from '../preview-examples/date-input';
import DateInputDisabled from '../preview-examples/date-input-disabled';
import DateInputLabel from '../preview-examples/date-input-label';
import DateInputReadonly from '../preview-examples/date-input-readonly';
import DateInputDisplayFormat from '../preview-examples/date-input-display-format';
import DateInputRequireConfirmation from '../preview-examples/date-input-require-confirmation';
import DateInputValidation from '../preview-examples/date-input-validation';
import DateInputWithSlots from '../preview-examples/date-input-with-slots';
import DatePickerRequireConfirmation from '../preview-examples/date-picker-require-confirmation';
import Datepicker from '../preview-examples/datepicker';
import DatepickerLocale from '../preview-examples/datepicker-locale';
import DatepickerRange from '../preview-examples/datepicker-range';
import Datetimepicker from '../preview-examples/datetimepicker';
import DatetimepickerLocale from '../preview-examples/datetimepicker-locale';
import DatetimeInput from '../preview-examples/datetime-input';
import DatetimeInputDisabled from '../preview-examples/datetime-input-disabled';
import DatetimeInputLabel from '../preview-examples/datetime-input-label';
import DatetimeInputMinMaxDate from '../preview-examples/datetime-input-min-max-date';
import DatetimeInputReadonly from '../preview-examples/datetime-input-readonly';
import DatetimeInputDisplayFormat from '../preview-examples/datetime-input-display-format';
import DatetimeInputRequireConfirmation from '../preview-examples/datetime-input-require-confirmation';
import DatetimeInputValidation from '../preview-examples/datetime-input-validation';
import DatetimeInputWithSlots from '../preview-examples/datetime-input-with-slots';
import DatetimePickerRequireConfirmation from '../preview-examples/datetime-picker-require-confirmation';
import Divider from '../preview-examples/divider';
import Dropdown from '../preview-examples/dropdown';
import DropdownButton from '../preview-examples/dropdown-button';
import DropdownButtonIcon from '../preview-examples/dropdown-button-icon';
import DropdownIcon from '../preview-examples/dropdown-icon';
import DropdownQuickActions from '../preview-examples/dropdown-quick-actions';
import DropdownRovingTabindex from '../preview-examples/dropdown-roving-tabindex';
import DropdownSubmenu from '../preview-examples/dropdown-submenu';
import Echarts from '../preview-examples/echarts';
import EchartsBarHorizontalStacked from '../preview-examples/echarts-bar-horizontal-stacked';
import EchartsBarSimple from '../preview-examples/echarts-bar-simple';
import EchartsCircle from '../preview-examples/echarts-circle';
import EchartsEmptyState from '../preview-examples/echarts-empty-state';
import EchartsGauge from '../preview-examples/echarts-gauge';
import EchartsLineAdvanced from '../preview-examples/echarts-line-advanced';
import EchartsLineMultipleYAxis from '../preview-examples/echarts-line-multiple-y-axis';
import EchartsLineSimple from '../preview-examples/echarts-line-simple';
import EchartsPie from '../preview-examples/echarts-pie';
import EchartsProgressArc from '../preview-examples/echarts-progress-arc';
import EchartsProgressCircle from '../preview-examples/echarts-progress-circle';
import EchartsSpecial3d from '../preview-examples/echarts-special-3d';
import EchartsSpecialToolbox from '../preview-examples/echarts-special-toolbox';
import EchartsSpecialZoom from '../preview-examples/echarts-special-zoom';
import EmptyState from '../preview-examples/empty-state';
import EmptyStateCompact from '../preview-examples/empty-state-compact';
import EmptyStateCompactBreak from '../preview-examples/empty-state-compact-break';
import InfoPage from '../preview-examples/info-page';
import InfoPageIllustration from '../preview-examples/info-page-illustration';
import InlineNotification from '../preview-examples/inline-notification';
import InlineNotificationVariants from '../preview-examples/inline-notification-variants';
import InlineNotificationSizes from '../preview-examples/inline-notification-sizes';
import InlineNotificationActions from '../preview-examples/inline-notification-actions';
import InlineNotificationDismissible from '../preview-examples/inline-notification-dismissible';
import InlineNotificationCustomMessage from '../preview-examples/inline-notification-custom-message';
import EventList from '../preview-examples/event-list';
import EventListCompact from '../preview-examples/event-list-compact';
import EventListCustomItemHeight from '../preview-examples/event-list-custom-item-height';
import EventListFilled from '../preview-examples/event-list-filled';
import EventListSelected from '../preview-examples/event-list-selected';
import ExpandingSearch from '../preview-examples/expanding-search';
import FlipTile from '../preview-examples/flip-tile';
import FormCheckbox from '../preview-examples/form-checkbox';
import FormCheckboxDisabled from '../preview-examples/form-checkbox-disabled';
import FormCheckboxGroup from '../preview-examples/form-checkbox-group';
import FormCheckboxGroupIndeterminate from '../preview-examples/form-checkbox-group-indeterminate';
import FormCheckboxValidation from '../preview-examples/form-checkbox-validation';
import FormLayoutAuto from '../preview-examples/form-layout-auto';
import FormLayoutGrid from '../preview-examples/form-layout-grid';
import FormValidation from '../preview-examples/form-validation';
import GenericListActionOnHover from '../preview-examples/generic-list-action-on-hover';
import GenericListAdditionalOptions from '../preview-examples/generic-list-additional-options';
import GenericListBasic from '../preview-examples/generic-list-basic';
import GenericListCustomContent from '../preview-examples/generic-list-custom-content';
import GenericListDraggable from '../preview-examples/generic-list-draggable';
import GenericListNotificationIcon from '../preview-examples/generic-list-notification-icon';
import GenericListUsers from '../preview-examples/generic-list-users';
import GenericListVariants from '../preview-examples/generic-list-variants';
import Grid from '../preview-examples/grid';
import GridPadding from '../preview-examples/grid-padding';
import GridSize from '../preview-examples/grid-size';
import Group from '../preview-examples/group';
import GroupContextMenu from '../preview-examples/group-context-menu';
import GroupCustomEntry from '../preview-examples/group-custom-entry';
import GroupHeaderSuppressed from '../preview-examples/group-header-suppressed';
import HtmlTable from '../preview-examples/html-table';
import HtmlTableStriped from '../preview-examples/html-table-striped';
import IconToggleButtonTertiary from '../preview-examples/icon-toggle-button-tertiary';
import IconToggleButtonSubtleTertiary from '../preview-examples/icon-toggle-button-subtle-tertiary';
import IconToggleButtonSecondary from '../preview-examples/icon-toggle-button-secondary';
import IconToggleButtonSubtleSecondary from '../preview-examples/icon-toggle-button-subtle-secondary';
import IconToggleButtonSubtlePrimary from '../preview-examples/icon-toggle-button-subtle-primary';
import Input from '../preview-examples/input';
import InputDisabled from '../preview-examples/input-disabled';
import InputFormValidation from '../preview-examples/input-form-validation';
import InputLabel from '../preview-examples/input-label';
import InputLegacy from '../preview-examples/input-legacy';
import InputLegacyDisabled from '../preview-examples/input-legacy-disabled';
import InputLegacyReadonly from '../preview-examples/input-legacy-readonly';
import InputPattern from '../preview-examples/input-pattern';
import InputReadonly from '../preview-examples/input-readonly';
import InputTypes from '../preview-examples/input-types';
import InputValidation from '../preview-examples/input-validation';
import InputWithSlots from '../preview-examples/input-with-slots';
import KeyValue from '../preview-examples/key-value';
import KeyValueList from '../preview-examples/key-value-list';
import KeyValueListStriped from '../preview-examples/key-value-list-striped';
import KeyValueListWithCustomValue from '../preview-examples/key-value-list-with-custom-value';
import KeyValueListWithIcon from '../preview-examples/key-value-list-with-icon';
import KeyValueListWithoutDivider from '../preview-examples/key-value-list-without-divider';
import KeyValueWithCustomValue from '../preview-examples/key-value-with-custom-value';
import KeyValueWithIcon from '../preview-examples/key-value-with-icon';
import KeyValueWithLabelLeft from '../preview-examples/key-value-with-label-left';
import Kpi from '../preview-examples/kpi';
import LayoutAuto from '../preview-examples/layout-auto';
import LayoutAutoCustom from '../preview-examples/layout-auto-custom';
import LinkButton from '../preview-examples/link-button';
import LinkButtonDisabled from '../preview-examples/link-button-disabled';
import LinkButtonInternal from '../preview-examples/link-button-internal';
import LinkButtonExternal from '../preview-examples/link-button-external';
import LinkButtonFile from '../preview-examples/link-button-file';
import LinkButtonAction from '../preview-examples/link-button-action';
import Loading from '../preview-examples/loading';
import MenuCategory from '../preview-examples/menu-category';
import MenuWithBottomTabs from '../preview-examples/menu-with-bottom-tabs';
import Message from '../preview-examples/message';
import MessageBar from '../preview-examples/message-bar';
import MessageBarRemoval from '../preview-examples/message-bar-removal';
import ModalByInstance from '../preview-examples/modal-by-instance';
import ModalClose from '../preview-examples/modal-close';
import ModalByInstanceContent from '../preview-examples/modal-by-instance-content';
import ModalByTemplate from '../preview-examples/modal-by-template';
import ModalFormIxButtonSubmit from '../preview-examples/modal-form-ix-button-submit';
import ModalNonBlocking from '../preview-examples/modal-non-blocking';
import ModalSizes from '../preview-examples/modal-sizes';
import NumberInput from '../preview-examples/number-input';
import NumberInputDisabled from '../preview-examples/number-input-disabled';
import NumberInputLabel from '../preview-examples/number-input-label';
import NumberInputReadonly from '../preview-examples/number-input-readonly';
import NumberInputStepperButton from '../preview-examples/number-input-stepper-button';
import NumberInputValidation from '../preview-examples/number-input-validation';
import NumberInputWithSlots from '../preview-examples/number-input-with-slots';
import Pagination from '../preview-examples/pagination';
import PaginationAdvanced from '../preview-examples/pagination-advanced';
import Pane from '../preview-examples/pane';
import PaneLayout from '../preview-examples/pane-layout';
import Pill from '../preview-examples/pill';
import PillVariants from '../preview-examples/pill-variants';
import Popover from '../preview-examples/popover';
import PopoverNews from '../preview-examples/popover-news';
import TooltipWithIcon from '../preview-examples/tooltip-with-icon';
import ProgressIndicator from '../preview-examples/progress-indicator';
import ProgressIndicatorCircular from '../preview-examples/progress-indicator-circular';
import ProgressIndicatorCircularSizes from '../preview-examples/progress-indicator-circular-sizes';
import ProgressIndicatorCircularStatus from '../preview-examples/progress-indicator-circular-status';
import ProgressIndicatorLinearSizes from '../preview-examples/progress-indicator-linear-sizes';
import ProgressIndicatorLinearStatus from '../preview-examples/progress-indicator-linear-status';
import PushCard from '../preview-examples/push-card';
import Radio from '../preview-examples/radio';
import Radiobutton from '../preview-examples/radio-button';
import RadioDisabled from '../preview-examples/radio-disabled';
import RadioGroup from '../preview-examples/radio-group';
import RadioValidation from '../preview-examples/radio-validation';
import RangeField from '../preview-examples/range-field';
import Select from '../preview-examples/select';
import SelectEditable from '../preview-examples/select-editable';
import SelectMultiple from '../preview-examples/select-multiple';
import SelectNgModel from '../preview-examples/select-ng-model';
import SelectValidation from '../preview-examples/select-validation';
import Settings from '../preview-examples/settings';
import SettingsLegacy from '../preview-examples/settings-legacy';
import Slider from '../preview-examples/slider';
import SliderError from '../preview-examples/slider-error';
import SliderMarker from '../preview-examples/slider-marker';
import SliderTrace from '../preview-examples/slider-trace';
import SliderValidation from '../preview-examples/slider-validation';
import Spinner from '../preview-examples/spinner';
import SpinnerLarge from '../preview-examples/spinner-large';
import SplitButton from '../preview-examples/split-button';
import SplitButtonIcons from '../preview-examples/split-button-icons';
import Tabs from '../preview-examples/tabs';
import TabsOverflow from '../preview-examples/tabs-overflow';
import TabsRounded from '../preview-examples/tabs-rounded';
import Textarea from '../preview-examples/textarea';
import TextareaDisabled from '../preview-examples/textarea-disabled';
import TextareaLegacy from '../preview-examples/textarea-legacy';
import TextareaLegacyDisabled from '../preview-examples/textarea-legacy-disabled';
import TextareaLegacyReadonly from '../preview-examples/textarea-legacy-readonly';
import TextareaReadonly from '../preview-examples/textarea-readonly';
import TextareaRowsCols from '../preview-examples/textarea-rows-cols';
import TextareaValidation from '../preview-examples/textarea-validation';
import ThemeService from '../preview-examples/theme-switcher';
import Tile from '../preview-examples/tile';
import TimeInput from '../preview-examples/time-input';
import TimeRange from '../preview-examples/time-range';
import Timepicker from '../preview-examples/timepicker';
import TimepickerMinMaxTime from '../preview-examples/timepicker-min-max-time';
import Toast from '../preview-examples/toast';
import ToastCustom from '../preview-examples/toast-custom';
import ToastPosition from '../preview-examples/toast-position';
import ToastUpdate from '../preview-examples/toast-update';
import Toggle from '../preview-examples/toggle';
import ToggleButtonPrimary from '../preview-examples/toggle-button-primary';
import ToggleButtonTertiary from '../preview-examples/toggle-button-tertiary';
import ToggleButtonSubtleTertiary from '../preview-examples/toggle-button-subtle-tertiary';
import ToggleButtonSecondary from '../preview-examples/toggle-button-secondary';
import ToggleButtonSubtleSecondary from '../preview-examples/toggle-button-subtle-secondary';
import ToggleButtonSubtlePrimary from '../preview-examples/toggle-button-subtle-primary';
import ToggleChecked from '../preview-examples/toggle-checked';
import ToggleCustomLabel from '../preview-examples/toggle-custom-label';
import ToggleDisabled from '../preview-examples/toggle-disabled';
import ToggleIndeterminate from '../preview-examples/toggle-indeterminate';
import ToggleNgModel from '../preview-examples/toggle-ng-model';
import Tooltip from '../preview-examples/tooltip';
import Tree from '../preview-examples/tree';
import TreeCustom from '../preview-examples/tree-custom';
import Upload from '../preview-examples/upload';
import Validation from '../preview-examples/validation';
import ValidationSelect from '../preview-examples/validation-select';
import VerticalTabs from '../preview-examples/vertical-tabs';
import VerticalTabsWithAvatar from '../preview-examples/vertical-tabs-with-avatar';
import Workflow from '../preview-examples/workflow';
import WorkflowVertical from '../preview-examples/workflow-vertical';

const routes: Routes = [
  {
    path: 'preview',
    children: [
      {
        path: 'about-and-legal',
        component: AboutAndLegal,
      },
      {
        path: 'about-and-legal-legacy',
        component: AboutAndLegalLegacy,
      },
      {
        path: 'action-card',
        component: ActionCard,
      },
      {
        path: 'add-icons',
        component: AddIcons,
      },
      {
        path: 'application',
        component: ApplicationExample,
      },
      {
        path: 'application-advanced',
        component: ApplicationAdvancedExample,
      },
      {
        path: 'application-breakpoints',
        component: ApplicationBreakpointExample,
      },
      {
        path: 'application-app-switch',
        component: ApplicationAppSwitchExample,
      },
      {
        path: 'application-header',
        component: ApplicationHeaderExample,
      },
      {
        path: 'content',
        component: ContentExample,
      },
      {
        path: 'custom-field',
        component: CustomField,
      },
      {
        path: 'custom-field-validation',
        component: CustomFieldValidation,
      },
      {
        path: 'buttons',
        component: Buttons,
      },
      {
        path: 'button-group',
        component: ButtonGroup,
      },
      {
        path: 'aggrid',
        component: AgGrid,
      },
      {
        path: 'aggrid-striped',
        component: AgGridStriped,
      },
      {
        path: 'avatar-image',
        component: AvatarImage,
      },
      {
        path: 'avatar-initials',
        component: AvatarInitials,
      },
      {
        path: 'avatar',
        component: Avatar,
      },
      {
        path: 'badge',
        component: Badge,
      },
      {
        path: 'badge-counter',
        component: BadgeCounter,
      },
      {
        path: 'badge-dot',
        component: BadgeDot,
      },
      {
        path: 'badge-label',
        component: BadgeLabel,
      },
      {
        path: 'badge-status-icon',
        component: BadgeStatusIcon,
      },
      {
        path: 'blind-header-actions',
        component: BlindHeaderActions,
      },
      {
        path: 'blind-variants',
        component: BlindVariants,
      },
      {
        path: 'blind',
        component: Blind,
      },
      {
        path: 'breadcrumb-next-items',
        component: BreadcrumbNextItems,
      },
      {
        path: 'breadcrumb-truncate',
        component: BreadcrumbTruncate,
      },
      {
        path: 'breadcrumb',
        component: Breadcrumb,
      },
      {
        path: 'button-tertiary',
        component: ButtonTertiary,
      },
      {
        path: 'button-subtle-tertiary',
        component: ButtonSubtleTertiary,
      },
      {
        path: 'button-subtle-secondary',
        component: ButtonSubtleSecondary,
      },
      {
        path: 'button-subtle-primary',
        component: ButtonSubtlePrimary,
      },
      {
        path: 'button-loading',
        component: ButtonLoading,
      },
      {
        path: 'button-secondary',
        component: ButtonSecondary,
      },
      {
        path: 'button-text-icon',
        component: ButtonTextIcon,
      },
      {
        path: 'button-with-icon',
        component: ButtonWithIcon,
      },
      {
        path: 'button-with-link',
        component: ButtonWithLink,
      },
      {
        path: 'button-danger-primary',
        component: ButtonDangerPrimary,
      },
      {
        path: 'button-danger-secondary',
        component: ButtonDangerSecondary,
      },
      {
        path: 'button-danger-tertiary',
        component: ButtonDangerTertiary,
      },
      { path: 'card', component: Card },
      {
        path: 'card-list',
        component: CardList,
      },
      {
        path: 'category-filter-suggestions',
        component: CategoryFilterSuggestions,
      },
      {
        path: 'category-filter',
        component: CategoryFilter,
      },
      {
        path: 'chat',
        component: Chat,
      },
      {
        path: 'chat-ai-message',
        component: ChatAiMessage,
      },
      {
        path: 'chat-input',
        component: ChatInput,
      },
      {
        path: 'chat-user-message',
        component: ChatUserMessage,
      },
      {
        path: 'checkbox-indeterminate',
        component: CheckboxIndeterminate,
      },
      {
        path: 'checkbox',
        component: Checkbox,
      },
      {
        path: 'form-checkbox',
        component: FormCheckbox,
      },
      {
        path: 'form-checkbox-disabled',
        component: FormCheckboxDisabled,
      },
      {
        path: 'form-checkbox-validation',
        component: FormCheckboxValidation,
      },
      {
        path: 'form-checkbox-group',
        component: FormCheckboxGroup,
      },
      {
        path: 'form-checkbox-group-indeterminate',
        component: FormCheckboxGroupIndeterminate,
      },
      {
        path: 'chip',
        component: Chip,
      },
      {
        path: 'date-dropdown',
        component: DateDropdown,
      },
      {
        path: 'date-dropdown-presets',
        component: DateDropdownPresets,
      },
      {
        path: 'date-dropdown-display-format',
        component: DateDropdownDisplayFormat,
      },
      {
        path: 'date-dropdown-require-confirmation',
        component: DateDropdownRequireConfirmation,
      },
      {
        path: 'date-range',
        component: DateRange,
      },
      {
        path: 'datetime-range',
        component: DatetimeRange,
      },
      {
        path: 'date-input',
        component: DateInput,
      },
      {
        path: 'date-input-disabled',
        component: DateInputDisabled,
      },
      {
        path: 'date-input-label',
        component: DateInputLabel,
      },
      {
        path: 'date-input-readonly',
        component: DateInputReadonly,
      },
      {
        path: 'date-input-display-format',
        component: DateInputDisplayFormat,
      },
      {
        path: 'date-input-require-confirmation',
        component: DateInputRequireConfirmation,
      },
      {
        path: 'date-input-validation',
        component: DateInputValidation,
      },
      {
        path: 'date-input-with-slots',
        component: DateInputWithSlots,
      },
      {
        path: 'date-picker-require-confirmation',
        component: DatePickerRequireConfirmation,
      },
      {
        path: 'datepicker',
        component: Datepicker,
      },
      {
        path: 'content-header-no-back',
        component: ContentHeaderNoBack,
      },
      {
        path: 'content-header',
        component: ContentHeader,
      },
      {
        path: 'content-header-text-overflow',
        component: ContentHeaderTextOverflow,
      },
      {
        path: 'content-header-with-slot',
        component: ContentHeaderWithSlot,
      },
      {
        path: 'datepicker-locale',
        component: DatepickerLocale,
      },
      {
        path: 'datetimepicker-locale',
        component: DatetimepickerLocale,
      },
      {
        path: 'datepicker-range',
        component: DatepickerRange,
      },
      {
        path: 'datepicker',
        component: Datepicker,
      },
      {
        path: 'datetimepicker',
        component: Datetimepicker,
      },
      {
        path: 'datetime-input',
        component: DatetimeInput,
      },
      {
        path: 'datetime-input-disabled',
        component: DatetimeInputDisabled,
      },
      {
        path: 'datetime-input-label',
        component: DatetimeInputLabel,
      },
      {
        path: 'datetime-input-min-max-date',
        component: DatetimeInputMinMaxDate,
      },
      {
        path: 'datetime-input-readonly',
        component: DatetimeInputReadonly,
      },
      {
        path: 'datetime-input-display-format',
        component: DatetimeInputDisplayFormat,
      },
      {
        path: 'datetime-input-require-confirmation',
        component: DatetimeInputRequireConfirmation,
      },
      {
        path: 'datetime-input-validation',
        component: DatetimeInputValidation,
      },
      {
        path: 'datetime-input-with-slots',
        component: DatetimeInputWithSlots,
      },
      {
        path: 'datetime-picker-require-confirmation',
        component: DatetimePickerRequireConfirmation,
      },
      {
        path: 'divider',
        component: Divider,
      },
      {
        path: 'dropdown-button-icon',
        component: DropdownButtonIcon,
      },
      {
        path: 'dropdown-button',
        component: DropdownButton,
      },
      {
        path: 'dropdown-icon',
        component: DropdownIcon,
      },
      {
        path: 'dropdown-quick-actions',
        component: DropdownQuickActions,
      },
      {
        path: 'dropdown-roving-tabindex',
        component: DropdownRovingTabindex,
      },
      {
        path: 'dropdown-submenu',
        component: DropdownSubmenu,
      },
      {
        path: 'dropdown',
        component: Dropdown,
      },
      {
        path: 'echarts',
        component: Echarts,
      },
      {
        path: 'echarts-special-3d',
        component: EchartsSpecial3d,
      },
      { path: 'echarts-bar-simple', component: EchartsBarSimple },
      {
        path: 'echarts-bar-horizontal-stacked',
        component: EchartsBarHorizontalStacked,
      },
      { path: 'echarts-circle', component: EchartsCircle },
      { path: 'echarts-empty-state', component: EchartsEmptyState },
      { path: 'echarts-gauge', component: EchartsGauge },
      {
        path: 'echarts-line-multiple-y-axis',
        component: EchartsLineMultipleYAxis,
      },
      { path: 'echarts-line-advanced', component: EchartsLineAdvanced },
      { path: 'echarts-line-simple', component: EchartsLineSimple },
      { path: 'echarts-toolbox', component: EchartsSpecialToolbox },
      { path: 'echarts-pie', component: EchartsPie },
      { path: 'echarts-progress-arc', component: EchartsProgressArc },
      { path: 'echarts-progress-circle', component: EchartsProgressCircle },
      { path: 'echarts-zoom', component: EchartsSpecialZoom },
      {
        path: 'empty-state-compact-break',
        component: EmptyStateCompactBreak,
      },
      {
        path: 'empty-state-compact',
        component: EmptyStateCompact,
      },
      {
        path: 'empty-state',
        component: EmptyState,
      },
      {
        path: 'info-page',
        component: InfoPage,
      },
      {
        path: 'info-page-illustration',
        component: InfoPageIllustration,
      },
      {
        path: 'inline-notification',
        component: InlineNotification,
      },
      {
        path: 'inline-notification-variants',
        component: InlineNotificationVariants,
      },
      {
        path: 'inline-notification-sizes',
        component: InlineNotificationSizes,
      },
      {
        path: 'inline-notification-actions',
        component: InlineNotificationActions,
      },
      {
        path: 'inline-notification-dismissible',
        component: InlineNotificationDismissible,
      },
      {
        path: 'inline-notification-custom-message',
        component: InlineNotificationCustomMessage,
      },
      {
        path: 'event-list',
        component: EventList,
      },
      {
        path: 'event-list-compact',
        component: EventListCompact,
      },
      {
        path: 'event-list-custom-item-height',
        component: EventListCustomItemHeight,
      },
      {
        path: 'event-list-filled',
        component: EventListFilled,
      },
      {
        path: 'event-list-selected',
        component: EventListSelected,
      },
      {
        path: 'expanding-search',
        component: ExpandingSearch,
      },
      {
        path: 'flip-tile',
        component: FlipTile,
      },
      {
        path: 'generic-list-action-on-hover',
        component: GenericListActionOnHover,
      },
      {
        path: 'generic-list-additional-options',
        component: GenericListAdditionalOptions,
      },
      {
        path: 'generic-list-basic',
        component: GenericListBasic,
      },
      {
        path: 'generic-list-custom-content',
        component: GenericListCustomContent,
      },
      {
        path: 'generic-list-draggable',
        component: GenericListDraggable,
      },
      {
        path: 'generic-list-notification-icon',
        component: GenericListNotificationIcon,
      },
      {
        path: 'generic-list-users',
        component: GenericListUsers,
      },
      {
        path: 'generic-list-variants',
        component: GenericListVariants,
      },
      {
        path: 'grid-padding',
        component: GridPadding,
      },
      {
        path: 'grid-size',
        component: GridSize,
      },
      {
        path: 'grid',
        component: Grid,
      },
      {
        path: 'group-context-menu',
        component: GroupContextMenu,
      },
      {
        path: 'group-custom-entry',
        component: GroupCustomEntry,
      },
      {
        path: 'group-header-suppressed',
        component: GroupHeaderSuppressed,
      },
      {
        path: 'group',
        component: Group,
      },
      {
        path: 'html-table',
        component: HtmlTable,
      },
      {
        path: 'html-table-striped',
        component: HtmlTableStriped,
      },
      {
        path: 'icon-toggle-button-tertiary',
        component: IconToggleButtonTertiary,
      },
      {
        path: 'icon-toggle-button-subtle-tertiary',
        component: IconToggleButtonSubtleTertiary,
      },
      {
        path: 'icon-toggle-button-subtle-secondary',
        component: IconToggleButtonSubtleSecondary,
      },
      {
        path: 'icon-toggle-button-subtle-primary',
        component: IconToggleButtonSubtlePrimary,
      },
      {
        path: 'icon-toggle-button-secondary',
        component: IconToggleButtonSecondary,
      },
      {
        path: 'input-legacy-disabled',
        component: InputLegacyDisabled,
      },
      {
        path: 'input-legacy-readonly',
        component: InputLegacyReadonly,
      },
      {
        path: 'input-legacy',
        component: InputLegacy,
      },
      {
        path: 'key-value-list-striped',
        component: KeyValueListStriped,
      },
      {
        path: 'key-value-list-with-custom-value',
        component: KeyValueListWithCustomValue,
      },
      {
        path: 'key-value-list-with-icon',
        component: KeyValueListWithIcon,
      },
      {
        path: 'key-value-list-without-divider',
        component: KeyValueListWithoutDivider,
      },
      {
        path: 'key-value-list',
        component: KeyValueList,
      },
      {
        path: 'key-value-with-custom-value',
        component: KeyValueWithCustomValue,
      },
      {
        path: 'key-value-with-icon',
        component: KeyValueWithIcon,
      },
      {
        path: 'key-value-with-label-left',
        component: KeyValueWithLabelLeft,
      },
      {
        path: 'key-value',
        component: KeyValue,
      },
      {
        path: 'kpi',
        component: Kpi,
      },
      {
        path: 'link-button-disabled',
        component: LinkButtonDisabled,
      },
      {
        path: 'link-button',
        component: LinkButton,
      },
      {
        path: 'link-button-internal',
        component: LinkButtonInternal,
      },
      {
        path: 'link-button-external',
        component: LinkButtonExternal,
      },
      {
        path: 'link-button-file',
        component: LinkButtonFile,
      },
      {
        path: 'link-button-action',
        component: LinkButtonAction,
      },
      {
        path: 'loading',
        component: Loading,
      },
      {
        path: 'menu-category',
        component: MenuCategory,
      },
      {
        path: 'menu-with-bottom-tabs',
        component: MenuWithBottomTabs,
      },
      {
        path: 'message',
        component: Message,
      },
      {
        path: 'message-bar',
        component: MessageBar,
      },
      {
        path: 'message-bar-removal',
        component: MessageBarRemoval,
      },
      {
        path: 'modal-by-instance-content',
        component: ModalByInstanceContent,
      },
      {
        path: 'modal-by-instance',
        component: ModalByInstance,
      },
      {
        path: 'modal',
        component: ModalByInstance,
      },
      {
        path: 'modal-close',
        component: ModalClose,
      },
      {
        path: 'modal-by-template',
        component: ModalByTemplate,
      },
      {
        path: 'modal-form-ix-button-submit',
        component: ModalFormIxButtonSubmit,
      },
      {
        path: 'modal-sizes',
        component: ModalSizes,
      },
      {
        path: 'modal-non-blocking',
        component: ModalNonBlocking,
      },
      {
        path: 'pagination-advanced',
        component: PaginationAdvanced,
      },
      {
        path: 'pagination',
        component: Pagination,
      },
      { path: 'pane', component: Pane },
      { path: 'pane-layout', component: PaneLayout },
      { path: 'pill', component: Pill },
      { path: 'pill-variants', component: PillVariants },
      { path: 'popover', component: Popover },
      { path: 'popover-news', component: PopoverNews },
      { path: 'radio-button', component: Radiobutton },
      { path: 'radio', component: Radio },
      { path: 'radio-disabled', component: RadioDisabled },
      { path: 'radio-group', component: RadioGroup },
      { path: 'radio-validation', component: RadioValidation },
      { path: 'range-field', component: RangeField },
      { path: 'select-editable', component: SelectEditable },
      { path: 'select-multiple', component: SelectMultiple },
      { path: 'select-ng-model', component: SelectNgModel },
      { path: 'select-validation', component: SelectValidation },
      { path: 'select', component: Select },
      { path: 'settings', component: Settings },
      { path: 'settings-legacy', component: SettingsLegacy },
      { path: 'spinner', component: Spinner },
      { path: 'spinner-large', component: SpinnerLarge },
      { path: 'split-button-icons', component: SplitButtonIcons },
      { path: 'split-button', component: SplitButton },
      { path: 'tabs', component: Tabs },
      { path: 'tabs-overflow', component: TabsOverflow },
      { path: 'tabs-rounded', component: TabsRounded },
      { path: 'textarea-legacy', component: TextareaLegacy },
      { path: 'textarea-legacy-disabled', component: TextareaLegacyDisabled },
      { path: 'textarea-legacy-readonly', component: TextareaLegacyReadonly },
      { path: 'textarea', component: Textarea },
      { path: 'textarea-disabled', component: TextareaDisabled },
      { path: 'textarea-disabled', component: TextareaReadonly },
      { path: 'textarea-rows-cols', component: TextareaRowsCols },
      { path: 'textarea-validation', component: TextareaValidation },
      { path: 'input', component: Input },
      { path: 'input-disabled', component: InputDisabled },
      { path: 'input-label', component: InputLabel },
      { path: 'input-pattern', component: InputPattern },
      { path: 'input-readonly', component: InputReadonly },
      { path: 'input-types', component: InputTypes },
      { path: 'input-validation', component: InputValidation },
      { path: 'input-with-slots', component: InputWithSlots },
      { path: 'theme-switcher', component: ThemeService },
      { path: 'tile', component: Tile },
      { path: 'time-input', component: TimeInput },
      { path: 'time-range', component: TimeRange },
      { path: 'timepicker', component: Timepicker },
      { path: 'timepicker-min-max-time', component: TimepickerMinMaxTime },
      { path: 'toggle-button-primary', component: ToggleButtonPrimary },
      { path: 'toggle-button-secondary', component: ToggleButtonSecondary },
      {
        path: 'pill',
        component: Pill,
      },
      { path: 'pill-variants', component: PillVariants },
      {
        path: 'push-card',
        component: PushCard,
      },
      {
        path: 'select-editable',
        component: SelectEditable,
      },
      {
        path: 'select-multiple',
        component: SelectMultiple,
      },
      {
        path: 'select-ng-model',
        component: SelectNgModel,
      },
      {
        path: 'select',
        component: Select,
      },
      {
        path: 'settings',
        component: Settings,
      },
      {
        path: 'slider-error',
        component: SliderError,
      },
      {
        path: 'slider-marker',
        component: SliderMarker,
      },
      {
        path: 'slider-trace',
        component: SliderTrace,
      },
      {
        path: 'slider-validation',
        component: SliderValidation,
      },
      {
        path: 'slider',
        component: Slider,
      },
      {
        path: 'spinner-large',
        component: SpinnerLarge,
      },
      {
        path: 'spinner',
        component: Spinner,
      },
      {
        path: 'split-button-icons',
        component: SplitButtonIcons,
      },
      {
        path: 'split-button',
        component: SplitButton,
      },
      {
        path: 'tabs-rounded',
        component: TabsRounded,
      },
      {
        path: 'tabs-overflow',
        component: TabsOverflow,
      },
      {
        path: 'tabs',
        component: Tabs,
      },
      {
        path: 'theme-switcher',
        component: ThemeService,
      },
      {
        path: 'tile',
        component: Tile,
      },
      {
        path: 'timepicker',
        component: Timepicker,
      },
      {
        path: 'toast-custom',
        component: ToastCustom,
      },
      {
        path: 'toast-position',
        component: ToastPosition,
      },
      {
        path: 'toast-update',
        component: ToastUpdate,
      },
      {
        path: 'toast',
        component: Toast,
      },
      {
        path: 'toggle-button-tertiary',
        component: ToggleButtonTertiary,
      },
      {
        path: 'toggle-button-subtle-tertiary',
        component: ToggleButtonSubtleTertiary,
      },
      { path: 'toggle-disabled', component: ToggleDisabled },
      { path: 'toggle-custom-label', component: ToggleCustomLabel },
      { path: 'toggle-ng-model', component: ToggleNgModel },
      { path: 'toggle', component: Toggle },
      { path: 'upload', component: Upload },
      { path: 'vertical-tabs-with-avatar', component: VerticalTabsWithAvatar },
      { path: 'vertical-tabs', component: VerticalTabs },
      { path: 'validation', component: Validation },
      { path: 'workflow', component: Workflow },
      { path: 'workflow-vertical', component: WorkflowVertical },
      { path: 'number-input', component: NumberInput },
      { path: 'number-input-disabled', component: NumberInputDisabled },
      { path: 'number-input-label', component: NumberInputLabel },
      { path: 'number-input-readonly', component: NumberInputReadonly },
      {
        path: 'number-input-stepper-button',
        component: NumberInputStepperButton,
      },
      { path: 'number-input-validation', component: NumberInputValidation },
      { path: 'number-input-with-slots', component: NumberInputWithSlots },
      { path: 'tooltip', component: Tooltip },
      { path: 'tooltip-with-icon', component: TooltipWithIcon },
      { path: 'modal-by-instance', component: ModalByInstance },
      { path: 'modal', component: ModalByInstance },
      { path: 'push-card', component: PushCard },
      { path: 'action-card', component: ActionCard },
      { path: 'card', component: Card },
      { path: 'card-list', component: CardList },
      { path: 'empty-state', component: EmptyState },
      { path: 'empty-state-compact', component: EmptyStateCompact },
      { path: 'empty-state-compact-break', component: EmptyStateCompactBreak },
      { path: 'info-page', component: InfoPage },
      { path: 'info-page-illustration', component: InfoPageIllustration },
      { path: 'key-value', component: KeyValue },
      {
        path: 'toggle-button-subtle-secondary',
        component: ToggleButtonSubtleSecondary,
      },
      {
        path: 'toggle-button-subtle-primary',
        component: ToggleButtonSubtlePrimary,
      },
      {
        path: 'toggle-button-secondary',
        component: ToggleButtonSecondary,
      },
      {
        path: 'toggle-checked',
        component: ToggleChecked,
      },
      {
        path: 'toggle-custom-label',
        component: ToggleCustomLabel,
      },
      {
        path: 'toggle-disabled',
        component: ToggleDisabled,
      },
      {
        path: 'toggle-indeterminate',
        component: ToggleIndeterminate,
      },
      {
        path: 'toggle-ng-model',
        component: ToggleNgModel,
      },
      {
        path: 'toggle',
        component: Toggle,
      },
      {
        path: 'tooltip',
        component: Tooltip,
      },
      {
        path: 'tree-custom',
        component: TreeCustom,
      },
      {
        path: 'tree',
        component: Tree,
      },
      {
        path: 'upload',
        component: Upload,
      },
      {
        path: 'validation',
        component: Validation,
      },
      {
        path: 'vertical-tabs-with-avatar',
        component: VerticalTabsWithAvatar,
      },
      {
        path: 'vertical-tabs',
        component: VerticalTabs,
      },
      {
        path: 'workflow-vertical',
        component: WorkflowVertical,
      },
      {
        path: 'workflow',
        component: Workflow,
      },
      { path: 'key-value-list-with-icon', component: KeyValueListWithIcon },
      { path: 'key-value-list-striped', component: KeyValueListStriped },
      { path: 'menu-category', component: MenuCategory },
      { path: 'slider', component: Slider },
      { path: 'slider-trace', component: SliderTrace },
      { path: 'slider-marker', component: SliderMarker },
      { path: 'slider-error', component: SliderError },
      { path: 'slider-validation', component: SliderValidation },
      { path: 'grid', component: Grid },
      { path: 'grid-size', component: GridSize },
      { path: 'grid-padding', component: GridPadding },
      { path: 'modal-sizes', component: ModalSizes },
      { path: 'modal-non-blocking', component: ModalNonBlocking },
      { path: 'validation-select', component: ValidationSelect },
      { path: 'input-form-validation', component: InputFormValidation },
      { path: 'form-validation', component: FormValidation },
      { path: 'layout-auto', component: LayoutAuto },
      { path: 'layout-auto-custom', component: LayoutAutoCustom },
      { path: 'form-layout-auto', component: FormLayoutAuto },
      { path: 'form-layout-grid', component: FormLayoutGrid },
      { path: 'progress-indicator', component: ProgressIndicator },
      {
        path: 'progress-indicator-linear-sizes',
        component: ProgressIndicatorLinearSizes,
      },
      {
        path: 'progress-indicator-linear-status',
        component: ProgressIndicatorLinearStatus,
      },
      {
        path: 'progress-indicator-circular-sizes',
        component: ProgressIndicatorCircularSizes,
      },
      {
        path: 'progress-indicator-circular-status',
        component: ProgressIndicatorCircularStatus,
      },
      {
        path: 'progress-indicator-circular',
        component: ProgressIndicatorCircular,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
