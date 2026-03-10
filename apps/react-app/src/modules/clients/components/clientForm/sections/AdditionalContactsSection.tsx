import { useIntl } from 'react-intl'
import { SyncfusionButton } from '@jadwalh-field/ui'
import type { ClientContact } from '../../../types'
import { ContactPreviewCard } from '../../previews/ContactPreviewCard'

interface AdditionalContactsSectionProps {
  contacts: ClientContact[]
  onAdd?: () => void
  onEdit?: (contact: ClientContact) => void
  onDelete?: (contact: ClientContact) => void
  /** Map of contact index -> field errors (message strings) */
  contactErrors?: Map<number, Record<string, string>>
}

export function AdditionalContactsSection({
  contacts,
  onAdd,
  onEdit,
  onDelete,
  contactErrors = new Map(),
}: AdditionalContactsSectionProps) {
  const { formatMessage } = useIntl()

  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h2 className="text-lg font-medium text-[var(--color-text-primary)]">
          {formatMessage({ id: 'addClient.additionalContacts' })}
        </h2>
        {onAdd != null && (
          <SyncfusionButton variant="outline" onClick={onAdd}>
            {formatMessage({ id: 'addClient.addContact' })}
          </SyncfusionButton>
        )}
      </div>

      <p className="px-4 pt-3 text-sm text-[var(--color-text-secondary)]">
        {formatMessage({ id: 'addClient.additionalContactsDescription' })}
      </p>

      {contacts.length === 0 ? (
        <div className="p-4 text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: 'addClient.noAdditionalContacts' })}
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-4">
          {contacts.map((contact, index) => (
            <ContactPreviewCard
              key={contact._localId}
              contact={contact}
              onEdit={onEdit}
              onDelete={onDelete}
              errors={Object.values(contactErrors.get(index) ?? {})}
            />
          ))}
        </div>
      )}
    </div>
  )
}
