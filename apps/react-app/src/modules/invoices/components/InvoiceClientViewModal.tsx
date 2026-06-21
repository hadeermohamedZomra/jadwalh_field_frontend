import { FormattedMessage, useIntl } from "react-intl";
import { Link } from "react-router-dom";
import { Modal, SyncfusionSwitch } from "@jadwalh-field/ui";
import type { ClientViewVisibility } from "../clientHubVisibility";

export type { ClientViewVisibility, ClientViewVisibilityKey } from "../clientHubVisibility";

const CLIENT_VIEW_KEYS: {
  key: keyof ClientViewVisibility;
  labelId: string;
}[] = [
  { key: "quantities", labelId: "invoices.detail.clientViewQuantities" },
  { key: "unitPrices", labelId: "invoices.detail.clientViewUnitPrices" },
  { key: "lineTotals", labelId: "invoices.detail.clientViewLineTotals" },
  { key: "accountBalance", labelId: "invoices.detail.clientViewAccountBalance" },
  { key: "lateStamp", labelId: "invoices.detail.clientViewLateStamp" },
];

export type InvoiceClientViewModalVariant = "edit" | "view";

export function InvoiceClientViewModal({
  isOpen,
  onClose,
  visibility,
  onToggle,
  variant = "edit",
}: {
  isOpen: boolean;
  onClose: () => void;
  visibility: ClientViewVisibility;
  /** Required when `variant` is `"edit"` (switches). Omitted in `"view"` mode. */
  onToggle?: (key: keyof ClientViewVisibility) => void;
  /** `edit` = toggles (invoice form). `view` = read-only labels (invoice detail). */
  variant?: InvoiceClientViewModalVariant;
}) {
  const intl = useIntl();
  const isView = variant === "view";
  const activeLabel = intl.formatMessage({
    id: "invoices.detail.clientViewLabelActive",
  });
  const inactiveLabel = intl.formatMessage({
    id: "invoices.detail.clientViewLabelInactive",
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="440px"
      title={intl.formatMessage({ id: "invoices.detail.clientViewSettings" })}
      closeButtonLabel={intl.formatMessage({ id: "cancel" })}
      contentClassName="pt-0"
    >
      <div className="flex flex-col gap-0">
        <ul className="m-0 list-none space-y-0 p-0">
          {CLIENT_VIEW_KEYS.map(({ key, labelId }) => (
            <li
              key={key}
              className="flex min-h-11 items-center justify-between gap-4  py-3.5 touch-manipulation"
            >
              <span className="text-sm font-medium text-[var(--color-text-primary)]">
                {intl.formatMessage({ id: labelId })}
              </span>
              {isView ? (
                <span
                  className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${
                    visibility[key]
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {visibility[key] ? activeLabel : inactiveLabel}
                </span>
              ) : (
                <span dir="ltr" className="inline-flex shrink-0 items-center">
                  <SyncfusionSwitch
                    id={`client-view-switch-${key}`}
                    checked={visibility[key]}
                    change={() => onToggle?.(key)}
                  />
                </span>
              )}
            </li>
          ))}
        </ul>

        {!isView && (
          <p className="m-0 mt-4  pt-4 text-sm leading-relaxed text-[#374151]">
            <FormattedMessage
              id="invoices.form.clientViewFooter"
              values={{
                settings: (chunks) => (
                  <Link
                    to="/settings/business-profile"
                    className="font-medium text-[#4F46E5] underline decoration-[#4F46E5] underline-offset-2 hover:opacity-90"
                    onClick={onClose}
                  >
                    {chunks}
                  </Link>
                ),
              }}
            />
          </p>
        )}
      </div>
    </Modal>
  );
}
