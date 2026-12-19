/**
 * The admin's components a client component may use: none of them reads
 * the server, so an app's own island can import them without taking
 * anything of the server's into the browser.
 *
 *   import { Button, IconButton, Badge } from '@/platform/admin/ui/client'
 *
 * A server page imports everything from '@/platform/admin/ui' instead.
 */
export { Button, buttonVariants, type ButtonProps, type ButtonVariant } from './button'
export { IconButton, type IconButtonProps } from './icon-button'
export { Badge, CountBadge, StatusBadge, type BadgeProps, type CountBadgeProps, type StatusBadgeProps, type StatusSet } from './badge'
export { Icon } from './icon'
export { LoadingRegion, Skeleton, type SkeletonProps } from './skeleton'
export { tones, isTone, type AlertTone, type Tone } from './tone'
export { type, type TypeRole } from './type'
export { pageWidths, space, type PageWidth } from './space'
export { clockTime, exactTime, formatBytes, formatDuration, formatNumber, formatPercent, formatSigned, languageName, longTime, relativeTime, shortDate, shortTime, zoneLabel } from './format'
export { isIconName, uiIcons, type IconName } from '../icons'
export { useAdminAppText, useAdminText, type AppAdminText } from '../components/admin-text'
export { InlineResult, InlineResultSlot, useInlineResult, type InlineResultProps, type InlineResultTone, type InlineResultValue } from './inline-result'

// The form family (the admin UI spec, 4.11 to 4.25 and 4.42): small client
// components that render on the server like any other, so a server page
// writes <Field name="smtp.host" label="Host"><TextInput mono /></Field>.
export { Form, SubmitButton, type FormProps } from './form/form'
export { Field, type FieldProps, type SettingNotes } from './form/field'
export { useFieldControl, useFormApi, useFormValue, type FieldControl, type FormApi } from './form/context'
export { TextInput, type TextInputProps } from './form/text-input'
export { Textarea, type TextareaProps } from './form/textarea'
export { Select, type SelectGroup, type SelectOption, type SelectProps } from './form/select'
export { Switch, type SwitchProps } from './form/switch'
export { AutoSwitch, type AutoSwitchProps } from './form/auto-switch'
export { Checkbox, CheckboxGroup, type CheckboxGroupProps, type CheckboxOption, type CheckboxProps } from './form/checkbox'
export { RadioGroup, type RadioGroupProps, type RadioOption } from './form/radio-group'
export { Combobox, type ComboboxProps } from './form/combobox'
export { DateTimeField, type DateTimeFieldProps } from './form/date-time-field'
export { SecretField, type SecretFieldProps } from './form/secret-field'
export { SecretReveal, type SecretRevealProps } from './form/secret-reveal'
export { CopyField, Code, type CodeProps, type CopyFieldProps } from './form/copy-field'
export { KeyValueEditor, ListEditor, type KeyValueEditorProps, type ListEditorProps } from './form/key-value-editor'
export { StepUpDialog, type StepUpAnswer, type StepUpDialogProps } from './form/step-up-dialog'
export { TestButton, TestResult, TestScope, type TestButtonProps } from './form/test-button'
export { ShowWhen, type ShowWhenProps } from './form/show-when'
export type { Actor, AdminRoute, Applies, ComboOption, FieldSource, FormAnswer, Json, RestartHow, SecretRevealData, SecretState, TestAnswer } from './form/types'

// Acting, and what floats (the admin UI spec, 4.9, 4.28, 4.38 and 4.39):
// a Menu of descriptors, the control that runs a post, the confirm, the
// two dialog layers, toasts, and the looks a server's controls share.
export { ActionButton, type ActionButtonProps } from './action/action-button'
export { ConfirmDialog, type ConfirmDialogProps } from './action/confirm-dialog'
export { adminAddress } from './action/address'
export { useActionRunner, type RunnerOptions } from './action/runner'
export type { ActionAnswer, ActionDescriptor, ChoiceItem, ConfirmSpec, LinkAction, MenuItem, PostAction, Separator } from './action/types'
export { Menu, type MenuProps } from './menu'
export type { MenuTrigger } from './menu-island'
export { Dialog, Drawer, type DialogProps } from './dialog'
export { Toaster, toast, type ToastInput } from './toast'
export { Disclosure, type DisclosureProps } from './disclosure'
export { Kbd, type KbdKey, type KbdProps } from './kbd'
export { chipLink, controlBox, innerInput, innerSelect, menuItem } from './control'
export { revealEvent, revealTarget } from './reveal-target'

// The data family (4.31 to 4.37, 4.40, 4.50 and 4.55): what a browser can
// run of lists, tabs, logs, jobs, diffs and the editor. The server's
// Table, Pagination, TabNav, Timeline, LogList, DiffView, RowDrawer and
// EditorLayout come from '@/platform/admin/ui'.
export { applyList, isDay, isFiltered, keptFields, listHref, pageCount, readListParams, rowMatches, rowPasses } from './data/list'
export type { FilterDef, FilterOption, ListChanges, ListOptions, ListRow, ListState, SearchParamsLike, SortDir } from './data/list'
export { parseView, viewCookie, viewLimit, viewWith, writeView, type ViewPref, type ViewPrefs } from './data/view'
export { Tabs, type TabItem, type TabsProps } from './data/tabs'
export { StepsView, type Step } from './data/steps-view'
export { LogListView, type LogLine, type LogListProps } from './data/log-view'
export { WrapToggle } from './data/log-tools'
export { JobPanel, type JobPanelProps } from './data/job-panel'
export type { JobView } from './data/job-live'
export { changedLineLimit, diffLines, diffWords, foldLines, mergeText, splitLines, splitRows, type Decision, type Diff, type DiffLine, type Segment } from './data/diff'
export { DiffResolve, type DiffResolveProps } from './data/diff-resolve'
export { UnsavedDraftOffer, useUnsavedDraft, type UnsavedDraft, type UnsavedDraftOptions } from './data/unsaved-draft'
export { afterSave, defaultPrefix, forget, keep, keepUnder, keptToOffer, needsResolve, newDraftId, readKept, textAfterSave, unsavedKey } from './data/unsaved'
export type { Kept, Offer } from './data/unsaved'
export { EditorFrame, EditorSaveBadge, useEditor, useLivePreview, type SaveState, type SaveStateProps } from './data/editor-frame'
export { PaginationView, pagesToShow } from './data/pagination-view'

// Pieces for an editor of long text and the images and files around it (the admin UI spec, 4.45, 4.49 and 4.52).
export { IssueList, type IssueListProps } from './issue-list'
export { errorCount, safeHelpHref, sortIssues, warningCount, type Issue } from './issue-count'
export { FileDrop, type FileDropProps } from './form/file-drop'
export { acceptList, fileProblem, type FileProblem } from './form/file-check'
export { ReviewQueue, type ReviewItem, type ReviewQueueProps, type ReviewResult } from './review-queue'
export { altMax, altMin, altValid, isThumbnail, safeHref } from './review-rules'
