import { useIntl } from "react-intl";
import {
  HiOutlineEllipsisHorizontal,
  HiOutlineEye,
  HiOutlinePencil,
} from "react-icons/hi2";

export interface ClientPropertyCardProps {
  clientDisplayText: string;
  propertyDisplayText: string;
  /** When true, the property line shows a loading bar until the parent resolves the label from the address list. */
  propertyLineSkeleton?: boolean;
  menuOpen: boolean;
  onMenuToggle: () => void;
  onMenuClose: () => void;
  onViewProfile: () => void;
  /** Clears only the property, shows client + property selects (legacy “change property”). */
  onEdit: () => void;
  /** When true, hide “Edit client / property” from the settings menu. */
  hidePropertyEdit?: boolean;
  /** When true with hidePropertyEdit, show “Edit client” only (invoice linked jobs). */
  clientOnlyEdit?: boolean;
  /** Allow multiple property lines to wrap instead of truncating (linked job addresses). */
  propertyMultiline?: boolean;
  /** When set, each address renders on its own line (linked jobs). */
  propertyDisplayLines?: string[];
  statusKey?: number;
}

export function ClientPropertyCard({
  clientDisplayText,
  propertyDisplayText,
  propertyLineSkeleton = false,
  menuOpen,
  onMenuToggle,
  onMenuClose,
  onViewProfile,
  onEdit,
  hidePropertyEdit = false,
  clientOnlyEdit = false,
  propertyMultiline = false,
  propertyDisplayLines,
  statusKey,
}: ClientPropertyCardProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`flex shrink-0 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-[12px] shadow-sm ${
        propertyMultiline ? "min-h-[72px] h-auto" : "h-[72px] min-h-[72px]"
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
        <p className="truncate text-[14px] font-semibold text-[#000000]">
          {clientDisplayText}
        </p>
        {propertyLineSkeleton ? (
          <div
            className="h-[14px] max-w-[220px] rounded bg-[#E5E7EB] animate-pulse"
            aria-hidden="true"
          />
        ) : propertyDisplayLines && propertyDisplayLines.length > 0 ? (
          <div className="flex flex-col gap-0.5">
            {propertyDisplayLines.map((line, index) => (
              <p
                key={`${index}-${line}`}
                className="text-[14px] text-[#374151] whitespace-normal break-words"
              >
                {line}
              </p>
            ))}
          </div>
        ) : (
          <p
            className={`text-[14px] text-[#374151] ${
              propertyMultiline
                ? "line-clamp-4 whitespace-normal break-words"
                : "truncate"
            }`}
          >
            {propertyDisplayText}
          </p>
        )}
      </div>
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={onMenuToggle}
          className="rounded p-1.5 text-[#6B7280] hover:bg-[#F3F4F6]"
          aria-label={formatMessage({ id: "addRequest.clientSettings" })}
        >
          <HiOutlineEllipsisHorizontal className="h-5 w-5" />
        </button>
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={onMenuClose}
              aria-hidden="true"
            />
            <div
              className="absolute end-0 top-full z-20 mt-1 min-w-[200px] rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
              role="menu"
            >
              <p className="px-3 py-2 text-[14px] font-medium text-[#6B7280]">
                {formatMessage({ id: "addRequest.clientSettings" })}
              </p>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[16px] text-[#111827] hover:bg-[#F3F4F6]"
                onClick={() => {
                  onViewProfile();
                  onMenuClose();
                }}
              >
                <HiOutlineEye className="h-4 w-4" />
                {formatMessage({ id: "addRequest.viewProfile" })}
              </button>
              {statusKey !== 3 &&
                statusKey !== 2 &&
                (!hidePropertyEdit || clientOnlyEdit) && (
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[16px] text-[#111827] hover:bg-[#F3F4F6]"
                    onClick={() => {
                      onEdit();
                      onMenuClose();
                    }}
                  >
                    <HiOutlinePencil className="h-4 w-4" />
                    {formatMessage({
                      id: "jobs.form.editClientProperty",
                    })}
                  </button>
                )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
