import { useIntl } from "react-intl";
import { Modal, StatusBadge } from "@jadwalh-field/ui";
import { clientBadgeStatus } from "../../../utils/clientListMapper";

export interface DuplicateClientCard {
  id: string | number;
  first_name: string;
  last_name: string;
  email?: string;
  company_name?: string;
  phone_country_code?: string;
  phone_national_number?: string;
  /** Prefer `status_key`; some responses use `statusKey` or send the key as a string. */
  status_key?: number | string;
  statusKey?: number | string;
  /** API display label (localized); not a StatusBadge slug. */
  status_value: string;
  profile_url?: string;
}

interface ClientValidationPopupProps {
  isOpen: boolean;
  clients: DuplicateClientCard[];
  onClose: () => void;
  onSaveAnyway: () => void;
}

export function ClientValidationPopup({
  isOpen,
  clients,
  onClose,
  onSaveAnyway,
}: ClientValidationPopupProps) {
  const { formatMessage } = useIntl();

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "addClient.duplicatePopupTitle" })}
      maxWidth="520px"
      closeButtonLabel={formatMessage({ id: "addClient.modalClose" })}
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: formatMessage({ id: "addClient.duplicateCancel" }),
          },
        },
        {
          click: onSaveAnyway,
          buttonModel: {
            isPrimary: true,
            content: formatMessage({ id: "addClient.duplicateSaveAnyway" }),
          },
        },
      ]}
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-[#6B7280]">
          {formatMessage({ id: "addClient.duplicatePopupDescription" })}
        </p>

        <ul className="flex flex-col gap-2">
          {clients.map((client) => {
            const badgeStatus = clientBadgeStatus(
              client.status_key,
              client.status_value,
            );
            const statusLabel =
              typeof client.status_value === "string" &&
              client.status_value.trim().length > 0
                ? client.status_value.trim()
                : undefined;
            /** `pending` (lead) maps to `clients.lead` in messages, not `clients.pending`. */
            const statusMessageId =
              badgeStatus === "pending"
                ? "clients.pending"
                : (`clients.${badgeStatus}` as const);

            const handleOpen = () => {
              window.open(
                `/clients/${client.id}`,
                "_blank",
                "noopener,noreferrer",
              );
              return;
            };

            return (
              <li key={client.id}>
                <button
                  type="button"
                  onClick={handleOpen}
                  className="
                      w-full text-left border border-[#E5E7EB] rounded-lg
                      px-3 py-2 flex items-center justify-between gap-3
                      cursor-pointer hover:bg-[#F9FAFB]
                    "
                  aria-label={formatMessage(
                    { id: "addClient.duplicateClientCardLabel" },
                    { name: client.first_name + " " + client.last_name },
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111827] truncate">
                      {client.first_name} {client.last_name}
                    </div>

                    <div className="text-xs text-[#6B7280] truncate">
                      {client.company_name &&
                      client.phone_country_code &&
                      client.phone_national_number
                        ? `${client.company_name} - ${client.phone_country_code}${client.phone_national_number}`
                        : client.company_name ||
                          `${client.phone_country_code}${client.phone_national_number}`}
                    </div>
                  </div>

                  <StatusBadge
                    status={badgeStatus}
                    label={
                      statusLabel ?? formatMessage({ id: statusMessageId })
                    }
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
