"use client"

import { useEffect, useId, useRef, useState } from "react"
import TypographicCover from "@/components/TypographicCover"
import { SearchIcon } from "@/lib/icons"
import { bookService, type BookSuggestion } from "@/services/bookService"

type BookSuggestionSearchProps = {
  onSelect: (suggestion: BookSuggestion) => void
}

const DEBOUNCE_MS = 350
const MIN_QUERY_LENGTH = 3

export default function BookSuggestionSearch({ onSelect }: BookSuggestionSearchProps) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState("")
  const [suggestions, setSuggestions] = useState<BookSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(-1)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setSuggestions([])
      setOpen(false)
      setLoading(false)
      setError(null)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const results = await bookService.getSmartSuggestions(trimmed, controller.signal)
        setSuggestions(results)
        setOpen(true)
        setActiveIndex(-1)
      } catch (err) {
        if (controller.signal.aborted) return
        setSuggestions([])
        setOpen(false)
        setError(err instanceof Error ? err.message : "Falha ao buscar catálogo")
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }, DEBOUNCE_MS)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    return () => document.removeEventListener("mousedown", onPointerDown)
  }, [])

  const applySuggestion = async (suggestion: BookSuggestion) => {
    setOpen(false)
    setSuggestions([])
    setActiveIndex(-1)
    setQuery(suggestion.title || "")

    if (!suggestion.volumeId) {
      onSelect(suggestion)
      return
    }

    setLoading(true)
    try {
      const detailed = await bookService.getSuggestionDetails(suggestion.volumeId)
      onSelect(detailed)
    } catch {
      onSelect(suggestion)
    } finally {
      setLoading(false)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return

    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % suggestions.length)
      return
    }
    if (event.key === "ArrowUp") {
      event.preventDefault()
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1))
      return
    }
    if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault()
      applySuggestion(suggestions[activeIndex])
      return
    }
    if (event.key === "Escape") {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className="relative mb-8 rounded-2xl border border-border bg-wood-panel p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${listId}-input`} className="font-serif text-base font-semibold text-text-primary">
          Consultar catálogo editorial
        </label>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-muted">
          Título · Autor · ISBN
        </span>
      </div>
      <div className="relative">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
        <input
          id={`${listId}-input`}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true)
          }}
          onKeyDown={onKeyDown}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder="Procure por título, autor ou ISBN…"
          className="field-input !pl-11 !pr-12 min-h-[44px]"
        />
        {loading && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-brass/30 border-t-brass rounded-full animate-spin" />
        )}
      </div>
      <p className="mt-2.5 text-xs text-text-muted">
        Escolha uma ficha abaixo para preencher automaticamente; depois você ajusta o que quiser.
      </p>

      {error && (
        <p className="mt-2.5 rounded-xl border border-danger/30 bg-danger-light px-3.5 py-2 text-xs text-danger">
          {error}
        </p>
      )}

      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="mt-3 max-h-96 space-y-2 overflow-y-auto rounded-2xl border border-border bg-wood-deep p-2.5 shadow-xl"
        >
          {suggestions.map((suggestion, index) => {
            const active = index === activeIndex
            return (
              <li key={suggestion.volumeId || `${suggestion.title}-${index}`} role="option" aria-selected={active}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => applySuggestion(suggestion)}
                  className={`paper-sheet w-full min-h-[44px] flex items-start gap-3.5 rounded-xl p-3 text-left transition-[transform,border-color,box-shadow] duration-250 ease-librian cursor-pointer ${
                    active
                      ? "border-brass ring-2 ring-brass/60 -translate-y-0.5"
                      : "hover:border-brass/70 hover:-translate-y-0.5"
                  }`}
                >
                  <div className="w-11 h-16 shrink-0 rounded-md overflow-hidden border border-paper-border bg-wood-elevated">
                    {suggestion.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={suggestion.coverUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <TypographicCover
                        title={suggestion.title || "Sem título"}
                        author={suggestion.author || "Autor desconhecido"}
                        year={suggestion.year}
                        pages={suggestion.pages}
                        size="xs"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-base font-semibold leading-snug text-paper-ink truncate">
                      {suggestion.title}
                    </p>
                    <p className="text-sm text-paper-muted truncate">
                      {suggestion.author || "Autor não informado"}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-paper-muted">
                      {suggestion.year && <span>{suggestion.year}</span>}
                      {suggestion.pages && <span>· {suggestion.pages} pp.</span>}
                      {suggestion.isbn && <span>· ISBN {suggestion.isbn}</span>}
                    </div>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {open && !loading && query.trim().length >= MIN_QUERY_LENGTH && suggestions.length === 0 && !error && (
        <div className="paper-sheet mt-3 rounded-xl px-4 py-3 font-serif italic text-sm text-paper-ink">
          Nada por aqui para “{query.trim()}”. Quer procurar pelo ISBN?
        </div>
      )}
    </div>
  )
}
