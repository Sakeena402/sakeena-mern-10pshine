"use client"

import type React from "react"
import { useState, useEffect, type ReactNode } from "react"
import type { User } from "../types"
import { AuthContext } from "./auth-context"

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
    const [accessToken, setAccessToken] = useState<string | null>(
    localStorage.getItem("accessToken")
  )
  const [isLoading, setIsLoading] = useState(true)

  // Load from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken")
    const storedUser = localStorage.getItem("user")
    if (storedToken && storedUser) {
      setAccessToken(storedToken)
      setUser(JSON.parse(storedUser))
    }
    setIsLoading(false)
  }, [])

const login = async (email: string, password: string) => {
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed");
    }

    setAccessToken(data.accessToken);
    setUser(data.user);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("user", JSON.stringify(data.user));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Login failed"
    console.error("Login error:", message)
    throw new Error(message)
  }
};

const signup = async (username: string, email: string, password: string) => {
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Signup failed");
    }

    setAccessToken(data.accessToken);
    setUser(data.user);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("user", JSON.stringify(data.user));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Signup failed"
    console.error("Signup error:", message)
    throw new Error(message)
  }
};


  const logout = async () => {
    try {
      const response = await fetchWithAuth(`${import.meta.env.VITE_API_URL}/auth/logout`, {
        method: "POST",
      })
      if (!response.ok) {
        throw new Error(`Logout failed with status ${response.status}`)
      }
    } catch (error) {
      console.error("Logout request failed:", error)
    } finally {
      setUser(null)
      setAccessToken(null)
      localStorage.removeItem("accessToken")
      localStorage.removeItem("refreshToken")
      localStorage.removeItem("user")
    }
  }

 const refreshAccessToken = async (): Promise<string | null> => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      })

      if (!res.ok) throw new Error("Failed to refresh token")

      const data = await res.json()
      localStorage.setItem("accessToken", data.accessToken)
      setAccessToken(data.accessToken)
      return data.accessToken
    } catch (err) {
      console.error("Token refresh failed:", err)
      setAccessToken(null)
      localStorage.removeItem("accessToken")
      return null
    }
  }

  // ✅ Auto refresh token every 14 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      refreshAccessToken()
    }, 14 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  // ✅ Fetch wrapper with auto refresh
  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("accessToken")

    let res = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: token ? `Bearer ${token}` : "",
      },
      credentials: "include",
    })

    if (res.status === 401) {
      const newToken = await refreshAccessToken()
      if (newToken) {
        res = await fetch(url, {
          ...options,
          headers: {
            ...options.headers,
            Authorization: `Bearer ${newToken}`,
          },
          credentials: "include",
        })
      }
    }

    return res
  }

  return (
    <AuthContext.Provider value={{ user, setUser, accessToken, setAccessToken, refreshAccessToken, fetchWithAuth, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
