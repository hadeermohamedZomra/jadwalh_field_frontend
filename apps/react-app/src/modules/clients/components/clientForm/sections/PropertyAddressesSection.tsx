import { useIntl } from 'react-intl'
import { SyncfusionButton } from '@jadwalh-field/ui'
import type { PropertyAddress } from '../../../types'
import { PropertyAddressPreviewCard } from '../../previews/PropertyAddressPreviewCard'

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
      <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h2 className="text-lg font-medium text-[var(--color-text-primary)]">
          {formatMessage({ id: 'addClient.propertyAddresses' })}
        </h2>
        {onAdd != null && (
          <SyncfusionButton variant="outline" onClick={onAdd}>
            {formatMessage({ id: 'addClient.addAddress' })}
          </SyncfusionButton>
        )}
      </div>

      <p className="px-4 pt-3 text-sm text-[var(--color-text-secondary)]">
        {formatMessage({ id: 'addClient.propertyAddressesDescription' })}
      </p>

      {addresses.length === 0 ? (
        <div className="p-4 text-sm text-[var(--color-text-secondary)]">
          {formatMessage({ id: 'addClient.noPropertyAddresses' })}
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-4">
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
    </div>
  )
}
