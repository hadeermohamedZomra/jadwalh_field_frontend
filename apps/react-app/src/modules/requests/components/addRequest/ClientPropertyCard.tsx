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
  onEditClient: () => void;
  onChangeClient: () => void;
  onChangeProperty: () => void;
  /**
   * `full` (default): view profile, edit client details, change client, change property.
   * `minimal` (jobs form): Edit (reopen client/property selects) + view client in new tab.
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
  onEditClient,
  onChangeClient,
  onChangeProperty,
  menuVariant = "full",
}: ClientPropertyCardProps) {
  const { formatMessage } = useIntl();
  const showChangeActions = menuVariant === "full";
  return (
    <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[#111827]">{clientDisplayText}</p>
        <p className="truncate text-sm text-[#6B7280]">{propertyDisplayText}</p>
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
              <p className="px-3 py-2 text-xs font-medium text-[#9CA3AF]">
                {formatMessage({ id: "addRequest.clientSettings" })}
              </p>
              {menuVariant === "minimal" ? (
                <>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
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
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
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
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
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
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
                    onClick={() => {
                      onEditClient();
                      onMenuClose();
                    }}
                  >
                    <HiOutlinePencil className="h-4 w-4" />
                    {formatMessage({ id: "addRequest.editClientDetails" })}
                  </button>
                  {showChangeActions && (
                    <>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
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
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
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
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
