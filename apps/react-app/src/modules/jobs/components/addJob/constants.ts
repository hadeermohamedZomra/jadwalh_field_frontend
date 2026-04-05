export interface AddJobFormData {
  name: string;
  client_id: string;
  address_id: string;
  /** Job number digits only (no `#`; prefix is visual in the field). */
  number: string;
  user_id: string;
}

export const JOB_FORM_DEFAULT_VALUES: AddJobFormData = {
  name: "",
  client_id: "",
  address_id: "",
  number: "",
  user_id: "",
};
