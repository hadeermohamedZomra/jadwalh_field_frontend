export interface RequestNoteImage {
    id: string;
    url: string;
    name: string;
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
  
  export interface ProductServiceItem {
    id: string;
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
  }
  
  export interface ProductServiceFormData {
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
  }
  
  export interface ProductServiceFormValues {
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
  }
  

