export interface Invoice {
  id: string;
  number: string;
  status_key: number;
  status_value: string;
  status_label: string;
  title: string;
  due_date: string;
  location: string;
  total: string;
  uuid: string;
  billing_address: Address;
}

export interface InvoicesFilters {
  search?: string;
  status?: string;
}

export interface Address {
  title: string;
  city: string;
  street: string;
  province: string;
}
