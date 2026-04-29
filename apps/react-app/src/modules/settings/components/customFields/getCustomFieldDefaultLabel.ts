import type { IntlShape } from "react-intl";
import type { CustomField, CustomFieldDefaultValue } from "./types";

function isNumberDefault(
  v: CustomFieldDefaultValue | undefined,
): v is { unit: string; value: number } {
  return (
    v != null &&
    typeof v === "object" &&
    "value" in v &&
    "unit" in v &&
    typeof (v as { value: unknown }).value === "number"
  );
}

function isAreaDefault(
  v: CustomFieldDefaultValue | undefined,
): v is { unit: string; width: number; length: number } {
  return (
    v != null &&
    typeof v === "object" &&
    "width" in v &&
    "length" in v &&
    "unit" in v
  );
}

/**
 * Second line in list row: "Default: …" per field type.
 */
export function getCustomFieldDefaultLabel(
  field: CustomField,
  formatMessage: IntlShape["formatMessage"],
): string {
  let value = "";
  const t = field.type;

  switch (t) {
    case "text": {
      const s =
        typeof field.default_value === "string" ? field.default_value.trim() : "";
      value = s || "—";
      break;
    }
    case "number": {
      if (isNumberDefault(field.default_value)) {
        const n = field.default_value;
        const line = [String(n.value), n.unit]
          .filter((x) => x != null && String(x).trim() !== "")
          .join(" ")
          .trim();
        value = line || "—";
      } else {
        value = "—";
      }
      break;
    }
    case "area": {
      if (isAreaDefault(field.default_value)) {
        const a = field.default_value;
        const dims = `${a.length} × ${a.width}`;
        value = a.unit ? `${dims} ${a.unit}` : dims;
      } else {
        value = "—";
      }
      break;
    }
    case "dropdown": {
      const def = field.options?.find((o) => o.is_default);
      if (def && def.value != null && String(def.value).trim() !== "") {
        value = String(def.value);
        break;
      }
      const opts =
        field.options
          ?.map((o) => (o.value == null ? "" : String(o.value).trim()))
          .filter(Boolean) ?? [];
      value = opts.length > 0 ? opts.join(", ") : "—";
      break;
    }
    case "boolean": {
      const v = field.default_value;
      const isNo =
        v === 0 ||
        v === false ||
        v === "0" ||
        (typeof v === "string" && v.toLowerCase() === "false");
      value = isNo
        ? formatMessage({ id: "settings.customFields.no" })
        : formatMessage({ id: "settings.customFields.yes" });
      break;
    }
    default:
      value = "—";
  }
  return formatMessage(
    { id: "settings.customFields.listDefaultLine" },
    { value },
  );
}
