export type CustomFieldModuleId =
  | "client"
  | "address"
  | "quote"
  | "job"
  | "invoice"
  | "team";

/** PUT `/member/custom-fields/reorder` body. */
export type CustomFieldsReorderPayload = {
  entity_type: CustomFieldModuleId;
  custom_fields: number[];
};

/** Form / UI field type (`numeric` maps to API `number`). */
export type CustomFieldType =
  | "text"
  | "number"
  | "dropdown"
  | "area"
  | "boolean";

/** Values sent to / received from the API `type` field. */
export type CustomFieldApiType =
  | "text"
  | "number"
  | "boolean"
  | "area"
  | "dropdown";

export type DropdownOptionPayload = {
  /** Option row id from the API, when present. */
  id?: string;
  value: string | null;
  is_default: boolean;
};

/** One row in `options` when updating a dropdown custom field. */
export type CustomFieldDropdownOptionEditPayload = {
  id?: number | string;
  value: string | null;
  is_default: boolean;
};

/**
 * Partial JSON body for PUT update (edit modal). Shape depends on field type;
 * dropdown omits `options` when the option list is unchanged.
 */
export type CustomFieldEditPayload = {
  title: string;
  default_value?: CustomFieldDefaultValue;
  options?: CustomFieldDropdownOptionEditPayload[];
};

export type CustomFieldDefaultValue =
  | string
  | number
  | boolean
  | { unit: string; value: number }
  | { unit: string; width: number; length: number };

/**
 * Custom field as stored by the API (create / update / get).
 * `owner_entity_type` matches module id (e.g. `client`, `job`).
 */
export interface CustomField {
  id?: string;
  title: string;
  type: CustomFieldApiType;
  owner_entity_type: string;
  is_transferable: boolean;
  default_value?: CustomFieldDefaultValue;
  options?: DropdownOptionPayload[];
  status_key?: number;
  status_value?: string;
  type_value?: string;
  /** Set when normalizing list/detail; `status_key === 2` is also treated as archived. */
  archived?: boolean;
}

/** Per module: active vs archived (split from a flat API list). */
export interface CustomFieldsByArchive {
  unarchived: CustomField[];
  archived: CustomField[];
}
