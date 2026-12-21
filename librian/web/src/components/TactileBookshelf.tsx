"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import {
  ApiBookStatus,
  BOOK_STATUS_OPTIONS,
  BindingMaterial,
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
  spineColor?: string
  bindingMaterial?: BindingMaterial | string
  description?: string
  notes?: string
  genre?: string
}

type ShelfSortMode = 'default' | 'color' | 'pages' | 'author' | 'year'

const SORT_LABELS: Array<{ id: ShelfSortMode; label: string }> = [
  { id: 'default', label: 'Recentes' },
  { id: 'color', label: 'Cor' },
  { id: 'pages', label: 'Páginas' },
  { id: 'author', label: 'Autor' },
  { id: 'year', label: 'Ano' },
]

const MATERIAL_LABEL: Record<BindingMaterial, string> = {
  linen: 'Linho trançado',
  leather: 'Couro com nervuras',
  paper: 'Papel algodão',
  cloth: 'Capa dura acetinada',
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
  const [sortMode, setSortMode] = useState<ShelfSortMode>('default')
  const [selectedId, setSelectedId] = useState<string | null>(books[0]?.id ?? null)
  const [flipped3d, setFlipped3d] = useState(false)

  const orderedBooks = useMemo(() => {
    const copy = [...books]
    switch (sortMode) {
      case 'color':
        return copy.sort((a, b) => {
          const ca = spineAppearance(`${a.title}-${a.author}`, a.pages, a.spineColor, a.bindingMaterial).bg
          const cb = spineAppearance(`${b.title}-${b.author}`, b.pages, b.spineColor, b.bindingMaterial).bg
          return ca.localeCompare(cb)
        })
      case 'pages':
        return copy.sort((a, b) => (b.pages ?? 0) - (a.pages ?? 0))
      case 'author':
        return copy.sort((a, b) => (a.author || '').localeCompare(b.author || '', 'pt-BR'))
      case 'year':
        return copy.sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
      default:
        return copy
    }
  }, [books, sortMode])

  useEffect(() => {
    if (orderedBooks.length === 0) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !orderedBooks.some((b) => b.id === selectedId)) {
      setSelectedId(orderedBooks[0].id)
    }
  }, [orderedBooks, selectedId])

  useEffect(() => {
    setFlipped3d(false)
  }, [selectedId])

  const selectedBook = orderedBooks.find((b) => b.id === selectedId) ?? orderedBooks[0] ?? null
  const selectedLook = selectedBook
    ? spineAppearance(
        `${selectedBook.title}-${selectedBook.author}`,
        selectedBook.pages,
        selectedBook.spineColor,
        selectedBook.bindingMaterial,
      )
    : null

  if (books.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
        <p className="text-sm text-[var(--text-secondary)]">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background-elevated)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3 text-xs text-[var(--text-muted)]">
        <span className="font-mono uppercase tracking-[0.16em] text-[var(--accent-light)]">
          {headerLabel || 'Prateleira'}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 hidden sm:inline">Ordenar:</span>
          {SORT_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSortMode(item.id)}
              className={`rounded-md px-2 py-1 font-mono text-[11px] transition cursor-pointer ${
                sortMode === item.id
                  ? 'bg-[var(--accent)] font-semibold text-[#1a1208]'
                  : 'border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)]/50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Prateleira física de lombadas + aparador de latão */}
      <div className="px-5 pt-7 pb-0">
        <div className="flex items-end gap-2 sm:gap-2.5 overflow-x-auto pb-1 pt-5 min-h-[238px]">
          {orderedBooks.map((book, idx) => {
            const look = spineAppearance(
              `${book.title}-${book.author}`,
              book.pages,
              book.spineColor,
              book.bindingMaterial,
            )
            const isSelected = selectedBook?.id === book.id
            const isReading = book.status === 'READING'
            const isLeaningLast = orderedBooks.length >= 3 && idx === orderedBooks.length - 1 && !isSelected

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
                  marginLeft: isLeaningLast ? '10px' : undefined,
                  transform: isLeaningLast ? 'rotate(-7deg) translateY(2px)' : undefined,
                  transformOrigin: 'bottom left',
                }}
              >
                {isReading && (
                  <span
                    aria-label="Lendo agora"
                    className="pointer-events-none absolute -top-3 right-2 h-5 w-2 bg-[var(--accent)]"
                    style={{
                      clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                    }}
                  />
                )}

                <span
                  className="w-3/4 h-[1.5px] opacity-65 shrink-0"
                  style={{ backgroundColor: look.foil }}
                />

                <span
                  className="book-spine-text text-[11px] font-semibold tracking-wide truncate max-h-[120px] px-0.5"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {book.title}
                </span>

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

          {/* Aparador arquitetônico de latão escovado (bookend) */}
          {orderedBooks.length >= 3 && (
            <div
              aria-hidden="true"
              className="ml-1 shrink-0 flex items-end select-none"
              style={{ height: '132px' }}
            >
              <svg
                width="64"
                height="126"
                viewBox="0 0 64 126"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="block drop-shadow-[2px_4px_6px_rgba(0,0,0,0.45)]"
              >
                <defs>
                  <linearGradient id="brass-body" x1="0" y1="0" x2="64" y2="126" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#e6c396" />
                    <stop offset="48%" stopColor="#c5945c" />
                    <stop offset="100%" stopColor="#8f6335" />
                  </linearGradient>
                  <linearGradient id="brass-edge" x1="0" y1="0" x2="0" y2="126" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#f3dab6" />
                    <stop offset="100%" stopColor="#7a5128" />
                  </linearGradient>
                </defs>
                {/* Chapa vertical de apoio encostada no livro */}
                <path
                  d="M4 12C4 8.68629 6.68629 6 10 6H14V120H4V12Z"
                  fill="url(#brass-edge)"
                  stroke="#5c3c1c"
                  strokeWidth="1.2"
                />
                {/* Arco Art Déco vazado */}
                <path
                  d="M14 20C34 20 50 38 50 62V112H14V20Z"
                  fill="url(#brass-body)"
                  stroke="#5c3c1c"
                  strokeWidth="1.2"
                />
                {/* Recorte interno arquitetônico */}
                <path
                  d="M21 36C33 37 41 48 41 63V104H21V36Z"
                  fill="var(--background-elevated)"
                  stroke="#6d4924"
                  strokeWidth="1.2"
                />
                {/* Detalhe geométrico interno em latão */}
                <path d="M21 68H41" stroke="#b3824f" strokeWidth="1.5" />
                <circle cx="31" cy="52" r="4.5" stroke="#c5945c" strokeWidth="1.5" />
                {/* Base pesada chanfrada */}
                <path
                  d="M2 112H58L62 120H2V112Z"
                  fill="url(#brass-body)"
                  stroke="#5c3c1c"
                  strokeWidth="1.2"
                />
                {/* Feltro escuro na base de contato */}
                <rect x="2" y="120" width="60" height="4" rx="1" fill="#1d1610" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Prateleira de madeira nogueira com filete de latão */}
      <div className="shelf-wood-ledge w-full" />

      {/* Bandeja de leitura do volume puxado com livro 3D giratório */}
      {selectedBook && selectedLook && (
        <div className="flex flex-col gap-5 border-t border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {/* Capa 3D interativa (clique para virar frente/contracapa) */}
            <button
              type="button"
              onClick={() => setFlipped3d((f) => !f)}
              title="Clique para virar o livro (frente / contracapa)"
              className="book-3d-scene h-28 w-20 shrink-0 cursor-pointer text-left"
            >
              <div
                className="book-3d-card h-full w-full"
                style={{ transform: flipped3d ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
              >
                {/* Frente */}
                <div className="book-3d-face book-3d-front overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-secondary)] shadow-md">
                  {selectedBook.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedBook.coverUrl}
                      alt={selectedBook.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className={`binding-${selectedLook.material} flex h-full w-full flex-col justify-between p-2`}
                      style={{
                        backgroundColor: selectedLook.bg,
                        color: selectedLook.fg,
                      }}
                    >
                      <span className="h-[1.5px] w-full opacity-60" style={{ backgroundColor: selectedLook.foil }} />
                      <span
                        className="line-clamp-3 text-[10px] font-semibold leading-tight"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {selectedBook.title}
                      </span>
                      <span className="text-[8px] font-mono opacity-75 truncate">{selectedBook.author}</span>
                    </div>
                  )}
                </div>

                {/* Contracapa */}
                <div
                  className={`book-3d-face book-3d-back binding-${selectedLook.material} flex h-full w-full flex-col justify-between overflow-hidden rounded border border-[var(--accent)]/50 p-2`}
                  style={{
                    backgroundColor: selectedLook.bg,
                    color: selectedLook.fg,
                  }}
                >
                  <span className="text-[8px] font-mono uppercase opacity-75">Contracapa</span>
                  <p className="line-clamp-4 text-[9px] leading-snug opacity-90">
                    {selectedBook.notes || selectedBook.description || `${selectedBook.title}, de ${selectedBook.author}.`}
                  </p>
                  <span className="text-[8px] font-mono opacity-75">
                    {selectedBook.pages ? `${selectedBook.pages}p` : MATERIAL_LABEL[selectedLook.material]}
                  </span>
                </div>
              </div>
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--accent-light)]">
                <span>{statusLabel(selectedBook.status)}</span>
                {selectedBook.pages ? <span>· {selectedBook.pages} pp.</span> : null}
                {selectedBook.rating != null ? <span>· ★ {selectedBook.rating}/5</span> : null}
                <span>· {MATERIAL_LABEL[selectedLook.material]}</span>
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
            <button
              type="button"
              onClick={() => setFlipped3d((f) => !f)}
              className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-mono text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            >
              {flipped3d ? 'Ver capa' : 'Virar 3D'}
            </button>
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
