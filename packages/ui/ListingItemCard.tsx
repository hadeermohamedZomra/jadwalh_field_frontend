import type { ReactNode } from "react";
import { FiCalendar, FiMapPin, FiMail } from "react-icons/fi";
import { MdOutlineNumbers } from "react-icons/md";
import { StatusBadge } from "./StatusBadge";
import type { StatusBadgeStatus } from "./StatusBadge";

/** Show API date/time strings as returned (no locale formatting). */
function rawLastActiveOrDash(dateStr: string): string {
  const s = String(dateStr ?? "").trim();
  return s === "" ? "—" : s;
}

function RequestOrJobFooter({
  addressFooterLabel,
  code,
}: {
  addressFooterLabel?: string;
  code?: string;
}) {
  const addr = addressFooterLabel?.trim();
  const codeStr = code?.trim();
  if (!addr && !codeStr) return null;
  const metaStyle = {
    color: "#6B7280",
    fontSize: 12,
    lineHeight: "18px",
  } as const;

  if (addr && codeStr) {
    return (
      <div className="mt-auto flex min-w-0 items-start gap-2 pt-3">
        <FiMapPin
          className="mb-[2px] shrink-0 text-gray-400"
          size={12}
          strokeWidth={2}
          aria-hidden
        />
        <span className="min-w-0 truncate" style={metaStyle}>
          {addr}·{codeStr}
        </span>
      </div>
    );
  }

  return (
    <div className="mt-auto flex min-w-0 flex-wrap justify-start gap-2 pt-3">
      {addr ? (
        <span className="flex min-w-0 items-start gap-2" style={metaStyle}>
          <FiMapPin
            className="mb-[2px] shrink-0 text-gray-400"
            size={12}
            strokeWidth={2}
            aria-hidden
          />
          <span className="min-w-0 truncate">{addr}</span>
        </span>
      ) : null}
      {codeStr ? (
        <span className="flex min-w-0 items-start gap-2" style={metaStyle}>
          <MdOutlineNumbers
            className="mb-[2px] shrink-0 text-gray-400"
            size={12}
            aria-hidden
          />
          <span className="min-w-0 truncate">{codeStr}</span>
        </span>
      ) : null}
    </div>
  );
}

/** Shared props for both variants */
interface ListingItemCardBase {
  status: StatusBadgeStatus;
  statusLabel: string;
  lastActiveAt: string;
  /** Resolved label for "Last active at" (caller provides i18n string) */
  lastActiveLabel: string;
  onClick?: () => void;
  className?: string;
  /** Request variant: client id for profile link. Omitted on client variant. */
  clientId?: number;
}

/** Client list item: name, optional subtitle, address label, optional actions menu */
export interface ListingItemCardClientProps extends ListingItemCardBase {
  variant: "client";
  name: string;
  subtitle?: string;
  addressLabel: string;
  /** Optional actions (e.g. three-dots dropdown) in the header row. Clicks are stopped from propagating to card. */
  actions?: ReactNode;
}

/** Request list item: client name, optional company, request title, property (street+city+province), requested date, code, client email, relative time */
export interface ListingItemCardRequestProps extends ListingItemCardBase {
  variant: "request";
  clientName: string;
  companyName?: string;
  requestTitle: string;
  /** Property address: street + city + Province */
  location?: string;
  /** Request code (e.g. #J53534) — shown in card footer with icon when set */
  code?: string;
  /** Footer row: address summary (e.g. “1 address”) with map pin — jobs list */
  addressFooterLabel?: string;
  /** Client email */
  clientEmail?: string;
  /** Label for "Requested" (i18n) */
  requestedLabel?: string;
  /** Request created_at from API, shown as-is (e.g. same string as backend) */
  requestedDate?: string;
  /** Relative time (e.g. "1 min ago") - shown in header when provided */
  relativeTime?: string;
}

export interface ListingItemCardJobProps extends ListingItemCardBase {
  variant: "job";
  clientName: string;
  companyName?: string;
  /** Optional second line under client name (job type label, etc.) */
  title?: string;
  addressFooterLabel?: string;
  code?: string;
  relativeTime?: string;
}

export type ListingItemCardProps =
  | ListingItemCardClientProps
  | ListingItemCardRequestProps
  | ListingItemCardJobProps;

/**
 * Unified listing item card for clients and requests.
 * Use variant 'client' or 'request' with the corresponding props for type-safe usage.
 */
export function ListingItemCard(props: ListingItemCardProps) {
  const {
    variant,
    status,
    statusLabel,
    lastActiveAt,
    lastActiveLabel,
    onClick,
    className = "",
    clientId,
  } = props;

  const lastActiveDisplay = rawLastActiveOrDash(lastActiveAt);

  return (
    <article
      role={onClick ? "button" : undefined}
      onClick={onClick}
      className={`
        relative bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08)]
        w-full min-h-[140px]
        p-4 flex flex-col gap-2 text-left overflow-hidden
        ${onClick ? "cursor-pointer" : ""}
        ${className}
      `}
    >
      <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
        <div className="shrink-0 min-w-0">
          <StatusBadge
            status={status}
            label={statusLabel}
            className={variant === "client" ? "justify-center" : ""}
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-1 justify-end">
          {variant === "request" && (
            <span
              className="truncate min-w-0"
              style={{
                fontSize: 12,
                lineHeight: "18px",
                letterSpacing: 0,
                color: "#6B7280",
                marginTop: "2px",
              }}
            >
              {(() => {
                const req = props as ListingItemCardRequestProps;
                const requestedRaw =
                  req.requestedDate != null
                    ? rawLastActiveOrDash(req.requestedDate)
                    : null;
                if (requestedRaw != null) {
                  return req.requestedLabel != null
                    ? `${req.requestedLabel} ${requestedRaw}`
                    : requestedRaw;
                }
                return `${lastActiveLabel} ${lastActiveDisplay}`;
              })()}
            </span>
          )}
          {variant === "client" &&
            (props as ListingItemCardClientProps).actions != null && (
              <div
                className="shrink-0 flex items-center"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                role="presentation"
              >
                {(props as ListingItemCardClientProps).actions}
              </div>
            )}
        </div>
      </div>

      {variant === "client" ? (
        <>
          <div className="flex flex-col gap-0.5">
            <h3
              className="truncate font-semibold hover:underline w-fit"
              onClick={(e) => {
                e.stopPropagation();
                if (clientId != null) {
                  window.open(`/clients/${clientId}`, "_self");
                }
              }}
              style={{
                fontSize: 14,
                lineHeight: "20px",
                letterSpacing: 0,
                color: "#111827",
                cursor: clientId != null ? "pointer" : "default",
              }}
            >
              {props.name}
            </h3>
            {props.subtitle && (
              <p className="text-xs text-gray-500 truncate">{props.subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-4 mt-auto min-w-0 flex-wrap">
            <span
              className="flex min-w-0 items-center gap-1.5"
              style={{ color: "#6B7280", fontSize: 12 }}
              aria-label={`${lastActiveLabel} ${lastActiveDisplay}`}
            >
              <FiCalendar className="shrink-0 mb-[2px]" size={12} aria-hidden />
              <span className="truncate">{lastActiveDisplay}</span>
            </span>
            <span
              className="flex min-w-0 items-center gap-1.5"
              style={{ color: "#6B7280", fontSize: 12 }}
            >
              <FiMapPin className="shrink-0 mb-[2px]" size={12} aria-hidden />
              <span className="truncate">{props.addressLabel}</span>
            </span>
          </div>
        </>
      ) : variant === "job" ? (
        <>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <h3
              className="w-fit truncate cursor-pointer font-medium text-[#111827] hover:underline"
              onClick={(e) => {
                e.stopPropagation();
                if (clientId != null) {
                  window.open(`/clients/${clientId}`, "_self");
                }
              }}
              style={{
                fontSize: 14,
                lineHeight: "20px",
                letterSpacing: 0,
              }}
            >
              {(props as ListingItemCardJobProps).clientName}
            </h3>
            {(props as ListingItemCardJobProps).title != null &&
              String((props as ListingItemCardJobProps).title).trim() !==
                "" && (
                <p className="text-sm text-gray-500 truncate">
                  {(props as ListingItemCardJobProps).title}
                </p>
              )}
            {(props as ListingItemCardJobProps).companyName && (
              <p className="text-sm text-gray-600 truncate">
                {(props as ListingItemCardJobProps).companyName}
              </p>
            )}
          </div>
          <RequestOrJobFooter
            addressFooterLabel={
              (props as ListingItemCardJobProps).addressFooterLabel
            }
            code={(props as ListingItemCardJobProps).code}
          />
        </>
      ) : (
        <>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <h3
              className="w-fit truncate cursor-pointer font-semibold text-[#111827] hover:underline"
              onClick={(e) => {
                e.stopPropagation();
                if (clientId != null) {
                  window.open(`/clients/${clientId}`, "_self");
                }
              }}
              style={{
                fontSize: 14,
                lineHeight: "20px",
                letterSpacing: 0,
                cursor: clientId != null ? "pointer" : "default",
              }}
            >
              {(props as ListingItemCardRequestProps).clientName}
            </h3>
            {(props as ListingItemCardRequestProps).requestTitle.trim() !==
              "" && (
              <p className="truncate text-[12px] leading-[18px] text-[#374151]">
                {(props as ListingItemCardRequestProps).requestTitle}
              </p>
            )}
            {(props as ListingItemCardRequestProps).companyName && (
              <p className="truncate text-[12px] leading-[18px] text-gray-600">
                {(props as ListingItemCardRequestProps).companyName}
              </p>
            )}
            {(props as ListingItemCardRequestProps).location && (
              <p className="min-w-0 truncate text-[12px] leading-[18px] text-[#374151]">
                {(props as ListingItemCardRequestProps).location}
              </p>
            )}
          </div>
          {(props as ListingItemCardRequestProps).clientEmail ? (
            <div
              className="flex items-center gap-1.5 shrink-0 min-w-0"
              style={{ color: "#6B7280", fontSize: 12 }}
            >
              <FiMail className="shrink-0 mb-[2px]" size={12} aria-hidden />
              <span className="truncate">
                {(props as ListingItemCardRequestProps).clientEmail}
              </span>
            </div>
          ) : null}
          <RequestOrJobFooter
            addressFooterLabel={
              (props as ListingItemCardRequestProps).addressFooterLabel
            }
            code={(props as ListingItemCardRequestProps).code}
          />
        </>
      )}
    </article>
  );
}
