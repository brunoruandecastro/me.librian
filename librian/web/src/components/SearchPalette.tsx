"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { AddBookIcon, CloseIcon, SearchIcon, ShelfIcon } from "@/lib/icons"

interface SearchPaletteProps {
  open: boolean
  onClose: () => void
}

export default function SearchPalette({ open, onClose }: SearchPaletteProps) {
  const [query, setQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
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
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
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
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/65 px-4 pt-[14vh] backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Pesquisar na estante"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-wood-panel shadow-2xl animate-slide-up"
        onClick={(event) => event.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-brass" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Procurar título, autor ou ISBN na estante…"
            className="!border-0 !bg-transparent !shadow-none !ring-0 w-full py-2 text-base text-text-primary placeholder:text-text-muted focus:!outline-none focus:!shadow-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar pesquisa"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-text-muted hover:bg-hover hover:text-text-primary cursor-pointer"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </form>

        <div className="p-3 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              const trimmed = query.trim()
              onClose()
              router.push(trimmed ? `/shelf?q=${encodeURIComponent(trimmed)}` : "/shelf")
            }}
            className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm text-text-primary hover:bg-hover transition cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ShelfIcon className="h-4 w-4 shrink-0 text-brass" />
              <span className="truncate">
                {query.trim()
                  ? `Procurar “${query.trim()}” na estante`
                  : "Abrir inventário da estante"}
              </span>
            </span>
            <kbd className="shrink-0 rounded-md border border-border bg-wood-input px-2 py-0.5 font-mono text-[11px] text-text-muted">
              Enter
            </kbd>
          </button>

          <Link
            href="/books/new"
            onClick={onClose}
            className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm text-text-secondary hover:bg-hover hover:text-text-primary transition"
          >
            <span className="flex items-center gap-2.5">
              <AddBookIcon className="h-4 w-4 shrink-0 text-text-muted" />
              <span>Catalogar novo volume pelo ISBN ou título</span>
            </span>
            <span className="font-mono text-[11px] text-text-muted">/books/new</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-wood-deep/60 px-4 py-2.5 font-mono text-[11px] text-text-muted">
          <span>⌘B / Ctrl+B alterna a pesquisa</span>
          <span>Esc para fechar</span>
        </div>
      </div>
    </div>
  )
}
