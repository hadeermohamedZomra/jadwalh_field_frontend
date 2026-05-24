import type { IntlShape } from "react-intl";
import { useIntl } from "react-intl";
import type {
  ClientCustomFieldViewRow,
  CustomFieldJsonValue,
} from "@/services/types";

const EM_DASH = "—";

function isBlankString(s: string): boolean {
  return s.trim() === "";
}

function formatDropdownAnswer(field: ClientCustomFieldViewRow): string {
  const raw = field.value;
  const ids = Array.isArray(raw)
    ? raw.map((x) => String(x).trim()).filter((x) => x !== "")
    : [];
  if (ids.length === 0) return EM_DASH;
  const labels = ids
    .map((id) => {
      const opt = field.options.find((o) => String(o.id) === id);
      if (!opt || opt.value == null) return null;
      const t = String(opt.value);
      return isBlankString(t) ? null : t;
    })
    .filter((x): x is string => x != null);
  return labels.length > 0 ? labels.join(", ") : EM_DASH;
}

function formatNumberAnswer(value: CustomFieldJsonValue): string {
  if (value != null && typeof value === "object" && !Array.isArray(value)) {
    const o = value as Record<string, unknown>;
    const num = o.value != null ? String(o.value).trim() : "";
    const unit = o.unit != null ? String(o.unit).trim() : "";
    if (isBlankString(num) && isBlankString(unit)) return EM_DASH;
    if (isBlankString(unit)) return num || EM_DASH;
    if (isBlankString(num)) return unit;
    return `${num} ${unit}`;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string") {
    const t = value.trim();
    return t !== "" ? t : EM_DASH;
  }
  return EM_DASH;
}

function formatAreaAnswer(value: CustomFieldJsonValue): string {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return EM_DASH;
  }
  const o = value as Record<string, unknown>;
  const width = o.width != null ? String(o.width).trim() : "";
  const length = o.length != null ? String(o.length).trim() : "";
  const unit = o.unit != null ? String(o.unit).trim() : "";
  if (isBlankString(width) && isBlankString(length) && isBlankString(unit)) {
    return EM_DASH;
  }
  const hasDims = !isBlankString(width) && !isBlankString(length);
  if (hasDims) {
    return unit !== ""
      ? `${length} × ${width} ${unit}`
      : `${length} × ${width}`;
  }
  return (
    [length, width, unit].filter((p) => !isBlankString(p)).join(" ") || EM_DASH
  );
}

function formatBooleanAnswer(
  value: CustomFieldJsonValue,
  intl: IntlShape,
): string {
  if (value === null || value === undefined) return EM_DASH;
  const truthy =
    value === true ||
    value === 1 ||
    value === "1" ||
    value === "true" ||
    value === "True";
  return intl.formatMessage({
    id: truthy ? "settings.customFields.yes" : "settings.customFields.no",
  });
}

function formatTextAnswer(value: CustomFieldJsonValue): string {
  if (typeof value === "string") {
    const t = value.trim();
    return t !== "" ? t : EM_DASH;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return EM_DASH;
}

function formatCustomFieldAnswer(
  field: ClientCustomFieldViewRow,
  intl: IntlShape,
): string {
  const type = String(field.type_key ?? "").toLowerCase();
  const v = field.value;

  switch (type) {
    case "dropdown":
      return formatDropdownAnswer(field);
    case "number":
      return formatNumberAnswer(v);
    case "area":
      return formatAreaAnswer(v);
    case "boolean":
      return formatBooleanAnswer(v, intl);
    case "text":
      return formatTextAnswer(v);
    default:
      if (v === null || v === undefined) return EM_DASH;
      if (
        typeof v === "string" ||
        typeof v === "number" ||
        typeof v === "boolean"
      ) {
        return String(v);
      }
      if (Array.isArray(v)) return v.map(String).join(", ") || EM_DASH;
      try {
        return JSON.stringify(v);
      } catch {
        return EM_DASH;
      }
  }
}

export interface ViewCustomFieldsProps {
  fields: ClientCustomFieldViewRow[];
  /** react-intl message id for the section header */
  sectionTitleId?: string;
}

export function ViewCustomFields({
  fields,
  sectionTitleId = "client.details.customFieldsTitle",
}: ViewCustomFieldsProps) {
  const intl = useIntl();
  if (!fields?.length) return null;

  return (
    <div className="w-full rounded-lg border-[0.5px] border-[#3C3C434A] bg-[#F9FAFB]">
      <div className="rounded-t-lg border-b border-[#3C3C434A] px-4 py-3 min-h-[48px]">
        <h3 className="m-0 text-sm font-semibold text-[#111827]">
          {intl.formatMessage({ id: sectionTitleId })}
        </h3>
      </div>
      <dl className="m-0 px-4 py-0 overflow-y-auto max-h-[400px]">
        {fields.map((field) => (
          <div
            key={String(field.id)}
            className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline sm:gap-4"
          >
            <dt className="text-xs text-[#6B7280] shrink-0 truncate">
              {field.title}
            </dt>
            <dd className="m-0 break-words text-sm text-[#111827] sm:text-end truncate">
              {formatCustomFieldAnswer(field, intl)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
