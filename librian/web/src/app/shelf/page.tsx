"use client"

import Link from 'next/link'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Layout from '@/components/Layout'
import ProtectedRoute from '@/components/ProtectedRoute'
import BookXlsxActions from '@/components/BookXlsxActions'
import BookEditModal from '@/components/BookEditModal'
import ExLibrisSeal from '@/components/ExLibrisSeal'
import Pagination from '@/components/Pagination'
import TactileBookshelf from '@/components/TactileBookshelf'
import TypographicCover from '@/components/TypographicCover'
import {
  AddBookIcon,
  CloseIcon,
  DeleteIcon,
  DuplicateIcon,
  EditIcon,
  ShelfIcon,
  SuccessIcon,
  UploadIcon,
} from '@/lib/icons'
import { BOOK_STATUS_OPTIONS, statusLabel } from '@/lib/bookStatus'
import { ApiBookStatus, Book, BookPage, bookService, Shelf } from '@/services/bookService'

type DialogState = {
  title: string
  message: string
  tone: 'success' | 'warning' | 'error'
}

type StatusFilter = 'ALL' | ApiBookStatus
type ViewMode = 'shelf' | 'list'

const PAGE_SIZE = 16

function ShelfPageContent() {
  const searchParams = useSearchParams()
  const query = (searchParams.get('q') || '').trim()

  const [viewMode, setViewMode] = useState<ViewMode>(query ? 'list' : 'shelf')
  const [books, setBooks] = useState<Book[]>([])
  const [pageMeta, setPageMeta] = useState<Pick<BookPage, 'page' | 'totalPages' | 'totalElements' | 'first' | 'last'>>({
    page: 0,
    totalPages: 0,
    totalElements: 0,
    first: true,
    last: true,
  })
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [shelves, setShelves] = useState<Shelf[]>([])
  const [activeShelfId, setActiveShelfId] = useState<string | null>(null)
  const [shelfModal, setShelfModal] = useState<{ mode: 'create' | 'edit'; shelf?: Shelf } | null>(null)
  const [xlsxModalOpen, setXlsxModalOpen] = useState(false)
  const [shelfName, setShelfName] = useState('')
  const [shelfDesc, setShelfDesc] = useState('')
  const [shelfPublic, setShelfPublic] = useState(true)
  const [assigningBook, setAssigningBook] = useState<Book | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Book | null>(null)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const menuContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!menuContainerRef.current?.contains(event.target as Node)) {
        setOpenMenuId(null)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  const loadShelves = useCallback(async () => {
    try {
      setShelves(await bookService.getShelves())
    } catch {
      setShelves([])
    }
  }, [])

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await bookService.getBooks({
        page,
        size: PAGE_SIZE,
        status: filter === 'ALL' ? undefined : filter,
        shelfId: activeShelfId || undefined,
        q: query || undefined,
      })
      setBooks(result.content)
      setPageMeta({
        page: result.page,
        totalPages: result.totalPages,
        totalElements: result.totalElements,
        first: result.first,
        last: result.last,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar estante')
    } finally {
      setLoading(false)
    }
  }, [page, filter, activeShelfId, query])

  useEffect(() => {
    loadShelves()
  }, [loadShelves])

  useEffect(() => {
    setPage(0)
  }, [filter, activeShelfId, query])

  useEffect(() => {
    loadBooks()
  }, [loadBooks])

  const activeShelf = shelves.find((s) => s.id === activeShelfId) || null

  const openCreateShelfModal = () => {
    setShelfName('')
    setShelfDesc('')
    setShelfPublic(true)
    setShelfModal({ mode: 'create' })
  }

  const openEditShelfModal = (shelf: Shelf) => {
    setShelfName(shelf.name)
    setShelfDesc(shelf.description || '')
    setShelfPublic(shelf.isPublic)
    setShelfModal({ mode: 'edit', shelf })
  }

  const handleSaveShelf = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!shelfModal || !shelfName.trim()) return
    try {
      if (shelfModal.mode === 'create') {
        await bookService.createShelf({
          name: shelfName.trim(),
          description: shelfDesc.trim() || undefined,
          isPublic: shelfPublic,
        })
      } else if (shelfModal.shelf) {
        await bookService.updateShelf(shelfModal.shelf.id, {
          name: shelfName.trim(),
          description: shelfDesc.trim() || undefined,
          isPublic: shelfPublic,
        })
      }
      setShelfModal(null)
      await loadShelves()
    } catch (err) {
      setDialog({
        tone: 'error',
        title: 'Erro na prateleira',
        message: err instanceof Error ? err.message : 'Não foi possível salvar a prateleira.',
      })
    }
  }

  const handleDeleteShelf = async (shelf: Shelf) => {
    try {
      await bookService.deleteShelf(shelf.id)
      if (activeShelfId === shelf.id) {
        setActiveShelfId(null)
      }
      setShelfModal(null)
      await loadShelves()
    } catch (err) {
      setDialog({
        tone: 'error',
        title: 'Erro ao excluir prateleira',
        message: err instanceof Error ? err.message : 'Não foi possível excluir a prateleira.',
      })
    }
  }

  const handleToggleBookInShelf = async (shelf: Shelf, book: Book) => {
    const isMember = shelf.bookIds.includes(book.id)
    try {
      const updated = isMember
        ? await bookService.removeBookFromShelf(shelf.id, book.id)
        : await bookService.addBookToShelf(shelf.id, book.id)
      setShelves((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
      if (activeShelfId === shelf.id) {
        await loadBooks()
      }
    } catch (err) {
      setDialog({
        tone: 'error',
        title: 'Erro ao atualizar prateleira',
        message: err instanceof Error ? err.message : 'Não foi possível atualizar o vínculo.',
      })
    }
  }

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleStatusChange = async (book: Book, status: ApiBookStatus) => {
    try {
      setBusyId(book.id)
      await bookService.updateBook(book.id, bookService.toUpdatePayload(book, { status }))
      await loadBooks()
      setDialog({
        tone: 'success',
        title: 'Situação atualizada',
        message: `“${book.title}” agora está como ${statusLabel(status)}.`,
      })
    } catch (err) {
      setDialog({
        tone: 'error',
        title: 'Não foi possível atualizar',
        message: err instanceof Error ? err.message : 'Erro ao alterar status',
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleDuplicate = async (book: Book) => {
    try {
      setBusyId(book.id)
      const copy = await bookService.duplicateBook(book)
      await loadBooks()
      setDialog({
        tone: 'success',
        title: 'Exemplar duplicado',
        message: `Criamos “${copy.title}”. Você pode editar só o que precisar na cópia.`,
      })
    } catch (err) {
      setDialog({
        tone: 'error',
        title: 'Falha ao duplicar',
        message: err instanceof Error ? err.message : 'Erro ao duplicar livro',
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async () => {
    if (!confirmDelete) return
    const book = confirmDelete
    try {
      setBusyId(book.id)
      await bookService.deleteBook(book.id)
      setConfirmDelete(null)
      if (books.length === 1 && page > 0) {
        setPage((current) => current - 1)
      } else {
        await loadBooks()
      }
      setDialog({
        tone: 'success',
        title: 'Volume retirado',
        message: `“${book.title}” saiu da sua estante.`,
      })
    } catch (err) {
      setDialog({
        tone: 'error',
        title: 'Falha ao excluir',
        message: err instanceof Error ? err.message : 'Erro ao excluir livro',
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      {/* Cabeçalho compacto */}
      <section className="mb-6 pt-2">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-1 font-mono text-xs uppercase tracking-[0.18em] text-brass">
              Acervo · {pageMeta.totalElements} volume(s)
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-text-primary">
              Inventário da estante
            </h1>
            {query && (
              <p className="mt-1.5 font-mono text-xs text-brass-light">
                Busca por “{query}” · {pageMeta.totalElements} volume(s) encontrado(s)
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Alternador Estante | Lista */}
            <div
              role="group"
              aria-label="Modo de visualização"
              className="inline-flex items-center rounded-xl border border-border bg-wood-input p-1"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'shelf'}
                onClick={() => setViewMode('shelf')}
                className={`min-h-[36px] rounded-lg px-3.5 font-mono text-xs transition cursor-pointer ${
                  viewMode === 'shelf'
                    ? 'bg-brass font-semibold text-brass-ink'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Estante
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`min-h-[36px] rounded-lg px-3.5 font-mono text-xs transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-brass font-semibold text-brass-ink'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Lista
              </button>
            </div>

            <button
              type="button"
              onClick={() => setXlsxModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-wood-surface px-3.5 text-xs font-mono text-text-secondary transition hover:border-brass/50 hover:text-brass-light cursor-pointer"
            >
              <UploadIcon className="h-4 w-4" />
              Planilha
            </button>

            <Link
              href="/books/new"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brass px-4 py-2 text-sm font-semibold text-brass-ink transition hover:bg-brass-light"
            >
              <AddBookIcon className="h-4 w-4" />
              Catalogar
            </Link>
          </div>
        </div>
      </section>

      {/* Barra única de filtros (Prateleiras + Status) */}
      <section className="mb-6 rounded-2xl border border-border bg-wood-surface p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="shelf-select" className="sr-only">Prateleira</label>
          <select
            id="shelf-select"
            value={activeShelfId ?? ''}
            onChange={(e) => setActiveShelfId(e.target.value || null)}
            className="field-input !w-auto min-h-[44px] min-w-[12rem] !py-2 !px-3 text-sm"
          >
            <option value="">Todas as prateleiras</option>
            {shelves.map((shelf) => (
              <option key={shelf.id} value={shelf.id}>
                {shelf.name} ({shelf.bookCount})
              </option>
            ))}
          </select>

          {activeShelf && (
            <button
              type="button"
              onClick={() => openEditShelfModal(activeShelf)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-mono text-text-secondary hover:border-brass/50 hover:text-brass-light cursor-pointer"
            >
              <EditIcon className="h-3.5 w-3.5" />
              Editar prateleira
            </button>
          )}

          <button
            type="button"
            onClick={openCreateShelfModal}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-mono text-text-secondary hover:border-brass/50 hover:text-brass-light cursor-pointer"
          >
            <AddBookIcon className="h-3.5 w-3.5" />
            Nova prateleira
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border-subtle">
          <FilterChip active={filter === 'ALL'} onClick={() => setFilter('ALL')} label="Todos" />
          {BOOK_STATUS_OPTIONS.map((option) => (
            <FilterChip
              key={option.value}
              active={filter === option.value}
              onClick={() => setFilter(option.value)}
              label={option.label}
            />
          ))}
        </div>
      </section>

      {error && (
        <div className="mb-6 rounded-2xl border border-danger/30 bg-danger-light p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <ExLibrisSeal variant="loading" title="Consultando o catálogo da estante…" />
      ) : books.length === 0 ? (
        <div className="py-6">
          <ExLibrisSeal
            variant="empty"
            title="Nada por aqui."
            subtitle={
              query
                ? `Nenhum volume encontrado para “${query}”. Quer procurar pelo ISBN?`
                : 'Nenhum volume nesta seleção. Quer procurar pelo ISBN e acrescentar um exemplar?'
            }
            action={
              <Link
                href="/books/new"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brass px-5 py-2.5 text-sm font-semibold text-brass-ink transition hover:bg-brass-light"
              >
                <AddBookIcon className="h-4 w-4" />
                Procurar pelo ISBN
              </Link>
            }
          />
        </div>
      ) : viewMode === 'shelf' ? (
        <div className="space-y-4">
          <TactileBookshelf
            books={books}
            booksPerShelf={8}
            headerLabel={`${pageMeta.totalElements} volume(s) na madeira`}
            emptyMessage="Nada por aqui. Quer procurar pelo ISBN?"
            busyBookId={busyId}
            onReorder={async (placements) => {
              await bookService.reorderBooks(placements)
              const byId = new Map(books.map((b) => [b.id, b]))
              const reordered: Book[] = placements.flatMap((p) => {
                const found = byId.get(p.bookId)
                return found ? [{ ...found, shelfRow: p.shelfRow, shelfPosition: p.shelfPosition }] : []
              })
              setBooks(reordered)
            }}
            onStatusChange={(spineBook, status) => {
              const target = books.find((b) => b.id === spineBook.id)
              if (target) {
                void handleStatusChange(target, status)
              }
            }}
          />
          <Pagination
            page={pageMeta.page}
            totalPages={pageMeta.totalPages}
            totalElements={pageMeta.totalElements}
            onPageChange={handlePageChange}
          />
        </div>
      ) : (
        <div ref={menuContainerRef} className="space-y-2.5">
          {books.map((book) => {
            const isMenuOpen = openMenuId === book.id
            return (
              <article
                key={book.id}
                className="rounded-2xl border border-border bg-wood-surface p-3.5 sm:p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link href={`/books/${book.id}`} className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div className="h-16 w-11 shrink-0 overflow-hidden rounded-md border border-border bg-wood-elevated">
                      {book.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={book.coverUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <TypographicCover
                          title={book.title}
                          author={book.author}
                          year={book.year}
                          pages={book.pages}
                          spineColor={book.spineColor}
                          bindingMaterial={book.bindingMaterial}
                          size="xs"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-serif text-base sm:text-lg font-semibold text-text-primary hover:text-brass-light">
                        {book.title}
                      </h2>
                      <p className="truncate text-sm text-text-secondary">
                        {book.author}
                        {book.year ? <span className="font-mono text-xs text-text-muted"> · {book.year}</span> : null}
                      </p>
                    </div>
                  </Link>

                  <div className="flex items-center justify-end gap-2">
                    <label className="sr-only" htmlFor={`status-${book.id}`}>Status</label>
                    <select
                      id={`status-${book.id}`}
                      value={book.status}
                      disabled={busyId === book.id}
                      onChange={(event) => handleStatusChange(book, event.target.value as ApiBookStatus)}
                      className="field-input !w-auto min-h-[44px] min-w-[9.5rem] !py-2 !px-3 text-xs"
                    >
                      {BOOK_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>

                    <div className="relative">
                      <button
                        type="button"
                        disabled={busyId === book.id}
                        aria-expanded={isMenuOpen}
                        aria-haspopup="menu"
                        aria-label={`Mais ações para ${book.title}`}
                        onClick={() => setOpenMenuId(isMenuOpen ? null : book.id)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border text-text-secondary transition hover:border-brass/50 hover:text-brass-light disabled:opacity-50 cursor-pointer font-mono text-base"
                      >
                        ⋯
                      </button>

                      {isMenuOpen && (
                        <div
                          role="menu"
                          className="absolute right-0 mt-1.5 w-48 rounded-2xl border border-border bg-wood-panel p-1.5 shadow-xl z-40"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null)
                              setAssigningBook(book)
                            }}
                            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-text-secondary hover:bg-hover hover:text-text-primary cursor-pointer"
                          >
                            <ShelfIcon className="h-4 w-4" />
                            Prateleiras
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null)
                              setEditingBook(book)
                            }}
                            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-text-secondary hover:bg-hover hover:text-text-primary cursor-pointer"
                          >
                            <EditIcon className="h-4 w-4" />
                            Editar ficha
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null)
                              void handleDuplicate(book)
                            }}
                            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-text-secondary hover:bg-hover hover:text-text-primary cursor-pointer"
                          >
                            <DuplicateIcon className="h-4 w-4" />
                            Duplicar
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null)
                              setConfirmDelete(book)
                            }}
                            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-danger hover:bg-danger-light cursor-pointer"
                          >
                            <DeleteIcon className="h-4 w-4" />
                            Retirar da estante
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            )
          })}

          <Pagination
            className="pt-4"
            page={pageMeta.page}
            totalPages={pageMeta.totalPages}
            totalElements={pageMeta.totalElements}
            onPageChange={handlePageChange}
          />
        </div>
      )}

      {xlsxModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setXlsxModalOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl border border-border bg-wood-panel p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-text-primary">
                Importar ou exportar planilha
              </h3>
              <button
                type="button"
                onClick={() => setXlsxModalOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-muted hover:bg-hover cursor-pointer"
                aria-label="Fechar"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <BookXlsxActions
              bookCount={pageMeta.totalElements}
              onImported={async () => {
                await loadBooks()
                setXlsxModalOpen(false)
              }}
            />
          </div>
        </div>
      )}

      {editingBook && (
        <BookEditModal
          book={editingBook}
          onClose={() => setEditingBook(null)}
          onSaved={async (updated) => {
            setEditingBook(null)
            await loadBooks()
            setDialog({
              tone: 'success',
              title: 'Ficha atualizada',
              message: `As alterações em “${updated.title}” foram guardadas.`,
            })
          }}
        />
      )}

      {confirmDelete && (
        <Modal
          title="Retirar da estante?"
          message={`Remover “${confirmDelete.title}”? Essa ação não pode ser desfeita.`}
          confirmLabel="Retirar"
          danger
          onClose={() => setConfirmDelete(null)}
          onConfirm={handleDelete}
        />
      )}

      {dialog && (
        <Modal
          title={dialog.title}
          message={dialog.message}
          confirmLabel="Entendi"
          onClose={() => setDialog(null)}
          onConfirm={() => setDialog(null)}
          icon
        />
      )}

      {shelfModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShelfModal(null)}
        >
          <form
            onSubmit={handleSaveShelf}
            className="relative w-full max-w-md rounded-2xl border border-border bg-wood-surface p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-text-primary">
                {shelfModal.mode === 'create' ? 'Nova prateleira' : 'Editar prateleira'}
              </h3>
              <button
                type="button"
                onClick={() => setShelfModal(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-muted hover:bg-hover cursor-pointer"
                aria-label="Fechar"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="field-label" htmlFor="shelf-name">Nome</label>
              <input
                id="shelf-name"
                type="text"
                value={shelfName}
                onChange={(e) => setShelfName(e.target.value)}
                placeholder="ex: Ficção científica, Favoritos"
                required
                maxLength={80}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="shelf-desc">Descrição (opcional)</label>
              <textarea
                id="shelf-desc"
                value={shelfDesc}
                onChange={(e) => setShelfDesc(e.target.value)}
                rows={2}
                maxLength={500}
                className="field-input"
              />
            </div>
            <label className="flex min-h-[44px] items-center gap-2.5 text-sm text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={shelfPublic}
                onChange={(e) => setShelfPublic(e.target.checked)}
                className="h-4 w-4 accent-[var(--brass)]"
              />
              Visível na minha estante pública
            </label>
            <div className="flex items-center gap-2 pt-2">
              {shelfModal.mode === 'edit' && shelfModal.shelf && (
                <button
                  type="button"
                  onClick={() => handleDeleteShelf(shelfModal.shelf!)}
                  className="min-h-[44px] rounded-xl border border-danger/40 px-4 text-sm font-semibold text-danger hover:bg-danger-light cursor-pointer"
                >
                  Excluir
                </button>
              )}
              <button type="submit" className="btn-primary flex-1">
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}

      {assigningBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setAssigningBook(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-border bg-wood-surface p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-semibold text-text-primary">Prateleiras</h3>
                <p className="text-xs text-text-secondary truncate max-w-xs">{assigningBook.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningBook(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-muted hover:bg-hover cursor-pointer"
                aria-label="Fechar"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            {shelves.length === 0 ? (
              <div className="py-4 text-center space-y-3">
                <p className="text-sm text-text-secondary">Você ainda não criou nenhuma prateleira.</p>
                <button
                  type="button"
                  onClick={() => {
                    setAssigningBook(null)
                    openCreateShelfModal()
                  }}
                  className="min-h-[44px] rounded-xl bg-brass px-4 py-2 text-sm font-semibold text-brass-ink cursor-pointer"
                >
                  Criar primeira prateleira
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {shelves.map((shelf) => {
                  const checked = shelf.bookIds.includes(assigningBook.id)
                  return (
                    <label
                      key={shelf.id}
                      className="flex min-h-[44px] items-center justify-between rounded-xl border border-border px-3.5 py-2 cursor-pointer hover:border-brass/40"
                    >
                      <span className="text-sm text-text-primary">{shelf.name}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleBookInShelf(shelf, assigningBook)}
                        className="h-4 w-4 accent-[var(--brass)]"
                      />
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default function ShelfPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <Suspense fallback={<ExLibrisSeal variant="loading" title="Abrindo o inventário…" />}>
          <ShelfPageContent />
        </Suspense>
      </Layout>
    </ProtectedRoute>
  )
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
        active
          ? 'bg-brass font-semibold text-brass-ink'
          : 'border border-border text-text-secondary hover:border-brass/40 hover:text-brass-light'
      }`}
    >
      {label}
    </button>
  )
}

function Modal({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
  danger,
  icon,
}: {
  title: string
  message: string
  confirmLabel: string
  onClose: () => void
  onConfirm: () => void
  danger?: boolean
  icon?: boolean
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-border bg-wood-surface px-6 pb-6 pt-8 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-muted hover:bg-hover cursor-pointer"
          aria-label="Fechar"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
        {icon && (
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success-light ring-4 ring-success/20">
            <SuccessIcon className="h-6 w-6 text-success" />
          </div>
        )}
        <h3 className="font-serif text-xl font-semibold text-text-primary">{title}</h3>
        <p className="mt-2 text-sm text-text-secondary">{message}</p>
        <div className="mt-6 flex gap-3">
          {danger && (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-border px-4 text-sm text-text-secondary cursor-pointer"
            >
              Cancelar
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 min-h-[44px] rounded-xl px-4 text-sm font-semibold cursor-pointer ${
              danger
                ? 'bg-danger text-white'
                : 'bg-brass text-brass-ink hover:bg-brass-light'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
