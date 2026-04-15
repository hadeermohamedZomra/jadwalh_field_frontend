import { useEffect } from 'react'
import { useIntl } from 'react-intl'
import { Controller, useForm } from 'react-hook-form'
import { ErrorMessage } from '@hookform/error-message'
import { FieldErrorMessage, Modal, SyncfusionInput } from '@jadwalh-field/ui'
import { FORM_REGEX_VALIDATORS } from '@/constants/FormConstants'
import { useCreateLeadSource } from '@/services/client-service'
import type { LeadSourceApi } from '@/services/types'
import {
  MAX_LEAD_SOURCE_LENGTH,
  syncfusionChangeHandler,
} from '../utils/form'

interface CreateLeadSourcePopupProps {
  isOpen: boolean
  onClose: () => void
  onCreated: (source: LeadSourceApi) => void
}

interface CreateLeadSourceFormData {
  name: string
}

function getLeadSourceWithLargestId(
  sources: LeadSourceApi[],
): LeadSourceApi | null {
  if (!Array.isArray(sources) || sources.length === 0) return null
  return sources.reduce((best, current) =>
    current.id > best.id ? current : best,
  )
}

export function CreateLeadSourcePopup({
  isOpen,
  onClose,
  onCreated,
}: CreateLeadSourcePopupProps) {
  const { formatMessage } = useIntl()
  const methods = useForm<CreateLeadSourceFormData>({
    mode: 'onChange',
    defaultValues: { name: '' },
  })

  const {
    control,
    handleSubmit,
    clearErrors,
    reset,
    formState: { errors },
  } = methods

  const createLeadSourceMutation = useCreateLeadSource((source, latestSources) => {
    const newestSource = getLeadSourceWithLargestId(latestSources) ?? source
    onCreated(newestSource)
    reset({ name: '' })
    onClose()
  })

  useEffect(() => {
    if (isOpen) reset({ name: '' })
  }, [isOpen, reset])

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: 'addClient.createLeadSourceTitle' })}
      maxWidth="480px"
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: formatMessage({ id: 'settings.cancel' }),
          },
        },
        {
          click: handleSubmit((data) => createLeadSourceMutation.mutate(data)),
          buttonModel: {
            isPrimary: true,
            content: formatMessage({ id: 'addClient.create' }),
          },
        },
      ]}
    >
      <div>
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
      </div>
    </Modal>
  )
}
