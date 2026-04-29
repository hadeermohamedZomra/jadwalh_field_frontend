import type { IntlShape } from "react-intl";
import type { CustomField } from "./types";

/**
 * Second line in list row: "Default: …" per field type.
 */
export function getCustomFieldDefaultLabel(
  field: CustomField,
  formatMessage: IntlShape["formatMessage"],
): string {
  let value = "";
  switch (field.fieldType) {
    case "text": {
      const t = field.defaultText?.trim() ?? "";
      value = t || "—";
      break;
    }
    case "numeric": {
      const n = [field.defaultNumeric, field.defaultUnit]
        .filter((x) => x != null && String(x).trim() !== "")
        .join(" ")
        .trim();
      value = n || "—";
      break;
    }
    case "area": {
      const l = field.areaLength?.trim() ?? "";
      const w = field.areaWidth?.trim() ?? "";
      const u = field.areaUnit?.trim() ?? "";
      if (!l && !w && !u) {
        value = "—";
      } else {
        const dims =
          l && w ? `${l} × ${w}` : l || w || "—";
        value = u ? `${dims} ${u}` : dims;
      }
      break;
    }
    case "dropdown": {
      const def = field.defaultText?.trim();
      if (def) {
        value = def;
        break;
      }
      const opts = field.dropdownOptions?.map((o) => o.trim()).filter(Boolean) ?? [];
      value = opts.length > 0 ? opts.join(", ") : "—";
      break;
    }
    case "boolean":
      value =
        field.booleanDefault === "no"
          ? formatMessage({ id: "settings.customFields.no" })
          : formatMessage({ id: "settings.customFields.yes" });
      break;
    default:
      value = "—";
  }
  return formatMessage(
    { id: "settings.customFields.listDefaultLine" },
    { value },
  );
}
