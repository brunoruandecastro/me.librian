"use client"

import Link from "next/link"
import LibrianBrand from "@/components/LibrianBrand"
import SearchPalette from "@/components/SearchPalette"
import {
  ShelfIcon,
  SearchIcon,
  AddBookIcon,
  ProfileIcon,
  LogoutIcon,
  LoginIcon,
  MenuIcon,
  CloseIcon,
} from "@/lib/icons"
import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { buildApiUrl } from "@/config/apis"

const generateAvatarUrl = (name: string, email: string) => {
  const seed = name || email || "user"
  return buildApiUrl.dicebear.initials(seed)
}

export default function AppHeader() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [imageError, setImageError] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const { user, logout } = useAuth()
  const pathname = usePathname()

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) {
        setIsUserMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    return () => document.removeEventListener("mousedown", onPointerDown)
  }, [])

  useEffect(() => {
    if (!user) return
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault()
        setIsSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [user])

  const handleLogout = () => {
    logout()
    setIsUserMenuOpen(false)
    setIsMobileMenuOpen(false)
  }

  const isShelfActive = pathname === "/shelf"

  return (
    <>
      <header className="w-full px-4 sm:px-6 py-3 bg-wood-surface/95 backdrop-blur-md sticky top-0 z-50 border-b border-border">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 h-12">
          <div className="flex items-center gap-6">
            <LibrianBrand href="/" showSubtitle />

            {user && (
              <nav className="hidden lg:flex items-center gap-1" aria-label="Navegação principal">
                <Link
                  href="/shelf"
                  className={`inline-flex min-h-[44px] items-center gap-2 px-4 rounded-xl text-sm font-medium transition whitespace-nowrap ${
                    isShelfActive
                      ? "bg-wood-elevated text-text-primary border border-border"
                      : "text-text-secondary hover:text-brass-light hover:bg-hover"
                  }`}
                >
                  <ShelfIcon className="w-4 h-4" />
                  Estante
                </Link>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(true)}
                  aria-label="Pesquisar na estante (⌘B ou Ctrl+B)"
                  title="Pesquisar (⌘B / Ctrl+B)"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-wood-input px-3 text-text-secondary transition hover:border-brass/50 hover:text-brass-light cursor-pointer"
                >
                  <SearchIcon className="w-4 h-4" />
                  <kbd className="hidden sm:inline font-mono text-[11px] text-text-muted">⌘B</kbd>
                </button>

                <Link
                  href="/books/new"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brass px-3.5 sm:px-4 text-sm font-semibold text-brass-ink transition hover:bg-brass-light"
                  title="Catalogar volume"
                >
                  <AddBookIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Novo</span>
                </Link>

                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen((prev) => !prev)}
                    aria-expanded={isUserMenuOpen}
                    aria-haspopup="menu"
                    aria-label="Menu do perfil"
                    className="flex items-center gap-2.5 h-11 px-1.5 sm:pr-3 rounded-xl border border-transparent hover:border-border hover:bg-hover transition cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl border border-brass/30 overflow-hidden relative bg-wood-elevated shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={user.picture || generateAvatarUrl(user.name, user.email)}
                        alt={user.name || "Avatar"}
                        className="w-full h-full object-cover"
                        onError={() => setImageError(true)}
                        onLoad={() => setImageError(false)}
                      />
                      {imageError && (
                        <div className="absolute inset-0 flex items-center justify-center bg-wood-elevated">
                          <ProfileIcon className="w-4 h-4 text-brass" />
                        </div>
                      )}
                    </div>
                    <span className="hidden sm:block max-w-[120px] truncate text-sm font-medium text-text-primary">
                      {user.name}
                    </span>
                  </button>

                  {isUserMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-wood-surface p-1.5 shadow-xl z-50"
                    >
                      <Link
                        href="/profile"
                        role="menuitem"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm text-text-secondary hover:bg-hover hover:text-text-primary transition"
                      >
                        <ProfileIcon className="w-4 h-4" />
                        Perfil e estatísticas
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-danger hover:bg-danger-light transition cursor-pointer"
                      >
                        <LogoutIcon className="w-4 h-4" />
                        Sair
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-2 px-5 bg-brass text-brass-ink rounded-xl hover:bg-brass-light font-semibold text-sm transition"
              >
                <LoginIcon className="w-4 h-4" />
                <span>Entrar</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Fechar menu" : "Abrir menu"}
              className="lg:hidden w-11 h-11 text-text-secondary hover:text-brass-light hover:bg-hover rounded-xl flex items-center justify-center cursor-pointer"
            >
              {isMobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="lg:hidden mt-3 pb-4 border-t border-border-subtle pt-4 space-y-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    setIsSearchOpen(true)
                  }}
                  className="w-full flex min-h-[44px] items-center gap-3 px-4 text-text-secondary hover:text-brass-light rounded-xl hover:bg-hover font-medium text-sm cursor-pointer"
                >
                  <SearchIcon className="w-4 h-4" />
                  <span>Pesquisar na estante</span>
                </button>
                <Link
                  href="/shelf"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-3 px-4 text-text-secondary hover:text-brass-light rounded-xl hover:bg-hover font-medium text-sm"
                >
                  <ShelfIcon className="w-4 h-4" />
                  <span>Estante</span>
                </Link>
                <Link
                  href="/books/new"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-3 px-4 text-text-secondary hover:text-brass-light rounded-xl hover:bg-hover font-medium text-sm"
                >
                  <AddBookIcon className="w-4 h-4" />
                  <span>Catalogar volume</span>
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-3 px-4 text-text-secondary hover:text-brass-light rounded-xl hover:bg-hover font-medium text-sm"
                >
                  <ProfileIcon className="w-4 h-4" />
                  <span>Perfil e estatísticas</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex min-h-[44px] items-center gap-3 px-4 text-danger rounded-xl hover:bg-danger-light font-medium text-sm cursor-pointer"
                >
                  <LogoutIcon className="w-4 h-4" />
                  <span>Sair</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center gap-2 px-4 text-brass-ink bg-brass rounded-xl font-semibold text-sm"
              >
                <LoginIcon className="w-4 h-4" />
                <span>Entrar</span>
              </Link>
            )}
          </div>
        )}
      </header>

      <SearchPalette open={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  )
}
