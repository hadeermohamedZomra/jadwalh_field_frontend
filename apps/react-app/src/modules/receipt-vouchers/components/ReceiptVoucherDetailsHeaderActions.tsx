import { useIntl } from "react-intl";

interface Props {
  isRTL: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function ReceiptVoucherDetailsHeaderActions({
  isRTL,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: Props) {
  const intl = useIntl();

  return (
    <div className={`flex items-center gap-2 ${isRTL ? "flex-row-reverse" : ""}`}>
      {canUpdate && (
        <button
          type="button"
          onClick={onEdit}
          className="flex h-[38px] min-h-[38px] cursor-pointer items-center justify-center rounded-lg border-[0.5px] border-[#3C3C434A] bg-white px-3 text-sm font-medium text-label transition-colors hover:bg-gray-100"
        >
          {intl.formatMessage({ id: "receiptVouchers.action.edit" })}
        </button>
      )}
      {canDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="flex h-[38px] min-h-[38px] cursor-pointer items-center justify-center rounded-lg border-[0.5px] border-red-200 bg-white px-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
        >
          {intl.formatMessage({ id: "receiptVouchers.action.delete" })}
        </button>
      )}
    </div>
  );
}
