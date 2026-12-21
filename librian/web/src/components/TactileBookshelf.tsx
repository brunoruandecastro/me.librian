"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ApiBookStatus,
  BOOK_STATUS_OPTIONS,
  spineAppearance,
  statusLabel,
} from "@/lib/bookStatus"

export interface ShelfSpineBook {
  id: string
  title: string
  author: string
  publisher?: string
  year?: number
  pages?: number
  status: ApiBookStatus | string
  rating?: number
  coverUrl?: string
  description?: string
  notes?: string
  genre?: string
}

interface TactileBookshelfProps {
  books: ShelfSpineBook[]
  emptyMessage?: string
  showDetailLinks?: boolean
  onStatusChange?: (book: ShelfSpineBook, status: ApiBookStatus) => Promise<void> | void
  busyBookId?: string | null
  headerLabel?: string
}

export default function TactileBookshelf({
  books,
  emptyMessage = "Nenhum volume nesta prateleira ainda.",
  showDetailLinks = true,
  onStatusChange,
  busyBookId,
  headerLabel,
}: TactileBookshelfProps) {
  const [selectedId, setSelectedId] = useState<string | null>(books[0]?.id ?? null)

  useEffect(() => {
    if (books.length === 0) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !books.some((b) => b.id === selectedId)) {
      setSelectedId(books[0].id)
    }
  }, [books, selectedId])

  const selectedBook = books.find((b) => b.id === selectedId) ?? books[0] ?? null

  if (books.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
        <p className="text-sm text-[var(--text-secondary)]">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background-elevated)]">
      {headerLabel && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3 text-xs text-[var(--text-muted)]">
          <span className="font-mono uppercase tracking-[0.16em] text-[var(--accent-light)]">
            {headerLabel}
          </span>
          <span>Clique em uma lombada para puxar o volume</span>
        </div>
      )}

      {/* Prateleira física de lombadas */}
      <div className="px-5 pt-7 pb-0">
        <div className="flex items-end gap-2 sm:gap-2.5 overflow-x-auto pb-1 pt-5 min-h-[238px]">
          {books.map((book) => {
            const look = spineAppearance(`${book.title}-${book.author}`, book.pages)
            const isSelected = selectedBook?.id === book.id
            const isReading = book.status === 'READING'

            return (
              <button
                key={book.id}
                type="button"
                data-selected={isSelected}
                onClick={() => setSelectedId(book.id)}
                title={`${book.title} — ${book.author}`}
                className={`book-spine binding-${look.material} shrink-0 flex flex-col items-center justify-between py-3 px-1.5 cursor-pointer select-none focus-visible:outline-2`}
                style={{
                  width: `${look.widthPx}px`,
                  height: `${look.heightPx}px`,
                  backgroundColor: look.bg,
                  color: look.fg,
                }}
              >
                {/* Fitilho marcador de página quando o livro está em leitura */}
                {isReading && (
                  <span
                    aria-label="Lendo agora"
                    className="pointer-events-none absolute -top-3 right-2 h-5 w-2 bg-[var(--accent)]"
                    style={{
                      clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                    }}
                  />
                )}

                {/* Filete superior estampado */}
                <span
                  className="w-3/4 h-[1.5px] opacity-65 shrink-0"
                  style={{ backgroundColor: look.foil }}
                />

                {/* Título vertical */}
                <span
                  className="book-spine-text text-[11px] font-semibold tracking-wide truncate max-h-[120px] px-0.5"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {book.title}
                </span>

                {/* Rodapé da lombada: ano + filete inferior */}
                <span className="flex flex-col items-center gap-1 shrink-0 w-full">
                  {book.year && (
                    <span className="text-[9px] font-mono opacity-75 leading-none">
                      {book.year}
                    </span>
                  )}
                  <span
                    className="w-3/4 h-[1.5px] opacity-65"
                    style={{ backgroundColor: look.foil }}
                  />
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Prateleira de madeira nogueira com filete de latão */}
      <div className="shelf-wood-ledge w-full" />

      {/* Bandeja de leitura do volume puxado */}
      {selectedBook && (
        <div className="flex flex-col gap-5 border-t border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="h-24 w-16 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-secondary)]">
              {selectedBook.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedBook.coverUrl}
                  alt={selectedBook.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-end p-1.5"
                  style={{
                    backgroundColor: spineAppearance(`${selectedBook.title}-${selectedBook.author}`, selectedBook.pages).bg,
                    color: spineAppearance(`${selectedBook.title}-${selectedBook.author}`, selectedBook.pages).fg,
                  }}
                >
                  <span
                    className="line-clamp-3 text-[10px] font-semibold leading-tight"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {selectedBook.title}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--accent-light)]">
                <span>{statusLabel(selectedBook.status)}</span>
                {selectedBook.pages ? <span>· {selectedBook.pages} pp.</span> : null}
                {selectedBook.rating != null ? <span>· ★ {selectedBook.rating}/5</span> : null}
                {selectedBook.genre ? <span>· {selectedBook.genre}</span> : null}
              </div>
              <h3
                className="truncate text-xl font-semibold text-[var(--text-primary)]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {selectedBook.title}
              </h3>
              <p className="truncate text-sm text-[var(--text-secondary)]">
                {selectedBook.author}
                {selectedBook.publisher ? ` — ${selectedBook.publisher}` : ''}
                {selectedBook.year ? `, ${selectedBook.year}` : ''}
              </p>
              {(selectedBook.notes || selectedBook.description) && (
                <p className="line-clamp-2 pt-0.5 text-xs text-[var(--text-muted)]">
                  {selectedBook.notes || selectedBook.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onStatusChange && (
              <select
                aria-label="Alterar status"
                value={selectedBook.status}
                disabled={busyBookId === selectedBook.id}
                onChange={(e) => onStatusChange(selectedBook, e.target.value as ApiBookStatus)}
                className="field-input !w-auto min-w-[9.5rem] !py-2 !px-3 text-xs"
              >
                {BOOK_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            {showDetailLinks && (
              <Link
                href={`/books/${selectedBook.id}`}
                className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#1a1208] transition hover:bg-[var(--accent-light)]"
              >
                Abrir volume →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
