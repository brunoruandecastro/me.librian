"use client"

import { createContext, useContext, useEffect, useState } from 'react'

export type LibrianTheme = 'dark' | 'paper'

interface ThemeContextType {
  theme: LibrianTheme
  toggleTheme: () => void
  setTheme: (theme: LibrianTheme) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<LibrianTheme>('dark')

  useEffect(() => {
    const saved = localStorage.getItem('librian_theme')
    if (saved === 'paper' || saved === 'dark') {
      setThemeState(saved)
      document.documentElement.setAttribute('data-theme', saved)
    } else {
      document.documentElement.setAttribute('data-theme', 'dark')
    }
  }, [])

  const setTheme = (next: LibrianTheme) => {
    setThemeState(next)
    localStorage.setItem('librian_theme', next)
    document.documentElement.setAttribute('data-theme', next)
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'paper' : 'dark')
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
