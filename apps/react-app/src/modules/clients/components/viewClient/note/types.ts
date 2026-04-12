export interface NoteImage {
  id: string
  url: string
  name: string
  size?: string | number
}

import type { NoteRelatedLinks } from "@/modules/requests/components/note/types"

export interface Note {
  id: string
  authorFirstName: string
  authorLastName: string
  authorAvatar?: string
  createdAt: string
  content: string
  attachments?: NoteImage[]
  images?: NoteImage[]
  related_links?: NoteRelatedLinks
}
