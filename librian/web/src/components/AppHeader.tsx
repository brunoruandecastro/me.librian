"use client"

import Link from "next/link"
import LibrianBrand from "@/components/LibrianBrand"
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
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { buildApiUrl } from "@/config/apis"

const generateAvatarUrl = (name: string, email: string) => {
  const seed = name || email || "user"
  return buildApiUrl.dicebear.initials(seed)
}

export default function AppHeader() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [search, setSearch] = useState("")
  const userMenuRef = useRef<HTMLDivElement>(null)
  const { user, logout } = useAuth()
  const router = useRouter()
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

  const handleLogout = () => {
    logout()
    setIsUserMenuOpen(false)
    setIsMobileMenuOpen(false)
  }

  const submitSearch = () => {
    const value = search.trim()
    router.push(value ? `/shelf?q=${encodeURIComponent(value)}` : "/shelf")
  }

  const isShelfActive = pathname === "/shelf"

  return (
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

        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden md:block">
              <div className="relative w-64 lg:w-72">
                <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Procurar título, autor ou ISBN…"
                  className="w-full pl-10 pr-4 h-11 bg-wood-input border border-border-strong rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brass/25 focus:border-brass text-text-primary placeholder:text-text-muted"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      submitSearch()
                    }
                  }}
                />
              </div>
            </div>
          )}

          {user ? (
            <div className="flex items-center gap-2.5">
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
            </div>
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
              <div className="relative md:hidden mb-3">
                <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Procurar título, autor ou ISBN…"
                  className="w-full pl-10 pr-4 h-11 bg-wood-input border border-border-strong rounded-xl text-sm text-text-primary placeholder:text-text-muted"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      setIsMobileMenuOpen(false)
                      submitSearch()
                    }
                  }}
                />
              </div>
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
  )
}
