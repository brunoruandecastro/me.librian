"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { use, useEffect, useRef, useState } from "react"
import Layout from "@/components/Layout"
import ProtectedRoute from "@/components/ProtectedRoute"
import BookEditModal from "@/components/BookEditModal"
import ExLibrisSeal from "@/components/ExLibrisSeal"
import TypographicCover from "@/components/TypographicCover"
import type { BookEditFocusField } from "@/components/BookEditModal"
import {
  CloseIcon,
  DateIcon,
  DeleteIcon,
  DuplicateIcon,
  EditIcon,
  PublisherIcon,
  RatingIcon,
  SuccessIcon,
} from "@/lib/icons"
import { BOOK_STATUS_OPTIONS, spineAppearance, statusLabel } from "@/lib/bookStatus"
import {
  ApiBookStatus,
  Book,
  bookService,
} from "@/services/bookService"

type Props = {
  params: Promise<{ id: string }>
}

const PRIMARY_STATUSES: ApiBookStatus[] = ['OWNED', 'READING', 'READ', 'WISHLIST']
const SECONDARY_STATUSES: ApiBookStatus[] = ['PAUSED_READING', 'DONATING', 'SELLING']

function extractDominantColor(url: string, fallbackHex: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 16
        canvas.height = 24
        const ctx = canvas.getContext('2d')
        if (!ctx) return resolve(fallbackHex)
        ctx.drawImage(img, 0, 0, 16, 24)
        const { data } = ctx.getImageData(0, 0, 16, 24)
        let r = 0
        let g = 0
        let b = 0
        let count = 0
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue
          r += data[i]
          g += data[i + 1]
          b += data[i + 2]
          count++
        }
        if (count === 0) return resolve(fallbackHex)
        const toHex = (n: number) => Math.round(n / count).toString(16).padStart(2, '0')
        resolve(`#${toHex(r)}${toHex(g)}${toHex(b)}`)
      } catch {
        resolve(fallbackHex)
      }
    }
    img.onerror = () => resolve(fallbackHex)
    img.src = url
  })
}

export default function BookDetailPage({ params }: Props) {
  const { id } = use(params)
  const router = useRouter()
  const [book, setBook] = useState<Book | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [editFocus, setEditFocus] = useState<BookEditFocusField | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [flipped3d, setFlipped3d] = useState(false)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [tintColor, setTintColor] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ title: string; message: string } | null>(null)
  const moreMenuRef = useRef<HTMLDivElement>(null)

  const openEdit = (field: BookEditFocusField = 'title') => setEditFocus(field)

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!moreMenuRef.current?.contains(event.target as Node)) {
        setMoreMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  useEffect(() => {
    if (!book) return
    const fallback = spineAppearance(
      `${book.title}-${book.author}`,
      book.pages,
      book.spineColor,
      book.bindingMaterial,
    ).bg
    setTintColor(fallback)
    if (!book.coverUrl) return
    let active = true
    void extractDominantColor(book.coverUrl, fallback).then((hex) => {
      if (active) setTintColor(hex)
    })
    return () => {
      active = false
    }
  }, [book])

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setError(null)
        setBook(await bookService.getBookById(id))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar livro')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  const isSecondaryStatus = book ? SECONDARY_STATUSES.includes(book.status) : false

  const handleStatusChange = async (nextStatus: ApiBookStatus) => {
    if (!book || book.status === nextStatus) return
    try {
      setBusy(true)
      const updated = await bookService.updateBook(book.id, bookService.toUpdatePayload(book, { status: nextStatus }))
      setBook(updated)
      setDialog({
        title: 'Status atualizado',
        message: `Agora está como ${statusLabel(nextStatus)}.`,
      })
    } catch (err) {
      setDialog({
        title: 'Falha ao atualizar',
        message: err instanceof Error ? err.message : 'Não foi possível alterar o status.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleDuplicate = async () => {
    if (!book) return
    try {
      setBusy(true)
      const copy = await bookService.duplicateBook(book)
      setDialog({
        title: 'Livro duplicado',
        message: `Criamos “${copy.title}”.`,
      })
      router.push(`/books/${copy.id}`)
    } catch (err) {
      setDialog({
        title: 'Falha ao duplicar',
        message: err instanceof Error ? err.message : 'Não foi possível duplicar.',
      })
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!book) return
    try {
      setBusy(true)
      await bookService.deleteBook(book.id)
      router.push('/shelf')
    } catch (err) {
      setConfirmDelete(false)
      setDialog({
        title: 'Falha ao excluir',
        message: err instanceof Error ? err.message : 'Não foi possível excluir.',
      })
      setBusy(false)
    }
  }

  const metaItems = book
    ? [
        book.publisher
          ? { icon: PublisherIcon, label: 'Editora', value: book.publisher, field: 'publisher' as const }
          : null,
        book.year
          ? { icon: DateIcon, label: 'Ano', value: String(book.year), field: 'year' as const }
          : null,
        book.pages != null
          ? { icon: null, label: 'Páginas', value: String(book.pages), field: 'pages' as const }
          : null,
        book.isbn
          ? { icon: null, label: 'ISBN', value: book.isbn, field: 'isbn' as const }
          : null,
        book.genre
          ? { icon: null, label: 'Gênero', value: book.genre, field: 'genre' as const }
          : null,
        book.language
          ? { icon: null, label: 'Idioma', value: book.language, field: 'language' as const }
          : null,
        book.readDate
          ? { icon: DateIcon, label: 'Lido em', value: book.readDate, field: 'readDate' as const }
          : null,
      ].filter(Boolean) as Array<{
        icon: typeof PublisherIcon | null
        label: string
        value: string
        field: BookEditFocusField
      }>
    : []

  return (
    <ProtectedRoute>
      <Layout>
        <div className="relative overflow-hidden rounded-3xl">
          {tintColor && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-35 transition-colors duration-500 ease-librian"
              style={{
                background: `radial-gradient(ellipse 80% 70% at 22% 15%, ${tintColor}, transparent 72%)`,
              }}
            />
          )}

          <div className="relative mx-auto max-w-5xl px-4 py-8 md:py-10">
            <nav className="mb-8">
              <Link
                href="/shelf"
                className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-text-secondary transition hover:text-brass-light"
              >
                ← Voltar para a estante
              </Link>
            </nav>

          {loading && <ExLibrisSeal variant="loading" title="Retirando o volume da prateleira…" />}

          {error && (
            <div className="rounded-xl border border-danger/30 bg-danger-light p-4 text-danger">
              {error}
            </div>
          )}

          {!loading && book && (
            <div className="space-y-12">
              {/* Hero: capa + identidade */}
              <section className="grid items-start gap-8 md:grid-cols-[minmax(0,220px)_1fr] lg:grid-cols-[minmax(0,260px)_1fr] lg:gap-12">
                <div className="mx-auto w-full max-w-[260px] md:mx-0 space-y-3">
                  {(() => {
                    const look = spineAppearance(
                      `${book.title}-${book.author}`,
                      book.pages,
                      book.spineColor,
                      book.bindingMaterial,
                    )
                    return (
                      <>
                        <div className="book-3d-scene relative aspect-[2/3] w-full">
                          <div
                            className="book-3d-card h-full w-full cursor-pointer"
                            style={{ transform: flipped3d ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                            onClick={() => setFlipped3d((prev) => !prev)}
                            title="Clique para virar o volume (frente / contracapa)"
                          >
                            {/* Frente */}
                            <div className="book-3d-face book-3d-front overflow-hidden rounded-2xl border border-border bg-wood-elevated shadow-[0_20px_50px_-28px_rgba(0,0,0,0.75)]">
                              {book.coverUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={book.coverUrl}
                                  alt={`Capa de ${book.title}`}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <TypographicCover
                                  title={book.title}
                                  author={book.author}
                                  year={book.year}
                                  pages={book.pages}
                                  spineColor={book.spineColor}
                                  bindingMaterial={book.bindingMaterial}
                                  size="lg"
                                />
                              )}
                            </div>

                            {/* Contracapa */}
                            <div
                              className={`book-3d-face book-3d-back binding-${look.material} flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-brass/50 p-6`}
                              style={{ backgroundColor: look.bg, color: look.fg }}
                            >
                              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] opacity-80">
                                <span>Contracapa</span>
                                <span>LIBR/AN</span>
                              </div>
                              <p className="line-clamp-8 font-serif italic text-xs leading-relaxed opacity-95">
                                {book.description || book.notes || `Volume físico de ${book.title}, por ${book.author}.`}
                              </p>
                              <div className="border-t border-current/20 pt-3 flex items-center justify-between text-[10px] font-mono opacity-80">
                                <span>{book.isbn || book.publisher || 'Acervo pessoal'}</span>
                                {book.pages ? <span>{book.pages} pp.</span> : null}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation()
                              openEdit('coverUrl')
                            }}
                            className="absolute right-3 top-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white shadow-lg backdrop-blur-sm transition hover:bg-brass hover:text-brass-ink hover:border-brass disabled:opacity-50 cursor-pointer"
                            title="Editar capa e encadernação"
                            aria-label="Editar capa e encadernação"
                          >
                            <EditIcon className="h-4 w-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setFlipped3d((prev) => !prev)}
                          className="min-h-[44px] w-full rounded-xl border border-border bg-wood-surface px-3 py-2 text-xs font-mono text-text-secondary transition hover:border-brass hover:text-brass-light cursor-pointer"
                        >
                          {flipped3d ? '↻ Ver capa frontal' : '↻ Virar volume (3D)'}
                        </button>
                      </>
                    )
                  })()}
                </div>

                <div className="min-w-0 space-y-6">
                  <div>
                    <button
                      type="button"
                      onClick={() => openEdit('title')}
                      className="mb-2 block w-full text-left cursor-pointer"
                    >
                      <h1 className="font-serif text-3xl font-semibold leading-tight text-text-primary transition hover:text-brass-light md:text-4xl lg:text-5xl">
                        {book.title}
                      </h1>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit('author')}
                      className="text-left text-lg text-text-secondary transition hover:text-brass-light md:text-xl cursor-pointer"
                    >
                      {book.author}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openEdit('rating')}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-1.5 transition hover:bg-wood-surface cursor-pointer"
                      aria-label={`Avaliação: ${book.rating ?? 0} de 5 — editar`}
                    >
                      {[...Array(5)].map((_, i) => (
                        <RatingIcon
                          key={i}
                          className={`h-5 w-5 ${
                            book.rating != null && i < book.rating
                              ? 'fill-current text-brass'
                              : 'text-border-light'
                          }`}
                        />
                      ))}
                      <span className="ml-2 font-mono text-xs text-text-muted">
                        {book.rating != null ? `${book.rating}/5` : 'Sem nota'}
                      </span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openEdit('title')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brass px-4 py-2.5 text-sm font-semibold text-brass-ink transition hover:bg-brass-light disabled:opacity-60 cursor-pointer"
                      >
                        <EditIcon className="h-4 w-4" />
                        Editar ficha
                      </button>

                      <div ref={moreMenuRef} className="relative">
                        <button
                          type="button"
                          disabled={busy}
                          aria-expanded={moreMenuOpen}
                          aria-haspopup="menu"
                          aria-label="Mais ações do volume"
                          onClick={() => setMoreMenuOpen((prev) => !prev)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-wood-surface text-text-secondary transition hover:border-brass/50 hover:text-brass-light disabled:opacity-60 cursor-pointer font-mono text-base"
                        >
                          ⋯
                        </button>

                        {moreMenuOpen && (
                          <div
                            role="menu"
                            className="absolute right-0 mt-1.5 w-48 rounded-2xl border border-border bg-wood-panel p-1.5 shadow-xl z-40"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMoreMenuOpen(false)
                                void handleDuplicate()
                              }}
                              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-text-secondary hover:bg-hover hover:text-text-primary cursor-pointer"
                            >
                              <DuplicateIcon className="h-4 w-4" />
                              Duplicar exemplar
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMoreMenuOpen(false)
                                setConfirmDelete(true)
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

                  <div>
                    <p className="mb-2.5 font-mono text-xs uppercase tracking-[0.16em] text-text-muted">
                      Situação na estante
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        role="group"
                        aria-label="Situação principal na estante"
                        className="inline-flex flex-wrap gap-1 rounded-2xl border border-border bg-wood-input p-1.5"
                      >
                        {BOOK_STATUS_OPTIONS.filter((o) => PRIMARY_STATUSES.includes(o.value)).map((option) => {
                          const active = book.status === option.value
                          return (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={active}
                              disabled={busy}
                              onClick={() => handleStatusChange(option.value)}
                              className={`min-h-[44px] rounded-xl px-3.5 text-xs font-medium transition disabled:opacity-60 cursor-pointer ${
                                active
                                  ? 'bg-brass font-semibold text-brass-ink shadow-sm'
                                  : 'text-text-secondary hover:bg-wood-surface hover:text-text-primary'
                              }`}
                            >
                              {option.label}
                            </button>
                          )
                        })}
                      </div>

                      <label htmlFor="secondary-status" className="sr-only">
                        Outras situações
                      </label>
                      <select
                        id="secondary-status"
                        value={isSecondaryStatus ? book.status : ''}
                        disabled={busy}
                        onChange={(e) => {
                          if (e.target.value) {
                            void handleStatusChange(e.target.value as ApiBookStatus)
                          }
                        }}
                        className={`field-input !w-auto min-h-[44px] !py-2 !px-3 text-xs ${
                          isSecondaryStatus ? '!border-brass !text-brass-light' : ''
                        }`}
                      >
                        <option value="">Outro…</option>
                        {BOOK_STATUS_OPTIONS.filter((o) => SECONDARY_STATUSES.includes(o.value)).map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              {/* Conteúdo: Uma única folha de papel (Sinopse + Anotações) + Ficha técnica (Geist Mono) */}
              <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
                <section className="paper-sheet rounded-2xl p-6 sm:p-8 space-y-8">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-serif text-xl font-semibold text-paper-ink">
                        Sinopse
                      </h2>
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper-muted">
                        Folha de rosto
                      </span>
                    </div>
                    {book.description ? (
                      <button
                        type="button"
                        onClick={() => openEdit('description')}
                        className="block w-full max-w-prose text-left font-serif italic text-base leading-relaxed text-paper-ink transition hover:opacity-80 cursor-pointer"
                      >
                        {book.description}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEdit('description')}
                        className="min-h-[44px] text-left font-serif italic text-sm text-paper-muted transition hover:text-paper-ink cursor-pointer"
                      >
                        Nenhuma sinopse anotada ainda — toque para registrar.
                      </button>
                    )}
                  </div>

                  <div className="border-t border-paper-border pt-7">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-serif text-xl font-semibold text-paper-ink">
                        Anotações de leitura
                      </h2>
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper-muted">
                        Margem pessoal
                      </span>
                    </div>
                    {book.notes ? (
                      <button
                        type="button"
                        onClick={() => openEdit('notes')}
                        className="block w-full max-w-prose whitespace-pre-wrap text-left font-serif italic text-base leading-relaxed text-paper-ink transition hover:opacity-80 cursor-pointer"
                      >
                        {book.notes}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEdit('notes')}
                        className="min-h-[44px] text-left font-serif italic text-sm text-paper-muted transition hover:text-paper-ink cursor-pointer"
                      >
                        Folha em branco — toque para guardar trechos ou impressões.
                      </button>
                    )}
                  </div>
                </section>

                <aside className="rounded-2xl border border-border bg-wood-surface p-6 self-start">
                  <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
                    <h2 className="font-serif text-xl font-semibold text-text-primary">
                      Ficha técnica
                    </h2>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
                      Catálogo
                    </span>
                  </div>
                  {metaItems.length > 0 ? (
                    <div className="divide-y divide-border-subtle font-mono">
                      {metaItems.map((item) => {
                        const Icon = item.icon
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => openEdit(item.field)}
                            className="flex min-h-[44px] w-full items-center justify-between gap-4 py-3 text-left transition hover:bg-hover/60 px-2 -mx-2 rounded-lg cursor-pointer"
                          >
                            <span className="flex items-center gap-2 text-xs uppercase tracking-[0.08em] text-text-muted">
                              {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" /> : null}
                              {item.label}
                            </span>
                            <span className="text-right text-xs font-medium text-text-primary">
                              {item.value}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openEdit('publisher')}
                      className="min-h-[44px] font-mono text-xs text-text-muted transition hover:text-brass-light cursor-pointer"
                    >
                      Ficha vazia — toque para catalogar editora, ano ou ISBN.
                    </button>
                  )}
                </aside>
              </div>
            </div>
          )}
          </div>
        </div>

        {editFocus && book && (
          <BookEditModal
            book={book}
            focusField={editFocus}
            onClose={() => setEditFocus(null)}
            onSaved={(updated) => {
              setBook(updated)
              setEditFocus(null)
              setDialog({
                title: 'Livro atualizado',
                message: `As alterações em “${updated.title}” foram salvas.`,
              })
            }}
          />
        )}

        {confirmDelete && book && (
          <ConfirmDialog
            title="Excluir da estante?"
            message={`Remover “${book.title}”? Essa ação não pode ser desfeita.`}
            confirmLabel="Excluir"
            danger
            busy={busy}
            onClose={() => setConfirmDelete(false)}
            onConfirm={handleDelete}
          />
        )}

        {dialog && (
          <ConfirmDialog
            title={dialog.title}
            message={dialog.message}
            confirmLabel="Entendi"
            onClose={() => setDialog(null)}
            onConfirm={() => setDialog(null)}
            success
          />
        )}
      </Layout>
    </ProtectedRoute>
  )
}

function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
  danger,
  success,
  busy,
}: {
  title: string
  message: string
  confirmLabel: string
  onClose: () => void
  onConfirm: () => void
  danger?: boolean
  success?: boolean
  busy?: boolean
}) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 px-4"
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
        {success && (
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
              disabled={busy}
              className="flex-1 rounded-xl border border-[var(--border)] px-4 py-3 text-[var(--text-secondary)]"
            >
              Cancelar
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`flex-1 rounded-xl px-4 py-3 font-semibold disabled:opacity-60 ${
              danger
                ? 'bg-[var(--danger)] text-white'
                : 'bg-[var(--accent)] text-[#1a1208] hover:bg-[var(--accent-light)]'
            }`}
          >
            {busy ? 'Aguarde…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
