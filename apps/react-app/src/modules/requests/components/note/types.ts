export interface NoteImage {
  id: string;
  url: string;
  name: string;
  size?: string | number;
  /** Set when image was added in the browser (for multipart submit). */
  file?: File;
}

export interface Note {
  id: string;
  authorFirstName: string;
  authorLastName: string;
  authorAvatar?: string;
  createdAt: string;
  content: string;
  attachments?: NoteImage[];
  images?: NoteImage[];
  linkTo?: string[];
}

export interface NoteFormData {
  content: string;
  images: NoteImage[];
  linkTo?: string[];
  id?: string;
}

// Simpler note type used in AddRequestForm (no author metadata)
export type RequestNoteImage = NoteImage;
export interface RequestNote {
  id: string;
  content: string;
  images?: RequestNoteImage[];
}
