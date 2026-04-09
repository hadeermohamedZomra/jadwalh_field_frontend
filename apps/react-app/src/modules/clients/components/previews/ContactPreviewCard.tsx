import { useMemo } from "react";
import { useIntl } from "react-intl";
import { DropdownMenu } from "@jadwalh-field/ui";
import { useGetEnums } from "@/services/global-service";
import type { ClientContact } from "../../types";
import { FiMoreHorizontal, FiUser } from "react-icons/fi";

export interface ContactPreviewCardProps {
  contact: ClientContact;
  onEdit?: (contact: ClientContact) => void;
  onDelete?: (contact: ClientContact) => void;
  /** Validation errors for this contact (shown below the card) */
  errors?: string[];
  className?: string;
}

export function ContactPreviewCard({
  contact,
  onEdit,
  onDelete,
  errors = [],
  className = "",
}: ContactPreviewCardProps) {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const hasActions = !!onEdit || !!onDelete;
  const enums: any = useGetEnums();

  const titleLabel = useMemo(() => {
    if (typeof contact.title !== "number" || contact.title === 0) return "";
    const entries =
      typeof enums?.title_enums === "object" && enums?.title_enums != null
        ? (Object.entries(enums.title_enums) as [string, number][])
        : [];
    const found = entries.find(([, value]) => value === contact.title);
    return found ? found[0] : "";
  }, [enums?.title_enums, contact.title]);

  const displayName = useMemo(() => {
    const parts = [titleLabel, contact.first_name, contact.last_name].filter(
      Boolean,
    );
    return parts.join(" ");
  }, [titleLabel, contact.first_name, contact.last_name]);

  const phoneDisplay =
    [contact.phone_country_code, contact.phone_national_number]
      .filter(Boolean)
      .join(" ") || "-";

  return (
    <div className="flex flex-col gap-1">
      <div
        className={`flex items-center gap-3 px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A] ${errors.length > 0 ? "border-red-300" : ""} ${className}`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <FiUser className="w-4 h-4 text-[var(--color-text-secondary)] shrink-0" />
            <p className="text-[12px] leading-[18px] text-[var(--color-text-secondary)] truncate">
              {displayName || "-"}
            </p>
          </div>
          <p className="text-[14px] font-medium text-[var(--color-text-primary)] truncate mt-1">
            {phoneDisplay}
          </p>
        </div>

        {hasActions && (
          <DropdownMenu
            width={150}
            isRTL={isRTL}
            trigger={
              <button
                type="button"
                className="p-1 hover:bg-gray-100 rounded cursor-pointer mt-0.5"
                aria-label={formatMessage({ id: "addClient.moreActions" })}
              >
                <FiMoreHorizontal
                  size={18}
                  className="text-[var(--color-text-primary)]"
                />
              </button>
            }
          >
            {(close) => (
              <div className="py-1">
                {!!onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(contact);
                      close();
                    }}
                    className="w-full text-start px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-gray-50 cursor-pointer"
                  >
                    {formatMessage({ id: "addClient.edit" })}
                  </button>
                )}
                {!!onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(contact);
                      close();
                    }}
                    className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                  >
                    {formatMessage({ id: "addClient.delete" })}
                  </button>
                )}
              </div>
            )}
          </DropdownMenu>
        )}
      </div>
      {errors.length > 0 && (
        <ul
          className="contact-preview-error list-none p-0 m-0 text-xs text-red-600 flex flex-col gap-0.5"
          role="alert"
        >
          {errors.map((msg, i) => (
            <li key={i} className="flex items-start gap-1">
              <span aria-hidden>•</span>
              <span>{msg}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
