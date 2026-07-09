import { useIntl } from "react-intl";
import { DropdownMenu, SyncfusionButton } from "@jadwalh-field/ui";
import {
  wrapPlaceholder,
  type EmailTemplateVariableGroup,
} from "../emailTemplateVariables";

export interface InsertVariableDropdownProps {
  activeLang: "en" | "ar";
  groups: EmailTemplateVariableGroup[];
  onSelect: (placeholder: string) => void;
  disabled?: boolean;
}

export function InsertVariableDropdown({
  activeLang,
  groups,
  onSelect,
  disabled = false,
}: InsertVariableDropdownProps) {
  const intl = useIntl();
  const isRTL = activeLang === "ar";

  return (
    <>
      <style>{`
        .email-template-insert-variable-btn .e-btn {
          border: 1px solid #D1D5DB !important;
          background: #ffffff !important;
          color: #4F46E5 !important;
          border-radius: 8px;
          height: 38px;
          padding: 5px 14px;
          font-size: 14px;
          font-weight: 500;
        }
        .email-template-insert-variable-btn .e-btn:hover:not(:disabled) {
          background: #F9FAFB !important;
        }
        .email-template-insert-variable-btn .e-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
      <DropdownMenu
        isRTL={isRTL}
        align={isRTL ? "left" : "right"}
        width={240}
        wrapperClassName={disabled ? "pointer-events-none opacity-50" : ""}
        className="email-template-variable-dropdown border border-[#E5E7EB] py-1 shadow-lg"
        preferOpenAbove
        maxHeight={480}
        trigger={
          // Prevent mousedown from stealing focus so the editor keeps its caret.
          <span onMouseDown={(event) => event.preventDefault()}>
            <SyncfusionButton
              type="button"
              variant="outline"
              disabled={disabled}
              className="email-template-insert-variable-btn"
            >
              {intl.formatMessage({
                id: "settings.emailsTextMessages.insertVariable",
              })}
            </SyncfusionButton>
          </span>
        }
      >
        {(close) => (
          <div className="py-1" onMouseDown={(event) => event.preventDefault()}>
            {groups.map((group) => (
              <div key={group.categoryEn}>
                <div
                  className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]"
                  aria-hidden
                >
                  {isRTL ? group.categoryAr : group.categoryEn}
                </div>
                {group.items.map((item) => (
                  <button
                    key={item.placeholder}
                    type="button"
                    className="block w-full px-3 py-2 text-start text-sm text-[#111827] transition-colors hover:bg-[#F3F4F6]"
                    onClick={() => {
                      onSelect(wrapPlaceholder(item.placeholder));
                      close();
                    }}
                  >
                    {isRTL ? item.labelAr : item.labelEn}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </DropdownMenu>
    </>
  );
}
