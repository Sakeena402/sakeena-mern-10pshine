export interface INote {
  _id: string
  userId: string
  title: string
  content: string
  tags: string[]
  collaborators: string[]
  isDeleted: boolean
  createdAt: string
  updatedAt: string
  bgColor?: string
  favorite?: boolean
  pinned?: boolean
  pinEnabled?: boolean
  archived?: boolean
  trashed?: boolean
}

export interface User {
  _id: string
  email: string
  username: string
  profileImage?: string | null
  createdAt?: string
  preferences?: {
    theme: "light" | "dark"
    defaultNoteBg: string
  }
}
