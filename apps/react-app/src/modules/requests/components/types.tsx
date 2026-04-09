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
    /** Existing line id from API (multipart `products[i][id]` on job / request update). */
    serverLineId?: number;
    /** Catalog id from GET .../products-and-services (sent as product_id on save). */
    productId?: number;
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
  }
  
  export interface ProductServiceFormData {
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
    unitCost?: number;
    markupPercent?: number;
  }

  /** Payload from Add Service Product modal including optional image files and attachments */
  export interface AddServiceProductSavePayload extends ProductServiceFormData {
    /** Selected row from products-and-services list. */
    productId: number;
    /** New image file to upload (multipart field `image`), same pattern as settings product modal. */
    imageFile?: { file: File; url: string } | null;
    /** When true, backend should remove the line’s product image (edit: had a saved image, user cleared it). */
    remove_image?: boolean;
    /** Attachments to store on the product (url/name + file when new). */
    attachments?: ProductAttachment[];
    module?: "client" | "service_request" | "job";
    module_id?: string;
  }

  export interface productServiceFormData {
    quantity: number;
    unit_Price: number;
    unit_cost?: number;
    markup?: number;
    description: string;
    title: string;
    image?: ProductAttachment;
    module: "client" | "service_request" | "job";
    module_id: string;
    remove_image?: boolean;
    /** Catalog id (products-and-services). Show API may send `product_and_service_id` instead. */
    product_id: number;
    product_and_service_id?: number;
  }
  
  export interface ProductServiceFormValues {
    productId: number;
    description: string;
    qty: number;
    unitPrice: number;
    unitCost?: number | string;
    markupPercent?: number | string;
    /** Line total (qty × unit price); editable and kept in sync with cost/markup/qty. */
    lineTotal: number;
    /** Server-only: maps API `attachments` / `attachments.N` on the product line. */
    attachments: string;
  }
  

