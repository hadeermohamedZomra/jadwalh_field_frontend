import { useIntl } from "react-intl";
import { HiOutlineUser, HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import { SidePanel } from "@jadwalh-field/ui";
import type { Contact } from "../types";

interface ContactCardProps {
    contact: Contact;
}

function ContactCard({ contact }: ContactCardProps) {
    return (
        <div className="flex items-center gap-3 px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <HiOutlineUser className="w-4 h-4 text-[#6B7280]" />
                    <p className="text-sm text-[#6B7280]">{contact.name}</p>
                </div>
                <p className="text-sm font-medium text-[#111827] mt-0.5">
                    {contact.phone}
                </p>
            </div>
            <button
                type="button"
                className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer shrink-0"
                aria-label="More options"
            >
                <HiOutlineEllipsisHorizontal className="w-5 h-5" />
            </button>
        </div>
    );
}

interface ContactsPanelProps {
    contacts: Contact[];
    onAdd?: () => void;
}

export function ContactsPanel({ contacts, onAdd }: ContactsPanelProps) {
    const intl = useIntl();

    return (
        <SidePanel
            title={intl.formatMessage({ id: "client.details.contacts" })}
            addLabel={intl.formatMessage({ id: "client.details.add" })}
            onAdd={onAdd}
        >
            {contacts.map((contact) => (
                <ContactCard key={contact.id} contact={contact} />
            ))}
        </SidePanel>
    );
}
