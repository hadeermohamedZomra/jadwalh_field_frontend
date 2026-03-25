import { useIntl } from 'react-intl'
import { FiPlus } from 'react-icons/fi'
import { SyncfusionButton } from '@jadwalh-field/ui'
import type { PropertyAddress } from '../../../types'
import { PropertyAddressPreviewCard } from '../../previews/PropertyAddressPreviewCard'
import { ClientFormSectionHeader } from './ClientFormSectionHeader'

interface PropertyAddressesSectionProps {
  addresses: PropertyAddress[]
  onAdd?: () => void
  onEdit?: (address: PropertyAddress) => void
  onDelete?: (address: PropertyAddress) => void
  /** Map of address index -> field errors (message strings) */
  addressErrors?: Map<number, Record<string, string>>
}

export function PropertyAddressesSection({
  addresses,
  onAdd,
  onEdit,
  onDelete,
  addressErrors = new Map(),
}: PropertyAddressesSectionProps) {
  const { formatMessage } = useIntl()

  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      <ClientFormSectionHeader
        title={formatMessage({ id: 'addClient.propertyAddresses' })}
        description={formatMessage({
          id: 'addClient.propertyAddressesDescription',
        })}
      />

      <div className="flex flex-col gap-[8px] p-6">
        {addresses.length === 0 ? (
          <div className="text-sm text-[var(--color-text-secondary)]">
            {formatMessage({ id: 'addClient.noPropertyAddresses' })}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {addresses.map((address, index) => (
              <PropertyAddressPreviewCard
                key={address._localId}
                address={address}
                onEdit={onEdit}
                onDelete={onDelete}
                errors={Object.values(addressErrors.get(index) ?? {})}
              />
            ))}
          </div>
        )}

        {onAdd != null && (
          <SyncfusionButton
            variant="outline"
            onClick={onAdd}
            className="w-[169px]"
            style={{ height: "34px", minHeight: "34px" }}
          >
            <span className="flex w-full items-center justify-center gap-2">
              <FiPlus className="h-4 w-4 shrink-0" aria-hidden />
              <span className="mt-[2px] leading-none">
                {formatMessage({ id: 'addClient.addAddress' })}
              </span>
            </span>
          </SyncfusionButton>
        )}
      </div>
    </div>
  )
}
