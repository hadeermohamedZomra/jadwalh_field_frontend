import type { ProductServicesCatalogQueryParams } from "@/services/product-service";
import type {
  AddServiceProductCreateDraft,
  AddServiceProductSavePayload,
  ProductAttachment,
} from "../../types";

/** Initial values when opening the modal for editing an existing item */
export interface AddServiceProductInitialData {
  /**
   * Stable id for this row (e.g. `ProductServiceItem.id` on request/job forms). Used only to
   * tell hydration apart when catalog product + title match; omit when not available (e.g. some job flows).
   */
  lineId?: string;
  /** Catalog id from products-and-services (preferred for restoring the dropdown). */
  productId?: number;
  title: string;
  description: string;
  qty: number;
  unitPrice: number;
  unitCost?: number;
  markupPercent?: number;
  /** Existing attachments to show in the modal (url/name; file when re-editing with new file). */
  attachments?: ProductAttachment[];
  /** Quote line: optional line flag (edit hydrate). */
  is_optional?: boolean;
  /** Quote line: selected-by-default when optional (edit hydrate). */
  is_selected?: boolean;
}

export interface AddServiceProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: AddServiceProductSavePayload) => void;
  onCreateNewProduct?: (data: AddServiceProductCreateDraft) => void;
  catalogParams?: ProductServicesCatalogQueryParams;
  /** Controls visibility of the unit cost/markup dropdown; defaults to true. */
  showCosts?: boolean;
  /** When false, hides line image uploads (e.g. invoice form). Defaults to true. */
  showAttachments?: boolean;
  /** When false, catalog selection does not pull product image into attachments. Defaults to true. */
  showCatalogImage?: boolean;
  /**
   * When true (default), quantity is a whole number. Pass `false` to allow decimals
   * (e.g. legacy request flows).
   */
  integerQty?: boolean;
  /** When provided, form is pre-filled (edit mode) */
  initialData?: AddServiceProductInitialData | null;
  /** Server validation for this line item (same pattern as request NoteModal). */
  backendError?: unknown;
  onClearBackendError?: () => void;
  /**
   * When false, the modal stays open after Save; the parent should close on successful API/mutation.
   * Default true: calls `onClose()` after `onSave` (e.g. AddRequestForm adds a local line and closes).
   */
  closeModalOnSave?: boolean;
  /** Quote details page: show optional / selected-by-default controls. Default false. */
  showQuoteOptionalControls?: boolean;
}
