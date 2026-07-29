/**
 * Shared TypeScript types for API responses
 */

export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  success?: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    limit: number;
    total: number;
  };
}

export interface ValidationError {
  [field: string]: string[];
}

export interface ApiError {
  message: string;
  errors?: ValidationError;
  status?: number;
}

// User types
export interface User {
  id: number;
  name: string;
  email: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateUserDto {
  name: string;
  email: string;
  password?: string;
}

export interface UpdateUserDto {
  name?: string;
  email?: string;
}

// Client Hub profile types
export interface ClientHubTitle {
  key: number;
  value: string;
}

export interface ClientHubClient {
  uuid: string | null;
  title: ClientHubTitle | null;
  first_name: string;
  last_name: string;
  email: string;
}

export interface ClientHubSettings {
  show_quotes_invoices_menu: boolean;
  require_signature_on_approval: boolean;
  allow_request_changes_on_quote: boolean;
  show_scheduled_appointment: boolean;
}

export interface Currency {
  symbol: string;
  code: string;
}
export interface ClientHubBusiness {
  company_name: string;
  logo_url: string;
}
export interface ClientHubProfileResponse {
  client: ClientHubClient;
  settings: ClientHubSettings;
  business: ClientHubBusiness;
  currency: Currency;
}
