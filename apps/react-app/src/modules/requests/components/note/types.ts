import type { NoteRelatedLinks } from "./noteRelatedLinks";

export type { NoteRelatedLinks } from "./noteRelatedLinks";

export interface NoteImage {
  id: string;
  url: string;
  name: string;
  size?: string | number;
  /** Set when image was added in the browser (for multipart submit). */
  file?: File;
  /** During service-request multipart save — same pattern as `UploadedFile` / note modal. */
  uploadStatus?: "uploading" | "error";
  uploadProgress?: number;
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
  related_links?: NoteRelatedLinks;
}

export interface NoteFormData {
  content: string;
  images: NoteImage[];
  related_links?: NoteRelatedLinks;
  id?: string;
}

// Simpler note type used in AddRequestForm (no author metadata)
export type RequestNoteImage = NoteImage;
export interface RequestNote {
  id: string;
  content: string;
  attachments?: RequestNoteImage[];
  related_links?: NoteRelatedLinks;
  /**
   * Server attachment ids the user removed in the note modal (edit request flow).
   * Sent as `delete_attachments` on service-request update so the API can drop files.
   */
  deletedAttachmentIds?: string[];
}
