import { useIntl } from "react-intl";
import {
  HiOutlineEllipsisHorizontal,
  HiOutlineEye,
  HiOutlinePencil,
  HiArrowPath,
  HiMapPin,
} from "react-icons/hi2";

export interface ClientPropertyCardProps {
  clientDisplayText: string;
  propertyDisplayText: string;
  menuOpen: boolean;
  onMenuToggle: () => void;
  onMenuClose: () => void;
  onViewProfile: () => void;
  onChangeClient: () => void;
  onChangeProperty: () => void;
  /**
   * `full` (default): view profile, change client, change property.
   * `minimal` (jobs form): edit (reopen client/property selects) + view client in new tab.
   */
  menuVariant?: "full" | "minimal";
}

export function ClientPropertyCard({
  clientDisplayText,
  propertyDisplayText,
  menuOpen,
  onMenuToggle,
  onMenuClose,
  onViewProfile,
  onChangeClient,
  onChangeProperty,
  menuVariant = "full",
}: ClientPropertyCardProps) {
  const { formatMessage } = useIntl();
  return (
    <div className="flex h-[72px] min-h-[72px] shrink-0 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-[12px] shadow-sm">
      <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
        <p className="truncate text-[14px] font-semibold text-[#000000]">{clientDisplayText}</p>
        <p className="truncate text-[14px] text-[#374151]">{propertyDisplayText}</p>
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
            <div className="fixed inset-0 z-10" onClick={onMenuClose} aria-hidden="true" />
            <div
              className="absolute end-0 top-full z-20 mt-1 min-w-[200px] rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
              role="menu"
            >
              <p className="px-3 py-2 text-[14px] font-medium text-[#6B7280]">
                {formatMessage({ id: "addRequest.clientSettings" })}
              </p>
              {menuVariant === "minimal" ? (
                <>
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[16px] text-[#111827] hover:bg-[#F3F4F6]"
                    onClick={() => {
                      onChangeClient();
                      onMenuClose();
                    }}
                  >
                    <HiOutlinePencil className="h-4 w-4" />
                    {formatMessage({ id: "jobs.form.editClientProperty" })}
                  </button>
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[16px] text-[#111827] hover:bg-[#F3F4F6]"
                    onClick={() => {
                      onViewProfile();
                      onMenuClose();
                    }}
                  >
                    <HiOutlineEye className="h-4 w-4" />
                    {formatMessage({ id: "jobs.form.viewClientNewTab" })}
                  </button>
                </>
              ) : (
                <>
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
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[16px] text-[#111827] hover:bg-[#F3F4F6]"
                    onClick={() => {
                      onChangeClient();
                      onMenuClose();
                    }}
                  >
                    <HiArrowPath className="h-4 w-4" />
                    {formatMessage({ id: "addRequest.changeClient" })}
                  </button>
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[16px] text-[#111827] hover:bg-[#F3F4F6]"
                    onClick={() => {
                      onChangeProperty();
                      onMenuClose();
                    }}
                  >
                    <HiMapPin className="h-4 w-4" />
                    {formatMessage({ id: "addRequest.changeProperty" })}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
