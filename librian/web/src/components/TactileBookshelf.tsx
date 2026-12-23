"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import ExLibrisSeal from "@/components/ExLibrisSeal"
import TypographicCover from "@/components/TypographicCover"
import {
  ApiBookStatus,
  BOOK_STATUS_OPTIONS,
  BindingMaterial,
  spineAppearance,
  spineTitleFontSizePx,
  statusLabel,
} from "@/lib/bookStatus"
import type { BookPlacement } from "@/services/bookService"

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
  shelfRow?: number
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
  onReorder?: (placements: BookPlacement[]) => Promise<void> | void
  busyBookId?: string | null
  headerLabel?: string
  booksPerShelf?: number
}

function buildRowsFromBooks(books: ShelfSpineBook[], booksPerShelf: number, extraRows: number): ShelfSpineBook[][] {
  const safePerShelf = Math.max(4, booksPerShelf)
  const hasExplicitRows = books.some((b) => b.shelfRow != null)

  if (!hasExplicitRows) {
    const rows: ShelfSpineBook[][] = []
    for (let i = 0; i < books.length; i += safePerShelf) {
      rows.push(books.slice(i, i + safePerShelf))
    }
    if (rows.length === 0) rows.push([])
    for (let e = 0; e < extraRows; e++) rows.push([])
    return rows
  }

  let maxRow = 0
  for (const b of books) {
    if (b.shelfRow != null && b.shelfRow > maxRow) {
      maxRow = b.shelfRow
    }
  }
  const totalRows = Math.max(1, maxRow + 1) + extraRows
  const rows: ShelfSpineBook[][] = Array.from({ length: totalRows }, () => [])

  books.forEach((b, idx) => {
    const targetRow = b.shelfRow != null ? b.shelfRow : Math.min(totalRows - 1, Math.floor(idx / safePerShelf))
    rows[targetRow].push(b)
  })

  rows.forEach((row) => {
    row.sort((a, b) => (a.shelfPosition ?? Number.MAX_SAFE_INTEGER) - (b.shelfPosition ?? Number.MAX_SAFE_INTEGER))
  })

  return rows
}

function rowsToPlacements(rows: ShelfSpineBook[][]): BookPlacement[] {
  const placements: BookPlacement[] = []
  rows.forEach((row, rowIdx) => {
    row.forEach((book, posIdx) => {
      placements.push({
        bookId: book.id,
        shelfRow: rowIdx,
        shelfPosition: posIdx,
      })
    })
  })
  return placements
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
  const [extraRows, setExtraRows] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(books[0]?.id ?? null)
  const [flipped3d, setFlipped3d] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverBookId, setDragOverBookId] = useState<string | null>(null)
  const [dragOverRow, setDragOverRow] = useState<number | null>(null)
  const [savingOrder, setSavingOrder] = useState(false)

  useEffect(() => {
    setLocalBooks(books)
  }, [books])

  const shelves = useMemo(() => {
    if (sortMode === 'default') {
      return buildRowsFromBooks(localBooks, booksPerShelf, extraRows)
    }

    const sorted = [...localBooks]
    if (sortMode === 'color') {
      sorted.sort((a, b) => {
        const ca = spineAppearance(`${a.title}-${a.author}`, a.pages, a.spineColor, a.bindingMaterial).bg
        const cb = spineAppearance(`${b.title}-${b.author}`, b.pages, b.spineColor, b.bindingMaterial).bg
        return ca.localeCompare(cb)
      })
    } else if (sortMode === 'pages') {
      sorted.sort((a, b) => (b.pages ?? 0) - (a.pages ?? 0))
    } else if (sortMode === 'author') {
      sorted.sort((a, b) => (a.author || '').localeCompare(b.author || '', 'pt-BR'))
    } else if (sortMode === 'year') {
      sorted.sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    }

    const size = Math.max(4, booksPerShelf)
    const rows: ShelfSpineBook[][] = []
    for (let i = 0; i < sorted.length; i += size) {
      rows.push(sorted.slice(i, i + size))
    }
    return rows.length > 0 ? rows : [[]]
  }, [localBooks, sortMode, booksPerShelf, extraRows])

  const flatOrdered = useMemo(() => shelves.flat(), [shelves])

  useEffect(() => {
    if (flatOrdered.length === 0) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !flatOrdered.some((b) => b.id === selectedId)) {
      setSelectedId(flatOrdered[0].id)
    }
  }, [flatOrdered, selectedId])

  useEffect(() => {
    setFlipped3d(false)
  }, [selectedId])

  const canDrag = Boolean(onReorder) && sortMode === 'default'

  const persistRows = async (nextRows: ShelfSpineBook[][]) => {
    // Remove trailing empty rows beyond extraRows when saving cleanly
    const placements = rowsToPlacements(nextRows)
    const placementMap = new Map(placements.map((p) => [p.bookId, p]))
    const updatedLocal = nextRows.flat().map((b) => {
      const p = placementMap.get(b.id)
      return p ? { ...b, shelfRow: p.shelfRow, shelfPosition: p.shelfPosition } : b
    })
    setLocalBooks(updatedLocal)
    setExtraRows(0)

    if (!onReorder) return
    try {
      setSavingOrder(true)
      await onReorder(placements)
    } finally {
      setSavingOrder(false)
    }
  }

  const moveBookToPosition = async (sourceId: string, targetRowIdx: number, targetBookId?: string) => {
    const nextRows = shelves.map((r) => [...r])
    let movedBook: ShelfSpineBook | null = null

    for (const row of nextRows) {
      const idx = row.findIndex((b) => b.id === sourceId)
      if (idx !== -1) {
        movedBook = row.splice(idx, 1)[0]
        break
      }
    }
    if (!movedBook) return

    while (nextRows.length <= targetRowIdx) {
      nextRows.push([])
    }

    const destRow = nextRows[targetRowIdx]
    if (targetBookId) {
      const targetIdx = destRow.findIndex((b) => b.id === targetBookId)
      if (targetIdx !== -1) {
        destRow.splice(targetIdx, 0, movedBook)
      } else {
        destRow.push(movedBook)
      }
    } else {
      destRow.push(movedBook)
    }

    setSortMode('default')
    await persistRows(nextRows)
  }

  const findSelectedCoords = (): { rowIdx: number; colIdx: number } | null => {
    if (!selectedId) return null
    for (let r = 0; r < shelves.length; r++) {
      const c = shelves[r].findIndex((b) => b.id === selectedId)
      if (c !== -1) return { rowIdx: r, colIdx: c }
    }
    return null
  }

  const shiftHorizontally = async (delta: -1 | 1) => {
    const coords = findSelectedCoords()
    if (!coords) return
    const nextRows = shelves.map((r) => [...r])
    const row = nextRows[coords.rowIdx]
    const targetCol = coords.colIdx + delta
    if (targetCol < 0 || targetCol >= row.length) return
    const [moved] = row.splice(coords.colIdx, 1)
    row.splice(targetCol, 0, moved)
    setSortMode('default')
    await persistRows(nextRows)
  }

  const shiftVertically = async (deltaRow: -1 | 1) => {
    const coords = findSelectedCoords()
    if (!coords) return
    const targetRow = coords.rowIdx + deltaRow
    if (targetRow < 0) return
    const nextRows = shelves.map((r) => [...r])
    while (nextRows.length <= targetRow) {
      nextRows.push([])
    }
    const [moved] = nextRows[coords.rowIdx].splice(coords.colIdx, 1)
    nextRows[targetRow].push(moved)
    setSortMode('default')
    await persistRows(nextRows)
  }

  const selectedBook = flatOrdered.find((b) => b.id === selectedId) ?? flatOrdered[0] ?? null
  const selectedCoords = findSelectedCoords()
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
      <div className="py-4">
        <ExLibrisSeal
          variant="empty"
          title="Nada por aqui."
          subtitle={emptyMessage}
        />
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background-elevated)]">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-3 text-xs text-text-muted">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono uppercase tracking-[0.16em] text-brass-light">
            {headerLabel || 'Estante'}
          </span>
          {canDrag && (
            <span className="hidden md:inline text-[11px] text-text-muted">
              · Arraste lombadas entre prateleiras
            </span>
          )}
          {savingOrder && (
            <span className="text-[11px] font-mono text-brass">Guardando posição…</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canDrag && (
            <button
              type="button"
              onClick={() => setExtraRows((n) => n + 1)}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-border bg-wood-surface px-3.5 font-mono text-xs font-medium text-text-secondary transition hover:border-brass/60 hover:text-brass-light cursor-pointer"
            >
              + Prateleira
            </button>
          )}
          <div
            role="group"
            aria-label="Ordenar estante"
            className="inline-flex flex-wrap items-center rounded-xl border border-border bg-wood-input p-1"
          >
            {SORT_LABELS.map((item) => {
              const active = sortMode === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSortMode(item.id)}
                  className={`min-h-[36px] min-w-[44px] rounded-lg px-3 font-mono text-xs transition cursor-pointer ${
                    active
                      ? 'bg-brass font-semibold text-brass-ink'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
          {onReorder && sortMode !== 'default' && (
            <button
              type="button"
              disabled={savingOrder}
              onClick={async () => {
                await persistRows(shelves)
                setSortMode('default')
              }}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-brass/50 bg-brass-muted px-3.5 font-mono text-xs font-semibold text-brass-light transition hover:bg-brass/25 cursor-pointer"
            >
              Fixar ordem
            </button>
          )}
        </div>
      </div>

      {/* Estante com múltiplas prateleiras físicas empilhadas */}
      <div className="divide-y divide-[var(--border-subtle)]/60">
        {shelves.map((rowBooks, shelfIndex) => {
          const isRowDropTarget = dragOverRow === shelfIndex && draggingId != null

          return (
            <div
              key={shelfIndex}
              className={`relative transition-colors ${isRowDropTarget ? 'bg-[var(--accent-muted)]/35' : ''}`}
              onDragOver={(e) => {
                if (!canDrag || !draggingId) return
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                if (dragOverRow !== shelfIndex) setDragOverRow(shelfIndex)
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node)) return
                if (dragOverRow === shelfIndex) setDragOverRow(null)
              }}
              onDrop={(e) => {
                if (!canDrag) return
                e.preventDefault()
                const sourceId = draggingId || e.dataTransfer.getData('text/plain')
                setDraggingId(null)
                setDragOverBookId(null)
                setDragOverRow(null)
                if (sourceId) {
                  void moveBookToPosition(sourceId, shelfIndex)
                }
              }}
            >
              <div className="flex items-center justify-between px-5 pt-3 text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--text-muted)]">
                <span>Prateleira {shelfIndex + 1}</span>
                <span>{rowBooks.length} volume(s)</span>
              </div>

              <div className="px-5 pt-3 pb-0">
                <div className="flex items-end gap-2 sm:gap-2.5 overflow-x-auto pb-1 pt-5 min-h-[224px]">
                  {rowBooks.length === 0 ? (
                    <div className="flex h-[180px] w-full items-center justify-center rounded-xl border border-dashed border-[var(--border)] text-xs font-mono text-[var(--text-muted)]">
                      {canDrag ? 'Arraste um livro para esta prateleira' : 'Prateleira vazia'}
                    </div>
                  ) : (
                    <>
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
                        const isDragTarget = dragOverBookId === book.id && draggingId && draggingId !== book.id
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
                              e.stopPropagation()
                              e.dataTransfer.dropEffect = 'move'
                              if (dragOverBookId !== book.id) setDragOverBookId(book.id)
                              if (dragOverRow !== shelfIndex) setDragOverRow(shelfIndex)
                            }}
                            onDragLeave={() => {
                              if (dragOverBookId === book.id) setDragOverBookId(null)
                            }}
                            onDrop={(e) => {
                              if (!canDrag) return
                              e.preventDefault()
                              e.stopPropagation()
                              const sourceId = draggingId || e.dataTransfer.getData('text/plain')
                              setDraggingId(null)
                              setDragOverBookId(null)
                              setDragOverRow(null)
                              if (sourceId) {
                                void moveBookToPosition(sourceId, shelfIndex, book.id)
                              }
                            }}
                            onDragEnd={() => {
                              setDraggingId(null)
                              setDragOverBookId(null)
                              setDragOverRow(null)
                            }}
                            title={
                              canDrag
                                ? `${book.title} — ${book.author} (clique ou arraste para mover)`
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
                                title="Lendo agora"
                                className="pointer-events-none absolute -top-3 right-2 h-6 w-2.5 bg-brass shadow-sm"
                                style={{
                                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                                }}
                              />
                            )}

                            <span
                              className="w-3/4 h-[1.5px] opacity-80 shrink-0"
                              style={{ backgroundColor: look.foil }}
                            />

                            <span
                              className="book-spine-text font-serif font-semibold tracking-wide truncate max-h-[126px] px-0.5"
                              style={{ fontSize: `${spineTitleFontSizePx(book.title)}px` }}
                            >
                              {book.title}
                            </span>

                            <span className="flex flex-col items-center gap-1 shrink-0 w-full">
                              {book.year && (
                                <span className="text-[9px] font-mono opacity-80 leading-none">
                                  {book.year}
                                </span>
                              )}
                              <span
                                className="w-3/4 h-[1.5px] opacity-80"
                                style={{ backgroundColor: look.foil }}
                              />
                            </span>
                          </button>
                        )
                      })}

                      {rowBooks.length >= 3 && <BrassBookend idSuffix={`s${shelfIndex}`} />}

                      {showDetailLinks && (
                        <Link
                          href="/books/new"
                          aria-label="Adicionar livro à estante"
                          title="Adicionar livro"
                          className="ml-1 shrink-0 flex h-[178px] w-[52px] flex-col items-center justify-between rounded-sm border border-dashed border-border-strong/70 bg-wood-input/40 py-3 px-1 text-text-muted transition-[border-color,color,transform,background-color] duration-300 ease-librian hover:-translate-y-2 hover:border-brass hover:bg-wood-surface hover:text-brass-light"
                        >
                          <span className="font-mono text-base leading-none">+</span>
                          <span className="book-spine-text font-mono text-[10px] uppercase tracking-[0.16em]">
                            Adicionar livro
                          </span>
                          <span className="h-[1.5px] w-4 bg-current opacity-50" />
                        </Link>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="shelf-wood-ledge w-full" />
            </div>
          )
        })}
      </div>

      {/* Bandeja de leitura do volume puxado */}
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
                <div className="book-3d-face book-3d-front overflow-hidden rounded border border-border bg-wood-elevated shadow-md">
                  {selectedBook.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedBook.coverUrl}
                      alt={selectedBook.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <TypographicCover
                      title={selectedBook.title}
                      author={selectedBook.author}
                      year={selectedBook.year}
                      pages={selectedBook.pages}
                      spineColor={selectedBook.spineColor}
                      bindingMaterial={selectedBook.bindingMaterial}
                      size="sm"
                    />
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
                {selectedCoords ? <span>· Prateleira {selectedCoords.rowIdx + 1}</span> : null}
                {selectedBook.pages ? <span>· {selectedBook.pages} pp.</span> : null}
                {selectedBook.rating != null ? <span>· ★ {selectedBook.rating}/5</span> : null}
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
            {onReorder && selectedCoords && (
              <div className="inline-flex items-center rounded-xl border border-border overflow-hidden">
                <button
                  type="button"
                  disabled={savingOrder || selectedCoords.colIdx <= 0}
                  onClick={() => void shiftHorizontally(-1)}
                  title="Mover para a esquerda"
                  aria-label="Mover para a esquerda"
                  className="min-h-[44px] min-w-[44px] px-2.5 text-xs font-mono text-text-secondary hover:bg-hover hover:text-brass disabled:opacity-35 cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={savingOrder || selectedCoords.colIdx >= (shelves[selectedCoords.rowIdx]?.length ?? 1) - 1}
                  onClick={() => void shiftHorizontally(1)}
                  title="Mover para a direita"
                  aria-label="Mover para a direita"
                  className="min-h-[44px] min-w-[44px] border-l border-border px-2.5 text-xs font-mono text-text-secondary hover:bg-hover hover:text-brass disabled:opacity-35 cursor-pointer"
                >
                  →
                </button>
                <button
                  type="button"
                  disabled={savingOrder || selectedCoords.rowIdx <= 0}
                  onClick={() => void shiftVertically(-1)}
                  title="Subir para a prateleira acima"
                  aria-label="Subir para a prateleira acima"
                  className="min-h-[44px] min-w-[44px] border-l border-border px-2.5 text-xs font-mono text-text-secondary hover:bg-hover hover:text-brass disabled:opacity-35 cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={() => void shiftVertically(1)}
                  title="Descer para a prateleira abaixo"
                  aria-label="Descer para a prateleira abaixo"
                  className="min-h-[44px] min-w-[44px] border-l border-border px-2.5 text-xs font-mono text-text-secondary hover:bg-hover hover:text-brass disabled:opacity-35 cursor-pointer"
                >
                  ↓
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setFlipped3d((f) => !f)}
              className="min-h-[44px] rounded-xl border border-border px-3.5 text-xs font-mono text-text-secondary transition hover:border-brass hover:text-brass-light cursor-pointer"
            >
              {flipped3d ? 'Ver capa' : 'Virar 3D'}
            </button>
            {onStatusChange && (
              <select
                aria-label="Alterar status"
                value={selectedBook.status}
                disabled={busyBookId === selectedBook.id}
                onChange={(e) => onStatusChange(selectedBook, e.target.value as ApiBookStatus)}
                className="field-input !w-auto min-h-[44px] min-w-[9.5rem] !py-2 !px-3 text-xs"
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
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brass px-4 text-xs font-semibold text-brass-ink transition hover:bg-brass-light"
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
