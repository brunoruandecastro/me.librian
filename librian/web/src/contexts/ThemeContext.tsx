"use client"

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export type LibrianTheme = 'dark' | 'paper'

interface ThemeContextType {
  theme: LibrianTheme
  toggleTheme: () => void
  setTheme: (theme: LibrianTheme) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

function applyThemeToDom(theme: LibrianTheme) {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  root.classList.toggle('theme-paper', theme === 'paper')
  document.body?.setAttribute('data-theme', theme)
  document.body?.classList.toggle('theme-paper', theme === 'paper')
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<LibrianTheme>('dark')

  useEffect(() => {
    const saved = localStorage.getItem('librian_theme')
    const initial: LibrianTheme = saved === 'paper' ? 'paper' : 'dark'
    setThemeState(initial)
    applyThemeToDom(initial)
  }, [])

  const setTheme = useCallback((next: LibrianTheme) => {
    setThemeState(next)
    localStorage.setItem('librian_theme', next)
    applyThemeToDom(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: LibrianTheme = current === 'dark' ? 'paper' : 'dark'
      localStorage.setItem('librian_theme', next)
      applyThemeToDom(next)
      return next
    })
  }, [])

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
