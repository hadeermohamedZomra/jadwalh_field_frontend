import type { ReactNode } from "react";
import { FiCalendar, FiMapPin, FiMail } from "react-icons/fi";
import { MdOutlineNumbers } from "react-icons/md";
import { StatusBadge } from "./StatusBadge";
import type { StatusBadgeStatus } from "./StatusBadge";

// `ClientStatus` mirrors the client status union, which is structurally the
// same as `StatusBadgeStatus`. Aliasing it locally keeps this shared `ui`
// package free of app-specific (`@/...`) imports that don't resolve in every app.
type ClientStatus = StatusBadgeStatus;

/** Show API date/time strings as returned (no locale formatting). */
function rawLastActiveOrDash(dateStr: string): string {
  const s = String(dateStr ?? "").trim();
  return s === "" ? "—" : s;
}

function QuoteFooter({
  createdDateLine,
  propertyLine,
}: {
  createdDateLine?: string;
  propertyLine?: string;
}) {
  const date = createdDateLine?.trim();
  const property = propertyLine?.trim();
  if (!date && !property) return null;

  const footerItemClass = "flex min-w-0 items-start gap-2";

  return (
    <div className="mt-auto flex min-w-0 flex-wrap justify-start gap-x-4 gap-y-1 pt-3">
      {property ? (
        <div className={footerItemClass}>
          <FiMapPin
            className="mb-[2px] shrink-0 text-[#6B7280]"
            size={12}
            strokeWidth={2}
            aria-hidden
          />
          <span className="min-w-0 truncate text-xs leading-[18px] font-medium text-[#6B7280]">
            {property}
          </span>
        </div>
      ) : null}
      {date ? (
        <div className={footerItemClass}>
          <FiCalendar
            className="mb-[2px] shrink-0 text-[#6B7280]"
            size={12}
            strokeWidth={2}
            aria-hidden
          />
          <span className="min-w-0 truncate text-xs leading-[18px] font-medium text-[#6B7280]">
            {date}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function InvoiceFooter({
  scheduleLine,
  clientEmail,
  invoiceNumber,
}: {
  scheduleLine?: string;
  clientEmail?: string;
  invoiceNumber?: string;
}) {
  const schedule = scheduleLine?.trim();
  const email = clientEmail?.trim();
  const invoiceNo = invoiceNumber?.trim();
  if (!schedule && !email && !invoiceNo) return null;

  const footerItemClass = "flex min-w-0 items-start gap-2";

  return (
    <div className="mt-auto flex min-w-0 flex-wrap justify-start gap-4 pt-3">
      {schedule ? (
        <div className={footerItemClass}>
          <FiCalendar
            className="mb-[2px] shrink-0 text-[#6B7280]"
            size={12}
            strokeWidth={2}
            aria-hidden
          />
          <span className="min-w-0 truncate text-xs leading-[18px] font-medium text-[#6B7280]">
            {schedule}
          </span>
        </div>
      ) : null}
      {email ? (
        <div className={footerItemClass}>
          <FiMail
            className="mb-[2px] shrink-0 text-[#6B7280]"
            size={12}
            strokeWidth={2}
            aria-hidden
          />
          <span className="min-w-0 truncate text-xs leading-[18px] font-medium text-[#6B7280]">
            {email}
          </span>
        </div>
      ) : null}
      {invoiceNo ? (
        <div
          className={`${footerItemClass} [direction:ltr]!`}
          style={{ direction: "ltr" }}
        >
          <span
            className="mb-[2px] shrink-0 text-xs leading-[18px] font-medium text-[#6B7280]"
            aria-hidden
          >
            #
          </span>
          <span className="min-w-0 truncate text-xs leading-[18px] font-medium text-[#6B7280]">
            {invoiceNo.replace(/^#+\s*/, "")}
          </span>
        </div>
      ) : null}
    </div>
  );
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
  return (
    <div className="mt-auto flex min-w-0 flex-wrap justify-start gap-4 pt-3">
      {addr ? (
        <span
          className="flex min-w-0 items-start gap-2"
          style={{ color: "#6B7280", fontSize: 12, lineHeight: "18px" }}
        >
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
        <span
          className="flex min-w-0 items-start gap-2 [direction: ltr]!"
          style={{
            color: "#6B7280",
            fontSize: 12,
            lineHeight: "18px",
            direction: "ltr",
          }}
        >
          {/* <MdOutlineNumbers
            className="mb-[2px] shrink-0 text-gray-400"
            size={12}
            aria-hidden
          /> */}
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
  clientStatusKey?: number;
  clientStatusLabel?: string;
  clientStatus?: ClientStatus;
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
  clientStatusKey?: number;
  clientStatusLabel?: string;
  clientStatus?: ClientStatus;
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
  /** Optional muted date line (e.g. invoice issue date). */
  dateLine?: string;
  /** Optional amount shown top-right next to the status badge (e.g. invoice total). */
  amountDisplay?: string;
  clientStatusKey?: number;
  clientStatusLabel?: string;
  clientStatus?: ClientStatus;
  addressFooterLabel?: string;
  code?: string;
  clientEmail?: string;
  /** Property / address — shown in the card footer (prefer `addressFooterLabel`). */
  location?: string;
  relativeTime?: string;
}

/** Invoice list item: status + balance, client + property, schedule / email / number footer. */
export interface ListingItemCardInvoiceProps extends ListingItemCardBase {
  variant: "invoice";
  clientName: string;
  /** Client `title_key` — prefix shown only when `!== 0`. */
  clientTitleKey?: number;
  /** Client `title_value` paired with `clientTitleKey`. */
  clientTitleValue?: string;
  clientStatusKey?: number;
  clientStatusLabel?: string;
  clientStatus?: ClientStatus;
  /** Concatenated property address (street, city, province). */
  propertyLine?: string;
  /** Payment term when no due date, or formatted due date. */
  scheduleLine?: string;
  clientEmail?: string;
  /** e.g. `#1024` */
  invoiceNumber?: string;
  /** Top-right balance e.g. `1,072.00 SAR`. */
  amountDisplay?: string;
  /** Optional actions (e.g. three-dots menu). Always visible on touch; hover/focus on devices with hover. Clicks do not propagate to the card. */
  actions?: ReactNode;
}

/** Quote list item: status + amount, client + quote title + property, creation date footer. */
export interface ListingItemCardQuoteProps extends ListingItemCardBase {
  variant: "quote";
  clientName: string;
  clientTitleKey?: number;
  clientTitleValue?: string;
  clientStatusKey?: number;
  clientStatusLabel?: string;
  clientStatus?: ClientStatus;
  quoteTitle?: string;
  propertyLine?: string;
  amountDisplay?: string;
  createdDateLine?: string;
  /** Optional actions (e.g. three-dots menu). Always visible on touch; hover/focus on devices with hover. */
  actions?: ReactNode;
}

export type ListingItemCardProps =
  | ListingItemCardClientProps
  | ListingItemCardRequestProps
  | ListingItemCardJobProps
  | ListingItemCardInvoiceProps
  | ListingItemCardQuoteProps;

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
    clientStatus,
    clientStatusLabel,
  } = props;

  const lastActiveDisplay = rawLastActiveOrDash(lastActiveAt);

  return (
    <article
      role={onClick ? "button" : undefined}
      onClick={onClick}
      className={`
        group relative bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08)]
        w-full min-h-[140px]
        p-4 flex flex-col gap-2 text-left overflow-hidden
        ${onClick ? "cursor-pointer" : ""}
        ${className}
      `}
    >
      <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
        <div className={`shrink min-w-0`}>
          <StatusBadge
            status={status}
            label={statusLabel}
            className={
              variant === "client"
                ? "justify-center"
                : variant === "invoice" || variant === "quote"
                  ? "min-h-[24px] min-w-[55px] justify-center max-w-full truncate text-[11px] font-medium leading-4"
                  : ""
            }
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
          {(variant === "job" || variant === "invoice" || variant === "quote") &&
            (() => {
              const row = props as
                | ListingItemCardJobProps
                | ListingItemCardInvoiceProps
                | ListingItemCardQuoteProps;
              const amt = row.amountDisplay?.trim();
              if (!amt) return null;
              return (
                <span
                  dir="ltr"
                  className={
                    "min-w-0 max-w-[55%] shrink truncate text-end tabular-nums font-bold text-[#111827] [unicode-bidi:isolate]"
                  }
                  style={
                    variant === "invoice" || variant === "quote"
                      ? { letterSpacing: "-0.02em", lineHeight: "22px" }
                      : {
                          fontSize: 16,
                          lineHeight: "24px",
                          letterSpacing: 0,
                        }
                  }
                >
                  {amt}
                </span>
              );
            })()}
          {(variant === "invoice" || variant === "quote") &&
            (props as ListingItemCardInvoiceProps | ListingItemCardQuoteProps)
              .actions != null && (
              <div
                className="relative z-10 shrink-0 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-within:opacity-100"
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                role="presentation"
              >
                {
                  (
                    props as
                      | ListingItemCardInvoiceProps
                      | ListingItemCardQuoteProps
                  ).actions
                }
              </div>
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
      ) : variant === "invoice" ? (
        <>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <h3
                className="w-fit text-sm truncate cursor-pointer font-medium text-[#111827] hover:underline"
                style={{ letterSpacing: "-0.01em" }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (clientId != null) {
                    window.open(`/clients/${clientId}`, "_self");
                  }
                }}
              >
                {(() => {
                  const inv = props as ListingItemCardInvoiceProps;
                  const titleKey = inv.clientTitleKey ?? 0;
                  const titleValue = inv.clientTitleValue?.trim() ?? "";
                  const name = inv.clientName;
                  return titleKey !== 0 && titleValue
                    ? `${titleValue} ${name}`
                    : name;
                })()}
              </h3>
              {clientId != null ? (
                <StatusBadge
                  status={(clientStatus ?? "active") as StatusBadgeStatus}
                  label={clientStatusLabel ?? ""}
                  showCircleOnly
                />
              ) : null}
            </div>
            {(props as ListingItemCardInvoiceProps).propertyLine?.trim() ? (
              <p className="min-w-0 truncate text-[12px] leading-[18px] text-[#374151]">
                {(props as ListingItemCardInvoiceProps).propertyLine}
              </p>
            ) : null}
          </div>
          <InvoiceFooter
            scheduleLine={(props as ListingItemCardInvoiceProps).scheduleLine}
            clientEmail={(props as ListingItemCardInvoiceProps).clientEmail}
            invoiceNumber={(props as ListingItemCardInvoiceProps).invoiceNumber}
          />
        </>
      ) : variant === "quote" ? (
        <>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <h3
                className="w-fit text-sm truncate cursor-pointer font-medium text-[#111827] hover:underline"
                style={{ letterSpacing: "-0.01em" }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (clientId != null) {
                    window.open(`/clients/${clientId}`, "_self");
                  }
                }}
              >
                {(() => {
                  const q = props as ListingItemCardQuoteProps;
                  const titleKey = q.clientTitleKey ?? 0;
                  const titleValue = q.clientTitleValue?.trim() ?? "";
                  const name = q.clientName;
                  return titleKey !== 0 && titleValue
                    ? `${titleValue} ${name}`
                    : name;
                })()}
              </h3>
              {clientId != null ? (
                <StatusBadge
                  status={(clientStatus ?? "active") as StatusBadgeStatus}
                  label={clientStatusLabel ?? ""}
                  showCircleOnly
                />
              ) : null}
            </div>
            {(props as ListingItemCardQuoteProps).quoteTitle?.trim() ? (
              <p className="min-w-0 truncate text-[12px] leading-[18px] text-[#374151]">
                {(props as ListingItemCardQuoteProps).quoteTitle}
              </p>
            ) : null}
          </div>
          <QuoteFooter
            propertyLine={(props as ListingItemCardQuoteProps).propertyLine}
            createdDateLine={
              (props as ListingItemCardQuoteProps).createdDateLine
            }
          />
        </>
      ) : variant === "job" ? (
        <>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <div className="flex items-center gap-2">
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
              {props.clientId && (
                <StatusBadge
                  status={clientStatus as StatusBadgeStatus}
                  label={clientStatusLabel}
                  showCircleOnly={true}
                />
              )}
            </div>
            {(props as ListingItemCardJobProps).title != null &&
              String((props as ListingItemCardJobProps).title).trim() !==
                "" && (
                <p className="text-sm text-[#111827] truncate">
                  {(props as ListingItemCardJobProps).title}
                </p>
              )}
            {(props as ListingItemCardJobProps).dateLine != null &&
              String((props as ListingItemCardJobProps).dateLine).trim() !==
                "" && (
                <p
                  className="truncate text-[12px] leading-[18px] text-[#6B7280]"
                  style={{ letterSpacing: 0 }}
                >
                  {(props as ListingItemCardJobProps).dateLine}
                </p>
              )}
            {(props as ListingItemCardJobProps).companyName && (
              <p className="text-sm text-[#374151] truncate">
                {(props as ListingItemCardJobProps).companyName}
              </p>
            )}
          </div>
          {(props as ListingItemCardJobProps).clientEmail?.trim() ? (
            <div
              className="flex min-w-0 shrink-0 items-center gap-1.5"
              style={{ color: "#6B7280", fontSize: 12 }}
            >
              <FiMail className="mb-[2px] shrink-0" size={12} aria-hidden />
              <span className="truncate">
                {(props as ListingItemCardJobProps).clientEmail}
              </span>
            </div>
          ) : null}
          <RequestOrJobFooter
            addressFooterLabel={(() => {
              const job = props as ListingItemCardJobProps;
              return (
                job.addressFooterLabel?.trim() ||
                job.location?.trim() ||
                undefined
              );
            })()}
            code={(props as ListingItemCardJobProps).code}
          />
        </>
      ) : (
        <>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <div className="flex items-center gap-2">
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
              {!!props.clientId && (
                <StatusBadge
                  status={clientStatus as StatusBadgeStatus}
                  label={clientStatusLabel}
                  showCircleOnly={true}
                />
              )}
            </div>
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
