import type {
  CustomField,
  CustomFieldApiType,
  CustomFieldModuleId,
  CustomFieldDefaultValue,
  DropdownOptionPayload,
} from "./types";

const APP_MODULE_IDS: CustomFieldModuleId[] = [
  "client",
  "address",
  "quote",
  "job",
  "invoice",
  "users",
];
const isAppModuleId = (s: string): s is CustomFieldModuleId =>
  (APP_MODULE_IDS as string[]).includes(s);

/** API may use `address` or `property` for the same module; app id is `address`. */
const BACKEND_MODULE_KEY_TO_APP: Record<string, CustomFieldModuleId> = {
  client: "client",
  address: "address",
  property: "address",
  quote: "quote",
  job: "job",
  invoice: "invoice",
  users: "users",
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return v != null && typeof v === "object" && !Array.isArray(v);
}

function isEntityGroupObject(o: Record<string, unknown>): boolean {
  return Object.keys(o).some((k) => k in BACKEND_MODULE_KEY_TO_APP);
}

/**
 * Unwraps list GET body: `{ data: { client: [], job: [] } }`, double-wrapped
 * `data.data`, or flat `{ client: [] }`.
 */
function extractEntityGroups(body: unknown): Record<string, unknown> | null {
  if (!isRecord(body)) {
    return null;
  }
  if (isEntityGroupObject(body)) {
    return body;
  }
  let cur: unknown = body;
  for (let d = 0; d < 3; d++) {
    if (isRecord(cur) && isEntityGroupObject(cur)) {
      return cur;
    }
    if (isRecord(cur) && "data" in cur) {
      cur = cur.data;
    } else {
      break;
    }
  }
  return isRecord(cur) && isEntityGroupObject(cur) ? cur : null;
}

type ApiDropdownOption = {
  id?: string | number;
  value: string | null;
  is_default: boolean;
};

type ApiCustomField = {
  id: number | string;
  title: string;
  type?: string;
  /** List/detail may use this instead of `type`. */
  type_key?: string;
  type_value?: string;
  is_transferable: boolean;
  status_key?: number;
  status_value?: string;
  default_value?: CustomFieldDefaultValue | null;
  options?: ApiDropdownOption[];
};

function readApiFieldType(
  r: Record<string, unknown> & ApiCustomField,
): CustomFieldApiType {
  const t =
    (typeof r.type_key === "string" && r.type_key) ||
    (typeof r.type === "string" && r.type) ||
    "text";
  return t as CustomFieldApiType;
}

function mapOptions(
  options: ApiDropdownOption[] | undefined,
): DropdownOptionPayload[] | undefined {
  if (!options?.length) {
    return undefined;
  }
  return options.map((o) => ({
    ...(o.id != null && { id: String(o.id) }),
    value: o.value,
    is_default: o.is_default,
  }));
}

/**
 * `status_key` 1 = active (unarchived), 2 = archived. Unknown → treat as active.
 */
function archivedFromStatusKey(statusKey: number | undefined): boolean {
  return statusKey === 2;
}

/** Map a single API `owner_entity_type` value to an app module id. */
function mapRawOwnerEntityType(oet: unknown): CustomFieldModuleId | undefined {
  if (oet == null) return undefined;
  const s =
    typeof oet === "string"
      ? oet.trim()
      : typeof oet === "number" && Number.isFinite(oet)
        ? String(oet)
        : "";
  if (!s) return undefined;
  const fromMap = BACKEND_MODULE_KEY_TO_APP[s];
  if (fromMap) return fromMap;
  if (isAppModuleId(s)) return s;
  return undefined;
}

/**
 * True when the field’s true owner (from API `owner_entity_type`, mapped) matches the
 * settings card module (e.g. title click / edit allowed only when equal).
 */
export function ownerEntityTypeMatchesModule(
  ownerEntityType: string,
  moduleType: CustomFieldModuleId,
): boolean {
  return mapRawOwnerEntityType(ownerEntityType) === moduleType;
}

/** True owner module: body `owner_entity_type` first, then list key / detail fallback. */
function resolveItemOwnerEntityModule(
  r: Record<string, unknown>,
  ownerKeyOverride?: string,
  moduleIdOverride?: CustomFieldModuleId,
): CustomFieldModuleId {
  const fromBody = mapRawOwnerEntityType(r.owner_entity_type);
  if (fromBody != null) {
    return fromBody;
  }
  if (ownerKeyOverride) {
    const m = BACKEND_MODULE_KEY_TO_APP[ownerKeyOverride];
    if (m) return m;
  }
  if (moduleIdOverride) {
    return moduleIdOverride;
  }
  return "client";
}

/**
 * One field as returned in grouped lists or single-GET (after unwrapping).
 */
export function normalizeCustomFieldFromApi(
  raw: unknown,
  ownerKeyOverride?: string,
  moduleIdOverride?: CustomFieldModuleId,
  /** Grouped list only: section key of the array this item came from (`client`, `job`, …). */
  listSectionModule?: CustomFieldModuleId,
): CustomField {
  if (!isRecord(raw)) {
    return {
      title: "",
      type: "text" as const,
      owner_entity_type: "client",
      is_transferable: false,
    };
  }
  const r = raw as Record<string, unknown> & ApiCustomField;
  const statusKey = typeof r.status_key === "number" ? r.status_key : undefined;
  const trueOwner = resolveItemOwnerEntityModule(r, ownerKeyOverride, moduleIdOverride);
  const isArchived = archivedFromStatusKey(statusKey);
  const apiType = readApiFieldType(r);
  return {
    id: r.id != null ? String(r.id) : undefined,
    title: String(r.title ?? ""),
    type: apiType,
    owner_entity_type: trueOwner,
    ...(listSectionModule != null
      ? { list_section_module: listSectionModule }
      : {}),
    is_transferable: Boolean(r.is_transferable),
    default_value: r.default_value == null ? undefined : r.default_value,
    options: mapOptions(r.options as ApiDropdownOption[] | undefined),
    ...(isArchived ? { archived: true } : {}),
    type_value: r.type_value,
    status_key: statusKey,
    status_value: r.status_value,
  };
}

function unwrapDataPayload(body: unknown): unknown {
  if (isRecord(body) && "data" in body && (body as { data: unknown }).data != null) {
    return (body as { data: unknown }).data;
  }
  return body;
}

/**
 * Unwraps GET-by-id: `{ data: { type_key, … } }` and nested `data.data` if present.
 */
function unwrapDetailToFieldRecord(body: unknown): unknown {
  let cur: unknown = body;
  for (let i = 0; i < 4; i++) {
    if (isRecord(cur) && (("type_key" in cur && cur.type_key != null) || "type" in cur)) {
      return cur;
    }
    if (isRecord(cur) && "id" in cur && "title" in cur) {
      return cur;
    }
    if (isRecord(cur) && "data" in cur && (cur as { data: unknown }).data != null) {
      cur = (cur as { data: unknown }).data;
    } else {
      break;
    }
  }
  return unwrapDataPayload(body);
}

/**
 * Flattens grouped GET `/custom-fields` into `CustomField[]` with
 * `owner_entity_type` and `archived` set for existing grouping helpers.
 */
export function parseCustomFieldsListResponse(axiosData: unknown): CustomField[] {
  const groups = extractEntityGroups(axiosData);
  if (!groups) {
    return [];
  }
  const out: CustomField[] = [];
  for (const [backendKey, list] of Object.entries(groups)) {
    if (!Array.isArray(list) || list.length === 0) {
      continue;
    }
    const modId = BACKEND_MODULE_KEY_TO_APP[backendKey];
    if (!modId) {
      continue;
    }
    for (const item of list) {
      out.push(normalizeCustomFieldFromApi(item, backendKey, modId, modId));
    }
  }
  return out;
}

/**
 * Flattens module-scoped GET `/custom-fields/module/:module` into `CustomField[]`.
 * Expected shape is usually `{ data: [{ id, type_key, ... }] }`.
 */
export function parseCustomFieldsModuleListResponse(
  axiosData: unknown,
  moduleId: CustomFieldModuleId,
): CustomField[] {
  const payload = unwrapDataPayload(axiosData);
  if (!Array.isArray(payload)) {
    return [];
  }
  return payload.map((item) =>
    normalizeCustomFieldFromApi(item, moduleId, moduleId, moduleId),
  );
}

/**
 * GET `/custom-fields/:id` may return the field, `{ data: { type_key, … } }`, or
 * with `type` / `type_key` and optional `owner_entity_type` from the server.
 * Pass `moduleIdOverride` when the detail has no `owner_entity_type` (edit modal
 * must still know the module: client, job, …).
 */
export function parseCustomFieldDetailResponse(
  axiosData: unknown,
  moduleIdOverride?: CustomFieldModuleId,
): CustomField {
  const fieldRecord = unwrapDetailToFieldRecord(axiosData);
  return normalizeCustomFieldFromApi(
    fieldRecord,
    undefined,
    moduleIdOverride,
  );
}
