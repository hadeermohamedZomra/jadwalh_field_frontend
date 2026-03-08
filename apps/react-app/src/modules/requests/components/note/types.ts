export interface NoteImage {
  id: string
  url: string
  name: string
  size?: number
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
