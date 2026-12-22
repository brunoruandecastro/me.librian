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
  shelfPosition?: number
  description?: string
  notes?: string
  genre?: string
}

type ShelfSortMode = 'default' | 'color' | 'pages' | 'author' | 'year'

const SORT_LABELS: Array<{ id: ShelfSortMode; label: string }> = [
  { id: 'default', label: 'Minha ordem' },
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
  onReorder?: (orderedIds: string[]) => Promise<void> | void
  busyBookId?: string | null
  headerLabel?: string
  booksPerShelf?: number
}

function BrassBookend({ idSuffix }: { idSuffix: string }) {
  const bodyGrad = `brass-body-${idSuffix}`
  const edgeGrad = `brass-edge-${idSuffix}`
  return (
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
          <linearGradient id={bodyGrad} x1="0" y1="0" x2="64" y2="126" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e6c396" />
            <stop offset="48%" stopColor="#c5945c" />
            <stop offset="100%" stopColor="#8f6335" />
          </linearGradient>
          <linearGradient id={edgeGrad} x1="0" y1="0" x2="0" y2="126" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f3dab6" />
            <stop offset="100%" stopColor="#7a5128" />
          </linearGradient>
        </defs>
        <path
          d="M4 12C4 8.68629 6.68629 6 10 6H14V120H4V12Z"
          fill={`url(#${edgeGrad})`}
          stroke="#5c3c1c"
          strokeWidth="1.2"
        />
        <path
          d="M14 20C34 20 50 38 50 62V112H14V20Z"
          fill={`url(#${bodyGrad})`}
          stroke="#5c3c1c"
          strokeWidth="1.2"
        />
        <path
          d="M21 36C33 37 41 48 41 63V104H21V36Z"
          fill="var(--background-elevated)"
          stroke="#6d4924"
          strokeWidth="1.2"
        />
        <path d="M21 68H41" stroke="#b3824f" strokeWidth="1.5" />
        <circle cx="31" cy="52" r="4.5" stroke="#c5945c" strokeWidth="1.5" />
        <path
          d="M2 112H58L62 120H2V112Z"
          fill={`url(#${bodyGrad})`}
          stroke="#5c3c1c"
          strokeWidth="1.2"
        />
        <rect x="2" y="120" width="60" height="4" rx="1" fill="#1d1610" />
      </svg>
    </div>
  )
}

export default function TactileBookshelf({
  books,
  emptyMessage = "Nenhum volume nesta prateleira ainda.",
  showDetailLinks = true,
  onStatusChange,
  onReorder,
  busyBookId,
  headerLabel,
  booksPerShelf = 8,
}: TactileBookshelfProps) {
  const [sortMode, setSortMode] = useState<ShelfSortMode>('default')
  const [localBooks, setLocalBooks] = useState<ShelfSpineBook[]>(books)
  const [selectedId, setSelectedId] = useState<string | null>(books[0]?.id ?? null)
  const [flipped3d, setFlipped3d] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [savingOrder, setSavingOrder] = useState(false)

  useEffect(() => {
    setLocalBooks(books)
  }, [books])

  const orderedBooks = useMemo(() => {
    const copy = [...localBooks]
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
  }, [localBooks, sortMode])

  const shelves = useMemo(() => {
    const size = Math.max(4, booksPerShelf)
    const rows: ShelfSpineBook[][] = []
    for (let i = 0; i < orderedBooks.length; i += size) {
      rows.push(orderedBooks.slice(i, i + size))
    }
    return rows
  }, [orderedBooks, booksPerShelf])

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

  const canDrag = Boolean(onReorder) && sortMode === 'default'

  const persistOrder = async (nextList: ShelfSpineBook[]) => {
    setLocalBooks(nextList)
    if (!onReorder) return
    try {
      setSavingOrder(true)
      await onReorder(nextList.map((b) => b.id))
    } finally {
      setSavingOrder(false)
    }
  }

  const moveBook = async (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return
    const current = [...orderedBooks]
    const fromIdx = current.findIndex((b) => b.id === sourceId)
    const toIdx = current.findIndex((b) => b.id === targetId)
    if (fromIdx === -1 || toIdx === -1) return
    const [moved] = current.splice(fromIdx, 1)
    current.splice(toIdx, 0, moved)
    setSortMode('default')
    await persistOrder(current)
  }

  const shiftSelected = async (delta: -1 | 1) => {
    if (!selectedBook) return
    const current = [...orderedBooks]
    const idx = current.findIndex((b) => b.id === selectedBook.id)
    const targetIdx = idx + delta
    if (idx === -1 || targetIdx < 0 || targetIdx >= current.length) return
    const [moved] = current.splice(idx, 1)
    current.splice(targetIdx, 0, moved)
    setSortMode('default')
    await persistOrder(current)
  }

  const selectedBook = orderedBooks.find((b) => b.id === selectedId) ?? orderedBooks[0] ?? null
  const selectedIndex = selectedBook ? orderedBooks.findIndex((b) => b.id === selectedBook.id) : -1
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
      {/* Barra superior: título + ordenação física */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono uppercase tracking-[0.16em] text-[var(--accent-light)]">
            {headerLabel || 'Estante'}
          </span>
          {canDrag && (
            <span className="hidden md:inline text-[11px] text-[var(--text-muted)]">
              · Arraste qualquer lombada para mudar de posição
            </span>
          )}
          {savingOrder && (
            <span className="text-[11px] font-mono text-[var(--accent)]">Salvando ordem…</span>
          )}
        </div>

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
          {onReorder && sortMode !== 'default' && (
            <button
              type="button"
              disabled={savingOrder}
              onClick={async () => {
                await persistOrder(orderedBooks)
                setSortMode('default')
              }}
              className="ml-1 rounded-md border border-[var(--accent)]/60 bg-[var(--accent-muted)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--accent-light)] transition hover:bg-[var(--accent)]/25 cursor-pointer"
            >
              Fixar ordem
            </button>
          )}
        </div>
      </div>

      {/* Estante com múltiplas prateleiras físicas empilhadas */}
      <div className="divide-y divide-[var(--border-subtle)]/60">
        {shelves.map((rowBooks, shelfIndex) => (
          <div key={shelfIndex} className="relative">
            {shelves.length > 1 && (
              <div className="px-5 pt-3 text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Prateleira {shelfIndex + 1}
              </div>
            )}
            <div className="px-5 pt-4 pb-0">
              <div className="flex items-end gap-2 sm:gap-2.5 overflow-x-auto pb-1 pt-5 min-h-[234px]">
                {rowBooks.map((book, idx) => {
                  const look = spineAppearance(
                    `${book.title}-${book.author}`,
                    book.pages,
                    book.spineColor,
                    book.bindingMaterial,
                  )
                  const isSelected = selectedBook?.id === book.id
                  const isReading = book.status === 'READING'
                  const isDragging = draggingId === book.id
                  const isDragTarget = dragOverId === book.id && draggingId && draggingId !== book.id
                  const isLeaningLast =
                    rowBooks.length >= 3 && idx === rowBooks.length - 1 && !isSelected && !isDragging

                  return (
                    <button
                      key={book.id}
                      type="button"
                      draggable={canDrag}
                      data-selected={isSelected}
                      onClick={() => setSelectedId(book.id)}
                      onDragStart={(e) => {
                        if (!canDrag) return
                        setDraggingId(book.id)
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', book.id)
                      }}
                      onDragOver={(e) => {
                        if (!canDrag || !draggingId || draggingId === book.id) return
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOverId !== book.id) setDragOverId(book.id)
                      }}
                      onDragLeave={() => {
                        if (dragOverId === book.id) setDragOverId(null)
                      }}
                      onDrop={(e) => {
                        if (!canDrag) return
                        e.preventDefault()
                        const sourceId = draggingId || e.dataTransfer.getData('text/plain')
                        setDraggingId(null)
                        setDragOverId(null)
                        if (sourceId) {
                          void moveBook(sourceId, book.id)
                        }
                      }}
                      onDragEnd={() => {
                        setDraggingId(null)
                        setDragOverId(null)
                      }}
                      title={
                        canDrag
                          ? `${book.title} — ${book.author} (clique para abrir ou arraste para mover)`
                          : `${book.title} — ${book.author}`
                      }
                      className={`book-spine binding-${look.material} shrink-0 flex flex-col items-center justify-between py-3 px-1.5 select-none focus-visible:outline-2 ${
                        canDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                      } ${isDragging ? 'opacity-45 scale-95' : ''}`}
                      style={{
                        width: `${look.widthPx}px`,
                        height: `${look.heightPx}px`,
                        backgroundColor: look.bg,
                        color: look.fg,
                        marginLeft: isLeaningLast ? '10px' : undefined,
                        transform: isLeaningLast ? 'rotate(-7deg) translateY(2px)' : undefined,
                        transformOrigin: 'bottom left',
                        boxShadow: isDragTarget ? 'inset 4px 0 0 0 var(--accent), 0 0 0 2px var(--accent)' : undefined,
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

                {rowBooks.length >= 3 && <BrassBookend idSuffix={`s${shelfIndex}`} />}
              </div>
            </div>

            <div className="shelf-wood-ledge w-full" />
          </div>
        ))}
      </div>

      {/* Bandeja de leitura do volume puxado com livro 3D + controles de posição */}
      {selectedBook && selectedLook && (
        <div className="flex flex-col gap-5 border-t border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onReorder && (
              <div className="inline-flex items-center rounded-xl border border-[var(--border)] overflow-hidden">
                <button
                  type="button"
                  disabled={savingOrder || selectedIndex <= 0}
                  onClick={() => void shiftSelected(-1)}
                  title="Mover para a esquerda na estante"
                  className="px-2.5 py-2 text-xs font-mono text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--accent)] disabled:opacity-35 cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={savingOrder || selectedIndex === -1 || selectedIndex >= orderedBooks.length - 1}
                  onClick={() => void shiftSelected(1)}
                  title="Mover para a direita na estante"
                  className="border-l border-[var(--border)] px-2.5 py-2 text-xs font-mono text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--accent)] disabled:opacity-35 cursor-pointer"
                >
                  →
                </button>
              </div>
            )}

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
