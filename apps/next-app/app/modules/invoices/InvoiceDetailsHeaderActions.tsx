'use client'

import { useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, MoreHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { DropdownMenu } from '@jadwalh-field/ui'
import { useLang } from '@/app/contexts/LangContext'
import {
  INVOICE_DETAIL_ACTION_KEY,
  buildInvoicePdfUrl,
  useDeleteInvoice,
  useInvoiceDetailAction,
  useSendInvoice,
} from '@/app/services/invoice-service'
import {
  getInvoiceDetailActionGroup,
  invoiceDetailActionLabelKey,
  resolveInvoiceDetailActionGroup,
  type InvoiceDetailActionId,
} from './invoice-detail-actions'
import type { InvoiceDetail } from './invoice-detail-types'

function MenuRow({
  label,
  onClick,
  disabled,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {label}
    </button>
  )
}

export interface InvoiceDetailsHeaderActionsProps {
  invoice: InvoiceDetail
  tenant: string
  isRTL: boolean
  path: (route: string) => string
}

export function InvoiceDetailsHeaderActions({
  invoice,
  tenant,
  isRTL,
  path,
}: InvoiceDetailsHeaderActionsProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { lang } = useLang()

  const actionGroup = useMemo(
    () => getInvoiceDetailActionGroup(resolveInvoiceDetailActionGroup(invoice.status_value)),
    [invoice.status_value],
  )

  const invalidateDetail = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: ['invoices', 'detail', tenant, invoice.uuid],
    })
  }, [queryClient, tenant, invoice.uuid])

  const sendMutation = useSendInvoice(tenant, invoice.uuid)
  const actionMutation = useInvoiceDetailAction(tenant, invoice.uuid)
  const deleteMutation = useDeleteInvoice(tenant, invoice.uuid)

  const isActionPending =
    sendMutation.isPending ||
    actionMutation.isPending ||
    deleteMutation.isPending

  const handleAction = useCallback(
    (actionId: InvoiceDetailActionId) => {
      switch (actionId) {
        case 'send_invoice':
          sendMutation.mutate(undefined, {
            onSuccess: () => {
              toast.success(t('invoices.details.sendInvoiceSuccess'))
              invalidateDetail()
            },
          })
          break
        case 'collect_payment':
          actionMutation.mutate(INVOICE_DETAIL_ACTION_KEY.CollectPayment, {
            onSuccess: () => {
              toast.success(t('invoices.details.collectPaymentSuccess'))
              invalidateDetail()
            },
          })
          break
        case 'cancel_invoice':
          if (!window.confirm(t('invoices.details.cancelConfirm'))) return
          actionMutation.mutate(INVOICE_DETAIL_ACTION_KEY.CancelInvoice, {
            onSuccess: () => {
              toast.success(t('invoices.details.cancelInvoiceSuccess'))
              invalidateDetail()
            },
          })
          break
        case 'delete':
          if (!window.confirm(t('invoices.details.deleteConfirm'))) return
          deleteMutation.mutate(undefined, {
            onSuccess: () => {
              toast.success(t('invoices.details.deleteSuccess'))
              router.push(path('/clienthub/invoices'))
            },
          })
          break
        case 'download_pdf': {
          const url = buildInvoicePdfUrl(tenant, invoice.uuid, lang)
          window.open(url, '_blank', 'noopener,noreferrer')
          break
        }
        case 'edit':
        case 'create_similar':
          toast.info(t('invoices.details.notAvailable'))
          break
      }
    },
    [
      sendMutation,
      actionMutation,
      deleteMutation,
      invalidateDetail,
      router,
      path,
      t,
      tenant,
      invoice.uuid,
      lang,
    ],
  )

  const moreTrigger = (
    <button
      type="button"
      className="flex h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
    >
      <MoreHorizontal size={16} strokeWidth={1.8} className="shrink-0" />
      <span className="whitespace-nowrap">{t('invoices.details.more')}</span>
      <ChevronDown size={16} strokeWidth={1.8} className="shrink-0 opacity-70" />
    </button>
  )

  return (
    <div className="flex shrink-0 items-center gap-2">
      {actionGroup.moreActions.length > 0 ? (
        <DropdownMenu
          isRTL={isRTL}
          width={220}
          align="right"
          trigger={moreTrigger}
        >
          {(close) => (
            <div className="py-1">
              {actionGroup.moreActions.map((actionId) => (
                <MenuRow
                  key={actionId}
                  label={t(invoiceDetailActionLabelKey[actionId])}
                  disabled={isActionPending}
                  onClick={() => {
                    handleAction(actionId)
                    close()
                  }}
                />
              ))}
            </div>
          )}
        </DropdownMenu>
      ) : null}

      {actionGroup.primaryAction != null ? (
        <button
          type="button"
          disabled={isActionPending}
          onClick={() => handleAction(actionGroup.primaryAction!)}
          className="h-[38px] cursor-pointer whitespace-nowrap rounded-lg border-none bg-black px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t(invoiceDetailActionLabelKey[actionGroup.primaryAction])}
        </button>
      ) : null}
    </div>
  )
}
