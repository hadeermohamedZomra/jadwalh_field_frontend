import { useIntl } from "react-intl";
import { Modal, SyncfusionSwitch } from "@jadwalh-field/ui";
import type {
  QuoteClientViewVisibility,
  QuoteClientViewVisibilityKey,
} from "../quoteClientViewVisibility";

const QUOTE_CLIENT_VIEW_KEYS: {
  key: QuoteClientViewVisibilityKey;
  labelId: string;
}[] = [
  { key: "quantities", labelId: "quotes.detail.clientViewQuantities" },
  { key: "unitPrices", labelId: "quotes.detail.clientViewUnitPrices" },
  { key: "lineTotals", labelId: "quotes.detail.clientViewLineTotals" },
  { key: "quoteTotals", labelId: "quotes.detail.clientViewQuoteTotals" },
];

export type QuoteClientViewModalVariant = "edit" | "view";

export function QuoteClientViewModal({
  isOpen,
  onClose,
  visibility,
  onToggle,
  variant = "edit",
}: {
  isOpen: boolean;
  onClose: () => void;
  visibility: QuoteClientViewVisibility;
  onToggle?: (key: QuoteClientViewVisibilityKey) => void;
  variant?: QuoteClientViewModalVariant;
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
      title={intl.formatMessage({ id: "quotes.form.clientViewSettings" })}
      closeButtonLabel={intl.formatMessage({ id: "cancel" })}
      contentClassName="pt-0"
    >
      <div className="flex flex-col gap-0">
        <ul className="m-0 list-none space-y-0 p-0">
          {QUOTE_CLIENT_VIEW_KEYS.map(({ key, labelId }) => (
            <li
              key={key}
              className="flex min-h-11 items-center justify-between gap-4 py-3.5 touch-manipulation"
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
                    id={`quote-client-view-switch-${key}`}
                    checked={visibility[key]}
                    change={() => onToggle?.(key)}
                  />
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
