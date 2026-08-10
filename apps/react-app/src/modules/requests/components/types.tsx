export interface RequestNoteImage {
    id: string;
    url: string;
    name: string;
    /** Present when image was added in the browser (for multipart submit). */
    file?: File;
  }
  
  export interface RequestNote {
    id: string;
    content: string;
    images?: RequestNoteImage[];
  }
  
  export interface NoteFormData {
    content: string;
    newImageItems: Array<{ file: File; url: string }>;
    existingImages: RequestNoteImage[];
  }
  
  export interface NoteFormValues {
    content: string;
  }
  
  export interface RejectedFile {
    name: string;
    size: number;
    reason: string;
  }
  
  export type UploadProgressMap = Record<string, number>;
  
  export interface NoteModalProps {
    isOpen: boolean;
    editNote: RequestNote | null;
    onClose: () => void;
    onSave: (data: NoteFormData, noteId?: string) => void;
  }
  
  /** Single attachment for a product (url/name for display, file for multipart submit). */
  export interface ProductAttachment {
    /** Client-side id for FileUpload rows and multipart upload progress (stable across edit). */
    id?: string;
    url: string;
    name: string;
    /** Byte size or formatted string — kept for FileUpload display when re-opening the modal. */
    size?: string | number;
    file?: File;
    /** During service-request multipart save — same pattern as note modal / `UploadedFile`. */
    uploadStatus?: "uploading" | "error";
    uploadProgress?: number;
  }

  export interface ProductServiceItem {
    id: string;
    /** Catalog id from GET .../products-and-services (sent as product_id on save). */
    productId?: number;
    /**
     * When `is_private` is true, sent as multipart `item_type` (API: 1 = product, 2 = service).
     * Defaults to 1 when omitted.
     */
    item_type?: 1 | 2;
    /** Typed/private product name when no catalog item is selected. */
    name?: string;
    /** True when the line should be submitted as a private typed product. */
    is_private?: boolean;
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
    /** Sent as `unit_cost` on job create (multipart). */
    unitCost?: number;
    /** Sent as `markup` on job create (multipart). */
    markupPercent?: number;
    /** Attachments (url/name for display; file when added in browser for submit). */
    attachments?: ProductAttachment[];
    /**
     * When true (edit flow), submit `remove_image` for this line — same as settings product modal
     * when the user clears an image that existed on the request.
     */
    removeProductImage?: boolean;
    /** Invoice add/edit form only: service date for the line (yyyy-mm-dd). */
    serviceDate?: string;
    /** Invoice lines copied from a job visit (sent as `visit_id` on save). */
    visitId?: number;
    /** Builder/detail payloads may already include service duration in minutes. */
    service_duration?: number | string | null;
  }
  
  export interface ProductServiceFormData {
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
    unitCost?: number;
    markupPercent?: number;
  }

  export interface AddServiceProductCreateDraft extends ProductServiceFormData {
    name: string;
    /** 1 = product, 2 = service — used when creating catalog rows from a typed line. */
    item_type?: 1 | 2;
    /** Quote optional line flags preserved through catalog create flow. */
    is_optional?: boolean;
    is_selected?: boolean;
    /** Attachments to preserve when continuing the flow after catalog creation. */
    attachments?: ProductAttachment[];
    /** New image file to preserve when continuing the flow after catalog creation. */
    imageFile?: { file: File; url: string } | null;
    /** Preserve edit-mode image deletion when continuing the flow after catalog creation. */
    remove_image?: boolean;
  }

  /** Payload from Add Service Product modal including optional image files and attachments */
  export interface AddServiceProductSavePayload extends ProductServiceFormData {
    /** Selected row from products-and-services list. */
    productId?: number;
    /** Typed/private product name when no catalog item is selected. */
    name?: string;
    /** True when backend should treat the typed name as a request/job private item. */
    is_private?: boolean;
    /** When private: API `item_type` (1 = product, 2 = service). Defaults to 1. */
    item_type?: 1 | 2;
    /** New image file to upload (multipart field `image`), same pattern as settings product modal. */
    imageFile?: { file: File; url: string } | null;
    /** When true, backend should remove the line’s product image (edit: had a saved image, user cleared it). */
    remove_image?: boolean;
    /** Attachments to store on the product (url/name + file when new). */
    attachments?: ProductAttachment[];
    /** Quote line: mark as optional. */
    is_optional?: boolean;
    /** Quote line: selected by default when optional. */
    is_selected?: boolean;
    /** Invoice line service date (yyyy-mm-dd). */
    serviceDate?: string;
    module?: "client" | "service_request" | "job" | "quote";
    module_id?: string;
  }

  export interface productServiceFormData {
    quantity: number;
    unit_Price: number;
    unit_cost?: number;
    markup?: number;
    description: string;
    title: string;
    name?: string;
    is_private?: boolean;
    item_type?: 1 | 2;
    image?: ProductAttachment;
    module: "client" | "service_request" | "job" | "quote";
    module_id: string;
    remove_image?: boolean;
    /** Catalog id (products-and-services). Show API may send `product_and_service_id` instead. */
    product_id?: number;
    product_and_service_id?: number;
    is_optional?: boolean;
    is_selected?: boolean;
  }
  
  export interface ProductServiceFormValues {
    productId: number | string;
    description: string;
    qty: number;
    unitPrice: number;
    unitCost?: number | string;
    markupPercent?: number | string;
    /** Line total (qty × unit price); editable and kept in sync with cost/markup/qty. */
    lineTotal: number;
    /** Server-only: maps API `attachments` / `attachments.N` on the product line. */
    attachments: string;
    /** Quote optional line flag (only used when showQuoteOptionalControls). */
    is_optional?: boolean;
    /** Quote optional line selected-by-default (only when is_optional). */
    is_selected?: boolean;
  }
