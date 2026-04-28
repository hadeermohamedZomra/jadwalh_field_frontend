export type CustomFieldModuleId =
  | "client"
  | "property"
  | "quote"
  | "job"
  | "invoice"
  | "team";

export type CustomFieldType =
  | "text"
  | "numeric"
  | "dropdown"
  | "area"
  | "boolean";

export interface CustomField {
  id: string;
  moduleId: CustomFieldModuleId;
  name: string;
  appliesTo: string;
  transferable: boolean;
  fieldType: CustomFieldType;
  defaultText?: string;
  defaultNumeric?: string;
  defaultUnit?: string;
  areaLength?: string;
  areaWidth?: string;
  areaUnit?: string;
  dropdownOptions?: string[];
  booleanDefault?: "yes" | "no";
}
