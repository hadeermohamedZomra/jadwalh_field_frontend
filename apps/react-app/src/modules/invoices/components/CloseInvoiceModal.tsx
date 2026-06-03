import { useIntl } from "react-intl";
import {
  HiCheck,
  HiOutlineDocumentCurrencyDollar,
  HiXMark,
} from "react-icons/hi2";
import { Modal } from "@jadwalh-field/ui";
import {
  InvoiceDetailActionKey,
  type InvoiceDetailActionKeyValue,
} from "../invoice-detail-actions";

type CloseOptionVariant = "with_payment" | "bad_debt" | "without_payment";

function CloseOptionIcon({ variant }: { variant: CloseOptionVariant }) {
  const isBadDebt = variant === "bad_debt";
  const iconClass = isBadDebt
    ? "text-red-500"
    : variant === "with_payment"
      ? "text-emerald-600"
      : "text-slate-600";

  const badgeClass = isBadDebt
    ? "bg-red-500 text-white"
    : variant === "with_payment"
      ? "bg-emerald-500 text-white"
      : "bg-slate-600 text-white";

  return (
    <div
      className="relative flex h-11 w-11 shrink-0 items-center justify-center"
      aria-hidden
    >
      <HiOutlineDocumentCurrencyDollar
        className={`h-8 w-8 ${iconClass}`}
        strokeWidth={1.5}
      />
      <span
        className={`absolute bottom-0 start-0 flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-white ${badgeClass}`}
      >
        {isBadDebt ? (
          <HiXMark className="h-2.5 w-2.5 stroke-[2.5]" />
        ) : (
          <HiCheck className="h-2.5 w-2.5 stroke-[2.5]" />
        )}
      </span>
    </div>
  );
}

function CloseOptionRow({
  variant,
  title,
  description,
  disabled,
  onClick,
}: {
  variant: CloseOptionVariant;
  title: string;
  description?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full cursor-pointer gap-0.5 rounded-lg border-0 bg-transparent p-0 text-start transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <CloseOptionIcon variant={variant} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#111827] pt-3 pb-1">{title}</p>
        {description ? (
          <p className="text-xs leading-relaxed text-[#6B7280]">
            {description}
          </p>
        ) : null}
      </div>
    </button>
  );
}

export interface CloseInvoiceModalProps {
  isOpen: boolean;
  isPending?: boolean;
  onClose: () => void;
  onSelectAction: (action: InvoiceDetailActionKeyValue) => void;
}

export function CloseInvoiceModal({
  isOpen,
  isPending = false,
  onClose,
  onSelectAction,
}: CloseInvoiceModalProps) {
  const intl = useIntl();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({ id: "invoices.detail.closeInvoiceModal.title" })}
      maxWidth="480px"
      closeButtonLabel={intl.formatMessage({ id: "addClient.modalClose" })}
      contentClassName="!p-0"
    >
      <div className="flex flex-col gap-2">
        <CloseOptionRow
          variant="with_payment"
          title={intl.formatMessage({
            id: "invoices.detail.closeWithPayment",
          })}
          disabled={isPending}
          onClick={() => onSelectAction(InvoiceDetailActionKey.CloseWithPayment)}
        />
        <CloseOptionRow
          variant="bad_debt"
          title={intl.formatMessage({
            id: "invoices.detail.closeAsBadDebt",
          })}
          disabled={isPending}
          onClick={() => onSelectAction(InvoiceDetailActionKey.CloseBadDebt)}
        />
        <CloseOptionRow
          variant="without_payment"
          title={intl.formatMessage({
            id: "invoices.detail.closeWithoutPayment",
          })}
          description={intl.formatMessage({
            id: "invoices.detail.closeWithoutPaymentHint",
          })}
          disabled={isPending}
          onClick={() => onSelectAction(InvoiceDetailActionKey.CloseWithoutPayment)}
        />
      </div>
    </Modal>
  );
}
