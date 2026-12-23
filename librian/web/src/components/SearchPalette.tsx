"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { AddBookIcon, CloseIcon, SearchIcon } from "@/lib/icons"

interface SearchPaletteProps {
  open: boolean
  onClose: () => void
}

export default function SearchPalette({ open, onClose }: SearchPaletteProps) {
  const [query, setQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
      }
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) {
        onClose()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    document.addEventListener("mousedown", onPointerDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("mousedown", onPointerDown)
    }
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = query.trim()
    onClose()
    router.push(trimmed ? `/shelf?q=${encodeURIComponent(trimmed)}` : "/shelf")
  }

  return (
    <div
      className="fixed inset-x-4 bottom-6 z-[70] mx-auto max-w-xl animate-slide-up"
      role="dialog"
      aria-modal="false"
      aria-label="Pesquisar na estante"
    >
      <div
        ref={panelRef}
        className="overflow-hidden rounded-2xl border border-brass/45 bg-wood-panel/95 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85)] backdrop-blur-md"
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-2.5">
          <SearchIcon className="h-4 w-4 shrink-0 text-brass" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Procurar título, autor ou ISBN…"
            className="!border-0 !bg-transparent !shadow-none !ring-0 w-full py-2 text-sm sm:text-base text-text-primary placeholder:text-text-muted focus:!outline-none focus:!shadow-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[38px] shrink-0 items-center rounded-xl bg-brass px-3.5 text-xs font-semibold text-brass-ink transition hover:bg-brass-light cursor-pointer"
          >
            Buscar
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar pesquisa"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-text-muted hover:bg-hover hover:text-text-primary cursor-pointer"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-wood-deep/70 px-4 py-2 font-mono text-[11px] text-text-muted">
          <span>Enter busca na estante · ⌘B / Ctrl+B alterna · Esc fecha</span>
          <Link
            href="/books/new"
            onClick={onClose}
            className="inline-flex items-center gap-1 text-brass-light hover:underline"
          >
            <AddBookIcon className="h-3 w-3" />
            Procurar ISBN no catálogo
          </Link>
        </div>
      </div>
    </div>
  )
}
