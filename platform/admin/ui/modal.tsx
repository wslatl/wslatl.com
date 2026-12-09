'use client'

import { Modal as KitModal, checkLayer as kitCheckLayer, countOpenDialog, openDialogCount, subscribeOpenDialogs, type ModalProps as KitModalProps } from '../../components/modal'
import { useAdminText } from '../components/admin-text'

/**
 * The admin's Modal is the kit's (kit/components/modal.tsx), the one native
 * dialog that public pages use too, with the Close button named in the
 * admin's language. The layer rule's check and the count of open dialogs,
 * which the Toaster waits on, are the kit's as well.
 */
export { countOpenDialog, openDialogCount, subscribeOpenDialogs }

/** The admin's dialogs, and a RowDrawer's, carry data-admin-modal, so the layer rule counts them all. */
export const checkLayer = (dialog: HTMLDialogElement, layer: 'first' | 'second') => kitCheckLayer(dialog, layer, 'dialog[data-admin-modal][open]')

export type ModalProps = Omit<KitModalProps, 'closeLabel'>

export function Modal({ attributes, ...props }: ModalProps) {
  const { t } = useAdminText()
  return <KitModal closeLabel={t('ui.dialog.close')} {...props} attributes={{ ...attributes, 'data-admin-modal': '' }} />
}
