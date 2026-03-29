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
  /** String ids `"1"` | `"2"` | `"3"` to match note modal checkboxes. */
  related_links?: string[];
}

export interface NoteFormData {
  content: string;
  images: NoteImage[];
  related_links?: string[];
  id?: string;
}

// Simpler note type used in AddRequestForm (no author metadata)
export type RequestNoteImage = NoteImage;
export interface RequestNote {
  id: string;
  content: string;
  attachments?: RequestNoteImage[];
  related_links?: string[];
  /**
   * Server attachment ids the user removed in the note modal (edit request flow).
   * Sent as `delete_attachments` on service-request update so the API can drop files.
   */
  deletedAttachmentIds?: string[];
}
