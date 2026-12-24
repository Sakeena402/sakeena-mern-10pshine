import { createContext } from "react"
import type { User } from "../types"

export interface AuthContextType {
  user: User | null
  setUser: (user: User | null) => void
  accessToken: string | null
  setAccessToken: (token: string | null) => void
  refreshAccessToken: () => Promise<string | null>
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (username: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)
