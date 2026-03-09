export interface NoteImage {
  id: string
  url: string
  name: string
  size?: string | number
}

export interface Note {
  id: string
  authorFirstName: string
  authorLastName: string
  authorAvatar?: string
  createdAt: string
  content: string
  images?: NoteImage[]
}

// Simpler note type used in AddRequestForm (no author metadata)
export type RequestNoteImage = NoteImage
export interface RequestNote {
  id: string
  content: string
  images?: RequestNoteImage[]
}
