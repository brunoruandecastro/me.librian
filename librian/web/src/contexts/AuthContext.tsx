"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { API_URLS } from '@/config/apis'

export interface User {
  id: string
  email: string
  name: string
  picture?: string
  emailVerified: boolean
  hasPassword: boolean
  handle?: string | null
  bio?: string | null
  publicShelf?: boolean
  handleChangeAvailableAt?: string | null
  previousHandle?: string | null
}

export interface UpdateProfileInput {
  name: string
  picture?: string
  handle?: string
  bio?: string
  publicShelf?: boolean
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (token: string) => Promise<void>
  loginWithPassword: (email: string, password: string) => Promise<void>
  requestMagicLink: (email: string, name?: string) => Promise<{ message: string; magicLinkUrl?: string }>
  setPassword: (setupToken: string, password: string) => Promise<void>
  updateProfile: (data: UpdateProfileInput) => Promise<User>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  requestPasswordReset: (email: string) => Promise<{ message: string; magicLinkUrl?: string }>
  confirmPasswordReset: (token: string, newPassword: string) => Promise<void>
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const API_BASE = API_URLS.INTERNAL

async function extractErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json()
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message
    }
  } catch {
    // ignore non-JSON body
  }
  return fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const handleUnauthorized = () => {
      localStorage.removeItem('auth_token')
      setToken(null)
      setUser(null)
      setLoading(false)
    }
    window.addEventListener('librian:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('librian:unauthorized', handleUnauthorized)
  }, [mounted])

  useEffect(() => {
    if (!mounted) return

    const savedToken = localStorage.getItem('auth_token')
    if (savedToken) {
      fetch(`${API_BASE}/auth/profile`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((response) => {
          if (response.ok) return response.json()
          localStorage.removeItem('auth_token')
          throw new Error('Token inválido')
        })
        .then((userData) => {
          setToken(savedToken)
          setUser(userData)
          setLoading(false)
        })
        .catch(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [mounted])

  const persistSession = (authToken: string, userData: User) => {
    if (mounted) {
      localStorage.setItem('auth_token', authToken)
    }
    setToken(authToken)
    setUser(userData)
  }

  const login = async (authToken: string) => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE}/auth/profile`, {
        headers: { Authorization: `Bearer ${authToken}` },
      })
      if (!response.ok) {
        throw new Error(`Falha ao buscar perfil: ${response.status}`)
      }
      const userData = await response.json()
      persistSession(authToken, userData)
    } catch (error) {
      console.error('Erro no login:', error)
      logout()
      throw error
    } finally {
      setLoading(false)
    }
  }

  const loginWithPassword = async (email: string, password: string) => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!response.ok) {
        throw new Error(await extractErrorMessage(response, 'Falha no login'))
      }
      const data = await response.json()
      persistSession(data.token, data.user)
    } finally {
      setLoading(false)
    }
  }

  const requestMagicLink = async (email: string, name?: string) => {
    const response = await fetch(`${API_BASE}/auth/magic-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name }),
    })
    if (!response.ok) {
      throw new Error(await extractErrorMessage(response, 'Não foi possível enviar o magic link'))
    }
    return response.json()
  }

  const setPassword = async (setupToken: string, password: string) => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/auth/set-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setupToken, password }),
      })
      if (!response.ok) {
        throw new Error(await extractErrorMessage(response, 'Não foi possível definir a senha'))
      }
      const data = await response.json()
      persistSession(data.token, data.user)
    } finally {
      setLoading(false)
    }
  }

  const updateProfile = async (data: UpdateProfileInput): Promise<User> => {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null)
    const response = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw new Error(await extractErrorMessage(response, 'Não foi possível atualizar o perfil'))
    }
    const updated: User = await response.json()
    setUser(updated)
    return updated
  }

  const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null)
    const response = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    if (!response.ok) {
      throw new Error(await extractErrorMessage(response, 'Não foi possível alterar a senha'))
    }
    if (user && !user.hasPassword) {
      setUser({ ...user, hasPassword: true })
    }
  }

  const requestPasswordReset = async (email: string) => {
    const response = await fetch(`${API_BASE}/auth/password-reset/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    if (!response.ok) {
      throw new Error(await extractErrorMessage(response, 'Não foi possível solicitar a redefinição de senha'))
    }
    return response.json()
  }

  const confirmPasswordReset = async (resetToken: string, newPassword: string) => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/auth/password-reset/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword }),
      })
      if (!response.ok) {
        throw new Error(await extractErrorMessage(response, 'Não foi possível redefinir a senha'))
      }
      const data = await response.json()
      persistSession(data.token, data.user)
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    if (mounted) {
      localStorage.removeItem('auth_token')
    }
    setToken(null)
    setUser(null)
    setLoading(false)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        loginWithPassword,
        requestMagicLink,
        setPassword,
        updateProfile,
        changePassword,
        requestPasswordReset,
        confirmPasswordReset,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
