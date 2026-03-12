export type ItemType = "product" | "service";
export type BookingType = "job" | "assessment";

export interface ProductServiceSettingsFormValues {
  itemType: ItemType | "";
  name: string;
  description: string;
  cost: number;
  markupPercent: number;
  unitPrice: number;
  exemptFromTax: boolean;
  onlineBooking: boolean;
  bookServiceAs: BookingType;
  serviceDuration: string;
  allowQuantity: boolean;
  minQuantity: number;
  maxQuantity: number;
}

export interface ProductServiceSettingsPayload
  extends ProductServiceSettingsFormValues {
  imageFile?: { file: File; url: string } | null;
}

export interface ProductServiceSettingsInitialData {
  itemType: ItemType;
  name: string;
  description: string;
  cost: number;
  markupPercent: number;
  unitPrice: number;
  exemptFromTax: boolean;
  onlineBooking: boolean;
  bookServiceAs: BookingType;
  serviceDuration: string;
  allowQuantity: boolean;
  minQuantity: number;
  maxQuantity: number;
  imageFile?: { file: File; url: string } | null;
}
