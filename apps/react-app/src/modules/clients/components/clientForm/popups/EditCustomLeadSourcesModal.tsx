import { useEffect, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import { Controller, useForm } from 'react-hook-form'
import { ErrorMessage } from '@hookform/error-message'
import { HiOutlinePencilSquare, HiOutlineTrash } from 'react-icons/hi2'
import {
  DeleteConfirmationModal,
  FieldErrorMessage,
  Modal,
  SyncfusionInput,
} from '@jadwalh-field/ui'
import { FORM_REGEX_VALIDATORS } from '@/constants/FormConstants'
import {
  useDeleteLeadSource,
  useGetLeadSource,
  useUpdateLeadSource,
} from '@/services/client-service'
import type { LeadSourceApi } from '@/services/types'
import {
  MAX_LEAD_SOURCE_LENGTH,
  syncfusionChangeHandler,
} from '../utils/form'

type View = 'list' | 'edit'

interface EditLeadSourceFormData {
  name: string
}

export interface EditCustomLeadSourcesModalProps {
  isOpen: boolean
  onClose: () => void
  customSources: LeadSourceApi[]
  selectedLeadSourceId: string
  canUpdate: boolean
  canDestroy: boolean
  onDeletedSelectedSource: (id: number) => void
}

export function EditCustomLeadSourcesModal({
  isOpen,
  onClose,
  customSources,
  selectedLeadSourceId,
  canUpdate,
  canDestroy,
  onDeletedSelectedSource,
}: EditCustomLeadSourcesModalProps) {
  const { formatMessage } = useIntl()
  const [view, setView] = useState<View>('list')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null)

  const { data: editingRemote, isFetching: isFetchingSource } = useGetLeadSource(
    editingId,
    isOpen && editingId != null,
  )

  const {
    control,
    handleSubmit,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm<EditLeadSourceFormData>({
    mode: 'onChange',
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (!isOpen) {
      setView('list')
      setEditingId(null)
      setDeleteTargetId(null)
      reset({ name: '' })
    }
  }, [isOpen, reset])

  useEffect(() => {
    if (editingRemote && editingId === editingRemote.id) {
      reset({ name: editingRemote.name })
    }
  }, [editingRemote, editingId, reset])

  const updateMutation = useUpdateLeadSource(() => {
    setView('list')
    setEditingId(null)
    reset({ name: '' })
  })

  const deleteMutation = useDeleteLeadSource(() => {
    if (deleteTargetId != null) {
      if (String(deleteTargetId) === selectedLeadSourceId) {
        onDeletedSelectedSource(deleteTargetId)
      }
    }
    setDeleteTargetId(null)
  })

  const handleEditClick = (source: LeadSourceApi) => {
    setEditingId(source.id)
    reset({ name: source.name })
    setView('edit')
  }

  const handleEditBack = () => {
    setView('list')
    setEditingId(null)
    reset({ name: '' })
  }

  const handleClose = () => {
    onClose()
  }

  if (!isOpen) return null

  const isEditView = view === 'edit'

  const title = isEditView
    ? formatMessage({ id: 'addClient.editLeadSourceTitle' })
    : formatMessage({ id: 'addClient.editCustomLeadSourcesTitle' })

  const buttons = isEditView
    ? [
        {
          click: handleEditBack,
          buttonModel: {
            content: formatMessage({ id: 'settings.cancel' }),
          },
        },
        {
          click: handleSubmit((data) => {
            if (editingId != null) {
              updateMutation.mutate({ id: editingId, dto: { name: data.name.trim() } })
            }
          }),
          buttonModel: {
            isPrimary: true,
            content: formatMessage({ id: 'addClient.update' }),
            disabled: isFetchingSource || updateMutation.isPending,
          },
        },
      ]
    : undefined

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={title}
        maxWidth="480px"
        className="edit-custom-lead-sources-modal"
        buttons={buttons}
      >
        {isEditView ? (
          <div>
            {isFetchingSource ? (
              <div className="flex flex-col gap-2">
                <div className="h-4 w-28 rounded bg-gray-200 animate-pulse" aria-hidden />
                <div className="h-10 w-full rounded bg-gray-200 animate-pulse" aria-hidden />
              </div>
            ) : (
              <>
                <Controller
                  name="name"
                  control={control}
                  rules={{
                    required: formatMessage({ id: 'addClient.validation.leadSourceNameRequired' }),
                    maxLength: {
                      value: MAX_LEAD_SOURCE_LENGTH,
                      message: formatMessage({ id: 'validation.maxLength50' }),
                    },
                    pattern: {
                      value: FORM_REGEX_VALIDATORS.textOnly,
                      message: formatMessage({ id: 'addClient.validation.leadSourceLettersOnly' }),
                    },
                  }}
                  render={({ field }) => (
                    <SyncfusionInput
                      label={formatMessage({ id: 'addClient.leadSourceName' })}
                      placeholder={formatMessage({ id: 'addClient.leadSourceNamePlaceholder' })}
                      value={field.value}
                      change={syncfusionChangeHandler(field.onChange)}
                      focus={() => clearErrors('name')}
                      error={!!errors.name}
                    />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="name"
                  render={({ message }) => <FieldErrorMessage message={message} className="mt-1" />}
                />
              </>
            )}
          </div>
        ) : (
          <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
            {customSources.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                {formatMessage({ id: 'addClient.noCustomLeadSources' })}
              </p>
            ) : (
              customSources.map((source) => (
                <div
                  key={source.id}
                  className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#F3F4F6] px-3 py-2.5"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--color-text-primary)]">
                    {source.name}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {canUpdate && (
                      <NativeClickButton
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-[#374151] hover:bg-[#E5E7EB]"
                        aria-label={formatMessage({ id: 'addClient.edit' })}
                        onClick={() => handleEditClick(source)}
                      >
                        <HiOutlinePencilSquare className="h-5 w-5" />
                      </NativeClickButton>
                    )}
                    {canDestroy && (
                      <NativeClickButton
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-[#374151] hover:bg-[#E5E7EB]"
                        aria-label={formatMessage({ id: 'addClient.delete' })}
                        onClick={() => setDeleteTargetId(source.id)}
                      >
                        <HiOutlineTrash className="h-5 w-5" />
                      </NativeClickButton>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      <DeleteConfirmationModal
        isOpen={deleteTargetId != null}
        title={formatMessage({ id: 'addClient.deleteLeadSourceTitle' })}
        message={formatMessage({ id: 'addClient.deleteLeadSourceMessage' })}
        cancelLabel={formatMessage({ id: 'settings.cancel' })}
        confirmLabel={formatMessage({ id: 'addClient.yes' })}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId != null) {
            deleteMutation.mutate(deleteTargetId)
          }
        }}
      />
    </>
  )
}

/**
 * Button that attaches a native click handler via ref, bypassing
 * Syncfusion's event interception on the DialogComponent.
 */
function NativeClickButton({
  onClick,
  disabled,
  children,
  className,
  'aria-label': ariaLabel,
}: {
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
  className?: string
  'aria-label'?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const onClickRef = useRef(onClick)
  onClickRef.current = onClick

  useEffect(() => {
    const btn = ref.current
    if (!btn) return
    const handler = (e: MouseEvent) => {
      e.stopPropagation()
      e.stopImmediatePropagation()
      onClickRef.current()
    }
    btn.addEventListener('click', handler, true)
    return () => btn.removeEventListener('click', handler, true)
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      className={className}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
