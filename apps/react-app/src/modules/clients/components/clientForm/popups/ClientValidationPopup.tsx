import { useIntl } from "react-intl";
import { Modal, StatusBadge } from "@jadwalh-field/ui";
import type { ClientStatus } from "../../../types";
import { useNavigate } from "react-router-dom";

export interface DuplicateClientCard {
  id: string | number;
  name: string;
  email?: string;
  phone?: string;
  status?: ClientStatus;
  profile_url?: string;
}

interface ClientValidationPopupProps {
  isOpen: boolean;
  clients: DuplicateClientCard[];
  onClose: () => void;
  onSaveAnyway: () => void;
  onOpenClient?: (client: DuplicateClientCard) => void;
}

function buildContactLine(client: DuplicateClientCard): string {
  const parts = [client.email, client.phone].filter(Boolean);
  return parts.length ? parts.join(" - ") : "";
}

export function ClientValidationPopup({
  isOpen,
  clients,
  onClose,
  onSaveAnyway,
  onOpenClient,
}: ClientValidationPopupProps) {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();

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
            const contactLine = buildContactLine(client);
            const isClickable = !!onOpenClient || !!client.profile_url;
            const handleOpen = () => {
              if (onOpenClient) {
                navigate(`/clients/${client.id}`);
                return;
              }
              if (client.profile_url) {
                window.open(
                  client.profile_url,
                  "_blank",
                  "noopener,noreferrer",
                );
              }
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
                    { name: client.name },
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111827] truncate">
                      {client.name}
                    </div>
                    {contactLine ? (
                      <div className="text-xs text-[#6B7280] truncate">
                        {contactLine}
                      </div>
                    ) : null}
                  </div>

                  {client.status ? (
                    <StatusBadge
                      status={client.status}
                      label={formatMessage({ id: `clients.${client.status}` })}
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
