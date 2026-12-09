'use client'

import { Dialog as KitDialog, type DialogProps as KitDialogProps } from '../../components/dialog'
import { useAdminText } from '../components/admin-text'

export type DialogProps = Omit<KitDialogProps, 'labels'>

/**
 * A dialog (the admin UI spec, 4.38) is the kit's (kit/components/dialog.tsx),
 * the one public pages use too, with its words in the admin's language: a
 * native <dialog> opened with showModal, so the page behind is inert, focus
 * stays inside, Escape asks to close it and focus goes back to what opened
 * it. Closing it with unsaved changes in a Form inside asks "Discard your
 * changes?" first, as the one stacked layer.
 */
export function Dialog(props: DialogProps) {
  const { t } = useAdminText()
  const labels = {
    close: t('ui.dialog.close'),
    discardTitle: t('ui.dialog.discardTitle'),
    keepEditing: t('ui.dialog.keepEditing'),
    discard: t('ui.dialog.discard'),
    discardBody: (count: number) => t('ui.dialog.discardBody', { count }),
  }
  return <KitDialog {...props} labels={labels} />
}

/**
 * A Drawer (4.38): a Dialog from the right, full height, 480px (640px for
 * lg), the whole width on a phone, for a quick look and short edits. A
 * long form is a page.
 */
export function Drawer(props: Omit<DialogProps, 'side'>) {
  return <Dialog {...props} side="end" />
}
