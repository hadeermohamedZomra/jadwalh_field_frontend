export type ItemType = "product" | "service";
export type ItemTypeApiValue = 1 | 2;
export type BookingType = "job" | "assessment";

/**
 * Form values use the same keys as the API for efficient error handling:
 * API validation errors (e.g. item_type, name) map directly to setError(field, message).
 */
export interface ProductServiceSettingsFormValues {
  item_type: ItemType | "";
  name: string;
  description: string;
  cost: number;
  /** Markup percentage as entered in the settings form and sent to the API. */
  markup: number;
  unit_price: number;
  is_exempt_from_tax: boolean;
  is_online_booking_enabled: boolean;
  booking_type: BookingType;
  service_duration: string;
  allow_quantity_selection: boolean;
  min_quantity: number;
  max_quantity: number;
}

export interface ProductServiceSettingsPayload
  extends Omit<ProductServiceSettingsFormValues, "item_type"> {
  item_type: ItemType | ItemTypeApiValue;
  imageFile?: { file: File; url: string } | null;
  /** When true, request backend to remove the product image (edit only). */
  remove_image?: boolean;
  module?: number;
  module_id?: string;
}
