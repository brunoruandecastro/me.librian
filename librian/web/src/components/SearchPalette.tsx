"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { AddBookIcon, CloseIcon, SearchIcon } from "@/lib/icons"
import {
  bookService,
  type SemanticBookMatch,
  type SemanticIndexStatus,
} from "@/services/bookService"

interface SearchPaletteProps {
  open: boolean
  onClose: () => void
}

type SearchMode = "exact" | "semantic"

export default function SearchPalette({ open, onClose }: SearchPaletteProps) {
  const [query, setQuery] = useState("")
  const [mode, setMode] = useState<SearchMode>("exact")
  const [semanticResults, setSemanticResults] = useState<SemanticBookMatch[]>([])
  const [semanticLoading, setSemanticLoading] = useState(false)
  const [semanticError, setSemanticError] = useState<string | null>(null)
  const [hasSearchedSemantic, setHasSearchedSemantic] = useState(false)
  const [indexStatus, setIndexStatus] = useState<SemanticIndexStatus | null>(null)
  const [reindexing, setReindexing] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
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
    if (!open || mode !== "semantic") return
    let active = true
    bookService
      .getSemanticIndexStatus()
      .then((status) => {
        if (active) setIndexStatus(status)
      })
      .catch(() => {
        if (active) setIndexStatus(null)
      })
    return () => {
      active = false
    }
  }, [open, mode])

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort()
      return
    }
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

  const runSemanticSearch = async (term: string) => {
    const trimmed = term.trim()
    if (!trimmed) {
      setSemanticResults([])
      setSemanticError(null)
      setHasSearchedSemantic(false)
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setSemanticLoading(true)
    setSemanticError(null)
    setHasSearchedSemantic(true)
    try {
      const matches = await bookService.semanticSearchBooks(trimmed, 8, controller.signal)
      setSemanticResults(matches)
    } catch (err) {
      if ((err as Error).name === "AbortError") return
      setSemanticResults([])
      setSemanticError(
        err instanceof Error ? err.message : "Não foi possível realizar a busca inteligente.",
      )
    } finally {
      setSemanticLoading(false)
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (mode === "semantic") {
      void runSemanticSearch(trimmed)
      return
    }
    onClose()
    router.push(trimmed ? `/shelf?q=${encodeURIComponent(trimmed)}` : "/shelf")
  }

  const handleReindex = async () => {
    setReindexing(true)
    setSemanticError(null)
    try {
      await bookService.reindexSemanticBooks()
      const updatedStatus = await bookService.getSemanticIndexStatus()
      setIndexStatus(updatedStatus)
      if (query.trim()) {
        await runSemanticSearch(query)
      }
    } catch (err) {
      setSemanticError(
        err instanceof Error ? err.message : "Falha ao indexar acervo para busca inteligente.",
      )
    } finally {
      setReindexing(false)
    }
  }

  const needsReindex =
    indexStatus !== null &&
    indexStatus.aiEnabled &&
    indexStatus.providerAvailable &&
    indexStatus.totalBooks > 0 &&
    indexStatus.indexedBooks < indexStatus.totalBooks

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
        <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-wood-deep/60 px-4 py-2">
          <div className="inline-flex rounded-xl border border-border-subtle bg-wood-panel/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode("exact")
                setSemanticError(null)
              }}
              className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
                mode === "exact"
                  ? "bg-brass text-brass-ink"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Busca exata
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("semantic")
                inputRef.current?.focus()
              }}
              className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
                mode === "semantic"
                  ? "bg-brass text-brass-ink"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Busca inteligente (IA)
            </button>
          </div>

          {mode === "semantic" && indexStatus && (
            <div className="flex items-center gap-2 font-mono text-[11px] text-text-muted">
              <span>
                {indexStatus.indexedBooks}/{indexStatus.totalBooks} indexados
              </span>
              {needsReindex && (
                <button
                  type="button"
                  onClick={handleReindex}
                  disabled={reindexing}
                  className="rounded-md border border-brass/40 px-2 py-0.5 text-brass-light transition hover:bg-brass/15 disabled:opacity-50 cursor-pointer"
                >
                  {reindexing ? "Indexando…" : "Indexar acervo"}
                </button>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-2.5">
          <SearchIcon className="h-4 w-4 shrink-0 text-brass" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={
              mode === "semantic"
                ? "Descreva um tema, ideia ou anotação do livro…"
                : "Procurar título, autor ou ISBN…"
            }
            className="!border-0 !bg-transparent !shadow-none !ring-0 w-full py-2 text-sm sm:text-base text-text-primary placeholder:text-text-muted focus:!outline-none focus:!shadow-none"
          />
          <button
            type="submit"
            disabled={semanticLoading}
            className="inline-flex min-h-[38px] shrink-0 items-center rounded-xl bg-brass px-3.5 text-xs font-semibold text-brass-ink transition hover:bg-brass-light disabled:opacity-60 cursor-pointer"
          >
            {semanticLoading ? "Buscando…" : "Buscar"}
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

        {mode === "semantic" && (semanticError || hasSearchedSemantic) && (
          <div className="max-h-72 overflow-y-auto border-t border-border-subtle bg-wood-deep/45 px-4 py-3">
            {semanticError ? (
              <p className="text-xs text-red-300">{semanticError}</p>
            ) : semanticLoading ? (
              <p className="text-xs text-text-muted">Consultando significado no seu acervo…</p>
            ) : semanticResults.length === 0 ? (
              <div className="space-y-1.5 text-xs text-text-muted">
                <p>Nenhum livro semelhante encontrado para essa descrição.</p>
                {indexStatus && indexStatus.indexedBooks === 0 && indexStatus.totalBooks > 0 && (
                  <p className="text-brass-light">
                    Seus livros ainda não foram indexados. Clique em &ldquo;Indexar acervo&rdquo;
                    acima.
                  </p>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-border-subtle/60">
                {semanticResults.map(({ book, similarity }) => (
                  <li key={book.id}>
                    <Link
                      href={`/books/${book.id}`}
                      onClick={onClose}
                      className="flex items-start justify-between gap-3 py-2.5 transition hover:text-brass-light"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {book.title}
                        </p>
                        <p className="truncate text-xs text-text-muted">
                          {book.author}
                          {book.genre ? ` · ${book.genre}` : ""}
                        </p>
                        {(book.notes || book.description) && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-text-muted/85">
                            {book.notes || book.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full border border-brass/35 bg-brass/10 px-2 py-0.5 font-mono text-[10px] text-brass-light">
                        {Math.round(similarity * 100)}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-wood-deep/70 px-4 py-2 font-mono text-[11px] text-text-muted">
          <span>
            {mode === "semantic"
              ? "Busca por tema, sinopse e anotações · Esc fecha"
              : "Enter busca na estante · ⌘B / Ctrl+B alterna · Esc fecha"}
          </span>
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
