export interface NoteImage {
  id: string;
  url: string;
  name: string;
  size?: string | number;
  file?: File;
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
  related_links?: Record<string, unknown>;
}
