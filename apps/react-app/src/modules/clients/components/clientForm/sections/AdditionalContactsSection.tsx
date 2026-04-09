import { useIntl } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { SyncfusionButton } from "@jadwalh-field/ui";
import type { ClientContact } from "../../../types";
import { ContactPreviewCard } from "../../previews/ContactPreviewCard";

interface AdditionalContactsSectionProps {
  contacts: ClientContact[];
  onAdd?: () => void;
  onEdit?: (contact: ClientContact) => void;
  onDelete?: (contact: ClientContact) => void;
  /** Map of contact index -> field errors (message strings) */
  contactErrors?: Map<number, Record<string, string>>;
}

export function AdditionalContactsSection({
  contacts,
  onAdd,
  onEdit,
  onDelete,
  contactErrors = new Map(),
}: AdditionalContactsSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div className="w-full rounded-lg border-[0.5px] border-[#3C3C434A] bg-[var(--color-bg-input)]">
      <div className="flex items-center rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] px-4 py-3">
        <h2 className="text-[14px] font-medium leading-5 text-[#000000]">
          {formatMessage({ id: "addClient.additionalContacts" })}
        </h2>
      </div>

      <div className="flex flex-col gap-5 p-4">
        <div className="flex flex-col gap-[8px]">
          <p className="text-sm text-[var(--color-text-secondary)]">
            {formatMessage({ id: "addClient.additionalContactsDescription" })}
          </p>

          {onAdd != null && (
            <SyncfusionButton
              variant="outline"
              onClick={onAdd}
              className="w-[134px]"
              style={{ height: "34px", minHeight: "34px" }}
            >
              <span className="flex w-full items-center justify-center gap-2">
                <FiPlus className="h-4 w-4 shrink-0" aria-hidden />
                <span className="mt-[2px] leading-none">
                  {formatMessage({ id: "addClient.addContact" })}
                </span>
              </span>
            </SyncfusionButton>
          )}
        </div>

        {contacts.length > 0 && (
          <div className="flex flex-col gap-5">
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
    </div>
  );
}
