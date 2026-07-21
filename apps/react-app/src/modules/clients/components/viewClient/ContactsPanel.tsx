import { useState } from "react";
import { useIntl } from "react-intl";
import {
  HiOutlineUser,
  HiOutlineEllipsisHorizontal,
  HiOutlinePencilSquare,
  HiOutlineXCircle,
} from "react-icons/hi2";
import { SidePanel, DropdownMenu, Modal } from "@jadwalh-field/ui";
import type { Contact } from "../../types";
import { IoCopyOutline } from "react-icons/io5";
import { MdWhatsapp } from "react-icons/md";
import { toast } from "react-toastify";

interface ContactCardProps {
  contact: Contact;
  onEdit?: (contact: Contact) => void;
  onDelete?: (id: string) => void;
}

function ContactCard({ contact, onEdit, onDelete }: ContactCardProps) {
  const intl = useIntl();
  const isRtl = intl.locale === "ar";
  const displayPhone =
    isRtl && contact.phone.startsWith("+")
      ? contact.phone.slice(1) + "+"
      : contact.phone;
  const showActions = onEdit != null || onDelete != null;

  console.log("contact", contact);

  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2">
          <HiOutlineUser className="w-4 h-4 text-[#6B7280] shrink-0" />
          <p className="text-sm text-[#6B7280] min-w-0 truncate">
            {[contact.title, contact.name].filter(Boolean).join(" ")}
          </p>
        </div>

        {contact.phone &&
          contact.phone !== "" &&
          !contact.phone.includes("null") && (
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-[#111827]">
                {displayPhone}
              </p>
              <IoCopyOutline
                onClick={() => {
                  navigator.clipboard.writeText(displayPhone ?? "");
                  toast.success(
                    intl.formatMessage({
                      id: "client.details.copiedToClipboard",
                    }),
                  );
                }}
                className="w-[14px] h-[14px] text-[#6B7280] cursor-pointer shrink-0"
              />
              <MdWhatsapp
                onClick={() =>
                  window.open(
                    `https://wa.me/${displayPhone.replace(/\D/g, "")}`,
                    "_blank",
                  )
                }
                className="w-[14px] h-[14px] text-[#6B7280] cursor-pointer shrink-0"
              />
            </div>
          )}
        {contact.email && (
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-[#111827] min-w-0 truncate">
              {contact.email}
            </p>
            <IoCopyOutline
              onClick={() => {
                navigator.clipboard.writeText(contact.email ?? "");
                toast.success(
                  intl.formatMessage({
                    id: "client.details.copiedToClipboard",
                  }),
                );
              }}
              className="w-[14px] h-[14px] text-[#6B7280] cursor-pointer shrink-0"
            />
          </div>
        )}
      </div>
      {showActions && (
        <DropdownMenu
          width={148}
          trigger={
            <button
              type="button"
              className="p-1 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer shrink-0"
              aria-label="More options"
            >
              <HiOutlineEllipsisHorizontal className="w-5 h-5" />
            </button>
          }
        >
          {(close) => (
            <>
              {onEdit != null && (
                <button
                  type="button"
                  onClick={() => {
                    onEdit(contact);
                    close();
                  }}
                  className="flex w-full items-center justify-start gap-2 px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                >
                  <HiOutlinePencilSquare
                    className="h-4 w-4 shrink-0 text-[#374151]"
                    aria-hidden
                  />
                  {intl.formatMessage({ id: "client.details.notes.edit" })}
                </button>
              )}
              {onDelete != null && (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(contact.id);
                    close();
                  }}
                  className="flex w-full items-center justify-start gap-2 px-3 py-1.5 text-sm text-[#374151] bg-transparent border-none cursor-pointer hover:bg-gray-50"
                >
                  <HiOutlineXCircle
                    className="h-4 w-4 shrink-0 text-[#374151]"
                    aria-hidden
                  />
                  {intl.formatMessage({ id: "client.details.notes.delete" })}
                </button>
              )}
            </>
          )}
        </DropdownMenu>
      )}
    </div>
  );
}

interface ContactsPanelProps {
  contacts: Contact[];
  onAdd?: () => void;
  onEdit?: (contact: Contact) => void;
  onDelete?: (id: string) => void;
}

export function ContactsPanel({
  contacts,
  onAdd,
  onEdit,
  onDelete,
}: ContactsPanelProps) {
  const intl = useIntl();
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const handleDeleteConfirm = () => {
    if (!pendingDeleteId) return;
    onDelete?.(pendingDeleteId);
    setPendingDeleteId(null);
  };

  return (
    <>
      <SidePanel
        title={intl.formatMessage({ id: "client.details.contacts" })}
        addLabel={intl.formatMessage({ id: "client.details.add" })}
        onAdd={onAdd}
        showPlusIcon={true}
      >
        <div className="flex flex-col gap-2 overflow-y-auto max-h-[400px]">
          {contacts.length === 0 ? (
            <p className="text-sm text-[#374151] text-center py-2">
              {intl.formatMessage({ id: "property.details.noContacts" })}
            </p>
          ) : (
            contacts.map((contact) => (
              <ContactCard
                key={contact.id}
                contact={contact}
                onEdit={onEdit}
                onDelete={(id) => setPendingDeleteId(id)}
              />
            ))
          )}
        </div>
      </SidePanel>

      {pendingDeleteId && (
        <Modal
          isOpen={!!pendingDeleteId}
          onClose={() => setPendingDeleteId(null)}
          maxWidth="400px"
          buttons={[
            {
              click: () => setPendingDeleteId(null),
              buttonModel: {
                content: intl.formatMessage({
                  id: "client.details.notes.deleteNo",
                }),
              },
            },
            {
              click: handleDeleteConfirm,
              buttonModel: {
                isPrimary: true,
                content: intl.formatMessage({
                  id: "client.details.notes.deleteYes",
                }),
              },
            },
          ]}
          title={intl.formatMessage({ id: "addClient.deleteContactNote" })}
        >
          <p className="text-sm text-label">
            {intl.formatMessage({ id: "addClient.deleteContactConfirm" })}
          </p>
        </Modal>
      )}
    </>
  );
}
