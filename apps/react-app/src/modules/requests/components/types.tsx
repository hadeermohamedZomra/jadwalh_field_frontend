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
    url: string;
    name: string;
    file?: File;
  }

  export interface ProductServiceItem {
    id: string;
    /** Catalog id from GET .../products-and-services (sent as product_id on save). */
    productId?: number;
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
    /** Attachments (url/name for display; file when added in browser for submit). */
    attachments?: ProductAttachment[];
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
    imageFiles?: Array<{ file: File; url: string }>;
    /** Attachments to store on the product (url/name + file when new). */
    attachments?: ProductAttachment[];
  }
  
  export interface ProductServiceFormValues {
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
    unitCost?: number | string;
    markupPercent?: number | string;
    /** Server-only: maps API `attachments` / `attachments.N` on the product line. */
    attachments: string;
  }
  

