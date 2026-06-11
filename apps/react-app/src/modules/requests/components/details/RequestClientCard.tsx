import { useIntl } from "react-intl";
import { HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import { DropdownMenu, type StatusBadgeStatus } from "@jadwalh-field/ui";
import { StatusBadge } from "@jadwalh-field/ui";
import type { ClientStatus } from "@/modules/clients/types";

// Deterministic color from a string
const AVATAR_COLORS = [
  "#5B4CF5",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
];

function avatarColor(name: string | undefined): string {
  const s = name ?? "";
  let hash = 0;
  for (let i = 0; i < s.length; i++)
    hash = s.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initials(name: string | undefined): string {
  const s = name ?? "";
  return s
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

type RequestClientCardModel = {
  clientStatus?: ClientStatus;
  clientStatusLabel?: string;
  clientName?: string;
  clientTitle?: string;
  clientImageUrl?: string;
  location?: string;
  /** Multiple property lines — each rendered on its own row. */
  locationLines?: string[];
  /** Matches `Request.clientId` (string id from API / list mapping). */
  clientId?: string | number;
};

interface RequestClientCardProps {
  /** Client summary; use prop name `object` (not `request`). */
  object: RequestClientCardModel;
}

export function RequestClientCard({ object = {} }: RequestClientCardProps) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const bg = avatarColor(object.clientName);
  const abbr = initials(object.clientName);
  const clientImageUrl = object.clientImageUrl;

  return (
    <div className="w-full bg-white rounded-xl border border-[#3C3C434A] shadow-sm px-4 min-h-[80px] py-3 flex items-center gap-3">
      {/* Avatar */}
      {clientImageUrl ? (
        <img
          src={clientImageUrl}
          alt={object.clientName ?? ""}
          onClick={() => {
            if (object.clientId) {
              window.open(`/clients/${object.clientId}`, "_self");
            }
          }}
          className="cursor-pointer w-12 h-12 rounded-full object-cover shrink-0 border border-[#3C3C434A]"
        />
      ) : (
        <div
          className="cursor-pointer w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white text-sm font-semibold select-none"
          style={{ backgroundColor: bg }}
          onClick={() => {
            if (object.clientId) {
              window.open(`/clients/${object.clientId}`, "_self");
            }
          }}
        >
          {abbr || "—"}
        </div>
      )}

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p
            className=" font-semibold text-foreground truncate h-6 cursor-pointer hover:underline"
            onClick={() => {
              if (object.clientId) {
                window.open(`/clients/${object.clientId}`, "_self");
              }
            }}
          >
            {object.clientTitle
              ? `${object.clientTitle} ${object.clientName?.trim()}`
              : object.clientName?.trim() || "—"}
          </p>
          <StatusBadge
            status={object.clientStatus as StatusBadgeStatus}
            label={object.clientStatusLabel}
            showCircleOnly
          />
        </div>
        {object.locationLines && object.locationLines.length > 0 ? (
          <div className="mt-0.5 flex flex-col gap-0.5">
            {object.locationLines.map((line, index) => (
              <p
                key={`${index}-${line}`}
                className="text-sm font-medium text-[#111827] whitespace-normal break-words"
              >
                {line}
              </p>
            ))}
          </div>
        ) : object.location ? (
          <p className="text-sm font-medium text-[#111827] truncate mt-0.5">
            {object.location}
          </p>
        ) : null}
      </div>

      {/* More options */}
      <DropdownMenu
        isRTL={isRTL}
        width={180}
        trigger={
          <button
            type="button"
            className="w-[35px] h-[34px] flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-gray-50 transition-colors cursor-pointer shrink-0"
            aria-label="More options"
          >
            <HiOutlineEllipsisHorizontal className="w-5 h-5" />
          </button>
        }
      >
        {(close) => (
          <button
            type="button"
            onClick={() => {
              if (object.clientId) {
                window.open(`/clients/${object.clientId}`, "_blank");
              }
              close();
            }}
            className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
          >
            {intl.formatMessage({
              id: "requests.details.viewClientProfile",
            })}
          </button>
        )}
      </DropdownMenu>
    </div>
  );
}
