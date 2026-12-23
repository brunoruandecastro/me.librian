"use client"

import Link from 'next/link'
import { Suspense, useCallback, useEffect, useState } from 'react'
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
} from '@/lib/icons'
import { BOOK_STATUS_OPTIONS, statusLabel } from '@/lib/bookStatus'
import { ApiBookStatus, Book, BookPage, bookService, Shelf } from '@/services/bookService'

type DialogState = {
  title: string
  message: string
  tone: 'success' | 'warning' | 'error'
}

type StatusFilter = 'ALL' | ApiBookStatus

const PAGE_SIZE = 16

function ShelfPageContent() {
  const searchParams = useSearchParams()
  const query = (searchParams.get('q') || '').trim()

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
  const [shelfName, setShelfName] = useState('')
  const [shelfDesc, setShelfDesc] = useState('')
  const [shelfPublic, setShelfPublic] = useState(true)
  const [assigningBook, setAssigningBook] = useState<Book | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Book | null>(null)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)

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
        title: 'Status atualizado',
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
        title: 'Livro duplicado',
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
      // se apagar o último da página, volta uma
      if (books.length === 1 && page > 0) {
        setPage((current) => current - 1)
      } else {
        await loadBooks()
      }
      setDialog({
        tone: 'success',
        title: 'Livro removido',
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
      <section className="mb-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-muted)] px-3 py-1 text-xs uppercase tracking-[0.18em] text-[var(--accent-light)]">
                <ShelfIcon className="h-3.5 w-3.5" />
                Estante completa
              </div>
              <h1
                className="text-4xl font-semibold text-[var(--text-primary)]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Gerencie suas leituras
              </h1>
              <p className="mt-2 max-w-2xl text-[var(--text-secondary)]">
                Altere status, edite detalhes, duplique para variar só o necessário ou remova volumes da estante.
              </p>
              {query && (
                <p className="mt-2 text-sm text-[var(--accent-light)]">
                  Busca: “{query}” · {pageMeta.totalElements} resultado(s)
                </p>
              )}
            </div>
            <Link
              href="/books/new"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-5 py-3 font-semibold text-[#1a1208] transition hover:bg-[var(--accent-light)]"
            >
              <AddBookIcon className="h-5 w-5" />
              Adicionar livro
            </Link>
          </div>
        </section>

        <div className="mb-8 space-y-4">
          <TactileBookshelf
            books={books}
            booksPerShelf={8}
            headerLabel={`${pageMeta.totalElements} volume(s) na madeira`}
            emptyMessage="Sua estante ainda está vazia."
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

        <div className="mb-8">
          <BookXlsxActions bookCount={pageMeta.totalElements} onImported={loadBooks} />
        </div>

        <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              <ShelfIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
              Prateleiras personalizadas
            </div>
            <button
              type="button"
              onClick={openCreateShelfModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-light)] transition hover:bg-[var(--accent)]/25"
            >
              <AddBookIcon className="h-3.5 w-3.5" />
              Nova prateleira
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <FilterChip
              active={activeShelfId === null}
              onClick={() => setActiveShelfId(null)}
              label="Todas as prateleiras"
            />
            {shelves.map((shelf) => (
              <div key={shelf.id} className="inline-flex items-center gap-1">
                <FilterChip
                  active={activeShelfId === shelf.id}
                  onClick={() => setActiveShelfId(shelf.id)}
                  label={`${shelf.name} (${shelf.bookCount})`}
                />
                <button
                  type="button"
                  onClick={() => openEditShelfModal(shelf)}
                  title={`Editar ${shelf.name}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <EditIcon className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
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

        {loading && <ExLibrisSeal variant="loading" title="Consultando o catálogo da estante…" />}

        {error && (
          <div className="mb-6 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-light)] p-4 text-[var(--danger)]">
            {error}
          </div>
        )}

        {!loading && (
        <div className="space-y-3">
          {books.map((book) => (
            <article
              key={book.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 md:p-5"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <Link href={`/books/${book.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-wood-elevated">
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
                      <h2 className="truncate font-serif text-lg font-semibold text-text-primary hover:text-brass-light">
                        {book.title}
                      </h2>
                      <p className="truncate text-sm text-text-secondary">{book.author}</p>
                      <p className="mt-1 font-mono text-xs text-text-muted">
                        {book.year ? `${book.year} · ` : ''}
                        {statusLabel(book.status)}
                      </p>
                    </div>
                  </Link>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="sr-only" htmlFor={`status-${book.id}`}>Status</label>
                  <select
                    id={`status-${book.id}`}
                    value={book.status}
                    disabled={busyId === book.id}
                    onChange={(event) => handleStatusChange(book, event.target.value as ApiBookStatus)}
                    className="field-input min-w-[10rem] rounded-xl px-3 py-2 text-sm"
                  >
                    {BOOK_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === book.id}
                      onClick={() => setAssigningBook(book)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                      title="Organizar em prateleiras"
                    >
                      <ShelfIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === book.id}
                      onClick={() => setEditingBook(book)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                      title="Editar livro"
                    >
                      <EditIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === book.id}
                      onClick={() => handleDuplicate(book)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                      title="Duplicar livro"
                    >
                      <DuplicateIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === book.id}
                      onClick={() => setConfirmDelete(book)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-secondary)] transition hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-50"
                      title="Excluir livro"
                    >
                      <DeleteIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          {books.length === 0 && (
            <div className="py-6">
              <ExLibrisSeal
                variant="empty"
                title="Nada por aqui."
                subtitle={
                  query
                    ? `Nenhum volume encontrado para “${query}”. Quer procurar pelo ISBN?`
                    : 'Nenhum volume nesta prateleira. Quer procurar pelo ISBN e acrescentar um exemplar?'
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
          )}

          <Pagination
            className="pt-4"
            page={pageMeta.page}
            totalPages={pageMeta.totalPages}
            totalElements={pageMeta.totalElements}
            onPageChange={handlePageChange}
          />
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
              title: 'Livro atualizado',
              message: `As alterações em “${updated.title}” foram salvas.`,
            })
          }}
        />
      )}

        {confirmDelete && (
          <Modal
            title="Excluir da estante?"
            message={`Remover “${confirmDelete.title}”? Essa ação não pode ser desfeita.`}
            confirmLabel="Excluir"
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
            className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-[var(--text-primary)]">
                {shelfModal.mode === 'create' ? 'Nova prateleira' : 'Editar prateleira'}
              </h3>
              <button
                type="button"
                onClick={() => setShelfModal(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--hover)]"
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
            <label className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={shelfPublic}
                onChange={(e) => setShelfPublic(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Visível na minha estante pública
            </label>
            <div className="flex items-center gap-2 pt-2">
              {shelfModal.mode === 'edit' && shelfModal.shelf && (
                <button
                  type="button"
                  onClick={() => handleDeleteShelf(shelfModal.shelf!)}
                  className="rounded-xl border border-[var(--danger)]/40 px-4 py-2.5 text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger-light)]"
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
            className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Prateleiras</h3>
                <p className="text-xs text-[var(--text-secondary)] truncate max-w-xs">{assigningBook.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningBook(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--hover)]"
                aria-label="Fechar"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            {shelves.length === 0 ? (
              <div className="py-4 text-center space-y-3">
                <p className="text-sm text-[var(--text-secondary)]">Você ainda não criou nenhuma prateleira.</p>
                <button
                  type="button"
                  onClick={() => {
                    setAssigningBook(null)
                    openCreateShelfModal()
                  }}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[#1a1208]"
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
                      className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3.5 py-2.5 cursor-pointer hover:border-[var(--accent)]/40"
                    >
                      <span className="text-sm text-[var(--text-primary)]">{shelf.name}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleBookInShelf(shelf, assigningBook)}
                        className="h-4 w-4 accent-[var(--accent)]"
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
        <Suspense
          fallback={
            <div className="flex justify-center py-20">
              <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--accent)]" />
            </div>
          }
        >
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
      className={`min-h-[44px] rounded-full px-4 py-2 text-sm transition cursor-pointer ${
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
        className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 pb-6 pt-8 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--hover)]"
          aria-label="Fechar"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
        {icon && (
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success-light)] ring-4 ring-[var(--success)]/20">
            <SuccessIcon className="h-6 w-6 text-[var(--success)]" />
          </div>
        )}
        <h3 className="text-xl font-semibold text-[var(--text-primary)]">{title}</h3>
        <p className="mt-2 text-[var(--text-secondary)]">{message}</p>
        <div className="mt-6 flex gap-3">
          {danger && (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[var(--border)] px-4 py-3 text-[var(--text-secondary)]"
            >
              Cancelar
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 rounded-xl px-4 py-3 font-semibold ${
              danger
                ? 'bg-[var(--danger)] text-white'
                : 'bg-[var(--accent)] text-[#1a1208] hover:bg-[var(--accent-light)]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
