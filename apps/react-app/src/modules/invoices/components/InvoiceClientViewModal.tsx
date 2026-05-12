import { useIntl } from "react-intl";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { Modal } from "@jadwalh-field/ui";

export type ClientViewVisibilityKey =
  | "quantities"
  | "unitPrices"
  | "lineTotals"
  | "accountBalance"
  | "lateStamp";

export interface ClientViewVisibility {
  quantities: boolean;
  unitPrices: boolean;
  lineTotals: boolean;
  accountBalance: boolean;
  lateStamp: boolean;
}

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

function TogglePill({
  on,
  onLabel,
  offLabel,
  onClick,
  id,
}: {
  on: boolean;
  onLabel: string;
  offLabel: string;
  onClick: () => void;
  id: string;
}) {
  return (
    <button
      type="button"
      id={id}
      className={`min-w-[52px] shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
        on
          ? "bg-[#DCFCE7] text-[#166534]"
          : "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >
      {on ? onLabel : offLabel}
    </button>
  );
}

export function InvoiceClientViewModal({
  isOpen,
  onClose,
  visibility,
  onToggle,
}: {
  isOpen: boolean;
  onClose: () => void;
  visibility: ClientViewVisibility;
  onToggle: (key: keyof ClientViewVisibility) => void;
}) {
  const intl = useIntl();
  const onLabel = intl.formatMessage({ id: "invoices.detail.toggleOn" });
  const offLabel = intl.formatMessage({ id: "invoices.detail.toggleOff" });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="380px"
      title={intl.formatMessage({ id: "invoices.detail.clientView" })}
      closeButtonLabel={intl.formatMessage({ id: "cancel" })}
      contentClassName="pt-0"
    >
      <div className="flex flex-col gap-0">
        <ul className="m-0 list-none space-y-0 p-0">
          {CLIENT_VIEW_KEYS.map(({ key, labelId }) => (
            <li
              key={key}
              className="flex items-center justify-between gap-4 border-b border-[#F3F4F6] py-3 last:border-b-0"
            >
              <span className="text-sm text-[#6B7280]">
                {intl.formatMessage({ id: labelId })}
              </span>
              <TogglePill
                id={`client-view-${key}`}
                on={visibility[key]}
                onLabel={onLabel}
                offLabel={offLabel}
                onClick={() => onToggle(key)}
              />
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
