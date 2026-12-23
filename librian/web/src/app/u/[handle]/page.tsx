"use client"

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import Pagination from '@/components/Pagination'
import LibrianBrand from '@/components/LibrianBrand'
import TactileBookshelf from '@/components/TactileBookshelf'
import { buildApiUrl } from '@/config/apis'
import { BOOK_STATUS_OPTIONS, spineAppearance, spineColor, statusLabel } from '@/lib/bookStatus'
import { BrandIcon, ProfileIcon, ShelfIcon } from '@/lib/icons'
import {
  ApiBookStatus,
  bookService,
  PublicBook,
  PublicBookPage,
  PublicProfile,
} from '@/services/bookService'

const PAGE_SIZE = 12

export default function PublicShelfPage() {
  const params = useParams<{ handle: string }>()
  const handle = typeof params?.handle === 'string' ? params.handle : ''

  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [books, setBooks] = useState<PublicBook[]>([])
  const [pageMeta, setPageMeta] = useState<Pick<PublicBookPage, 'page' | 'totalPages' | 'totalElements'>>({
    page: 0,
    totalPages: 0,
    totalElements: 0,
  })
  const [page, setPage] = useState(0)
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApiBookStatus>('ALL')
  const [shelfFilter, setShelfFilter] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [loadingBooks, setLoadingBooks] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [avatarError, setAvatarError] = useState(false)

  useEffect(() => {
    if (!handle) return
    const loadProfile = async () => {
      try {
        setLoadingProfile(true)
        setNotFound(false)
        setProfile(await bookService.getPublicProfile(handle))
      } catch {
        setNotFound(true)
      } finally {
        setLoadingProfile(false)
      }
    }
    loadProfile()
  }, [handle])

  const loadBooks = useCallback(async () => {
    if (!handle || notFound) return
    try {
      setLoadingBooks(true)
      const result = await bookService.getPublicBooks(handle, {
        page,
        size: PAGE_SIZE,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        shelfId: shelfFilter || undefined,
        q: query || undefined,
      })
      setBooks(result.content)
      setPageMeta({
        page: result.page,
        totalPages: result.totalPages,
        totalElements: result.totalElements,
      })
    } catch {
      setBooks([])
    } finally {
      setLoadingBooks(false)
    }
  }, [handle, notFound, page, statusFilter, shelfFilter, query])

  useEffect(() => {
    setPage(0)
  }, [statusFilter, shelfFilter, query])

  useEffect(() => {
    if (profile) {
      loadBooks()
    }
  }, [profile, loadBooks])

  if (loadingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--accent)]" />
      </div>
    )
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-muted)]">
          <BrandIcon className="h-8 w-8 text-[var(--accent)]" />
        </div>
        <h1 className="text-3xl font-serif font-semibold text-text-primary mb-2">
          Estante não encontrada
        </h1>
        <p className="text-text-secondary max-w-md mb-6">
          Esta estante pode ser privada ou o endereço @{handle} não existe no Librian.
        </p>
        <Link
          href="/login"
          className="rounded-2xl bg-[var(--accent)] px-6 py-3 font-semibold text-[#1a1208]"
        >
          Ir para o Librian
        </Link>
      </div>
    )
  }

  const avatarSrc = profile.picture || buildApiUrl.dicebear.initials(profile.name || profile.handle)

  const handleDownloadExLibris = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Background — dark ink & subtle frame
    ctx.fillStyle = '#14110e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = '#d4a574'
    ctx.lineWidth = 3
    ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96)

    // Header
    ctx.fillStyle = '#d4a574'
    ctx.font = '600 26px ui-monospace, monospace'
    ctx.fillText('EX LIBRIS · LIBR/AN', 96, 132)

    ctx.fillStyle = '#f4eee4'
    ctx.font = '700 64px Georgia, serif'
    ctx.fillText(profile.name, 96, 214)

    ctx.fillStyle = '#c5bbb0'
    ctx.font = '400 30px ui-monospace, monospace'
    ctx.fillText(`@${profile.handle}`, 96, 262)

    // Stats strip
    const statItems = [
      { label: 'VOLUMES', value: String(profile.stats.totalBooks) },
      { label: 'LIDOS', value: String(profile.stats.readBooks) },
      { label: 'LENDO', value: String(profile.stats.readingBooks) },
      { label: 'PÁGINAS', value: profile.stats.pagesRead.toLocaleString('pt-BR') },
    ]
    statItems.forEach((item, i) => {
      const x = 96 + i * 225
      ctx.fillStyle = '#d4a574'
      ctx.font = '700 44px ui-monospace, monospace'
      ctx.fillText(item.value, x, 360)
      ctx.fillStyle = '#8f8477'
      ctx.font = '600 18px ui-monospace, monospace'
      ctx.fillText(item.label, x, 392)
    })

    // Draw upright spines on wooden shelf ledge
    const shelfY = 1040
    const displayBooks = books.slice(0, 10)
    let cursorX = 96
    displayBooks.forEach((book) => {
      const look = spineAppearance(
        `${book.title}-${book.author}`,
        book.pages,
        book.spineColor,
        book.bindingMaterial,
      )
      const w = Math.round(look.widthPx * 1.45)
      const h = Math.round(look.heightPx * 2.35)
      if (cursorX + w > canvas.width - 96) return

      ctx.fillStyle = look.bg
      ctx.fillRect(cursorX, shelfY - h, w, h)
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'
      ctx.lineWidth = 2
      ctx.strokeRect(cursorX, shelfY - h, w, h)

      // Top & bottom foil lines
      ctx.fillStyle = look.foil
      ctx.fillRect(cursorX + 10, shelfY - h + 24, w - 20, 3)
      ctx.fillRect(cursorX + 10, shelfY - 28, w - 20, 3)

      // Vertical spine title
      ctx.save()
      ctx.translate(cursorX + w / 2, shelfY - h / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.fillStyle = look.fg
      ctx.font = '600 22px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const truncated = book.title.length > 26 ? `${book.title.slice(0, 25)}…` : book.title
      ctx.fillText(truncated, 0, 0)
      ctx.restore()

      cursorX += w + 10
    })

    // Wooden ledge + brass top strip
    ctx.fillStyle = '#2f2318'
    ctx.fillRect(84, shelfY, canvas.width - 168, 28)
    ctx.fillStyle = '#d4a574'
    ctx.fillRect(84, shelfY, canvas.width - 168, 5)

    // Footer URL
    ctx.fillStyle = '#8f8477'
    ctx.font = '500 24px ui-monospace, monospace'
    ctx.fillText(`librian · /u/${profile.handle}`, 96, 1240)

    const link = document.createElement('a')
    link.download = `librian-${profile.handle}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <LibrianBrand href="/" size="sm" />
          <Link
            href="/login"
            className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold text-text-secondary hover:border-[var(--accent)] hover:text-[var(--accent-light)]"
          >
            Criar minha estante
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <section className="mb-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[var(--accent)]/40 bg-[var(--surface-secondary)] flex items-center justify-center">
              {!avatarError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarSrc}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <ProfileIcon className="h-10 w-10 text-[var(--accent)]" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-2">
                <h1 className="text-3xl font-serif font-semibold text-text-primary">{profile.name}</h1>
                <span className="text-sm text-[var(--accent-light)]">@{profile.handle}</span>
              </div>
              {profile.bio && (
                <p className="mt-2 max-w-2xl text-sm text-text-secondary">{profile.bio}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-text-muted">
                <span><strong className="text-text-primary">{profile.stats.totalBooks}</strong> livro(s)</span>
                <span><strong className="text-text-primary">{profile.stats.readBooks}</strong> lido(s)</span>
                <span><strong className="text-text-primary">{profile.stats.readingBooks}</strong> lendo</span>
                <span><strong className="text-text-primary">{profile.stats.pagesRead.toLocaleString()}</strong> páginas lidas</span>
                <button
                  type="button"
                  onClick={handleDownloadExLibris}
                  className="ml-auto rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-muted)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-light)] transition hover:bg-[var(--accent)]/25 cursor-pointer"
                >
                  Baixar cartão Ex Libris (PNG)
                </button>
              </div>
            </div>
          </div>
        </section>

        {profile.shelves.length > 0 && (
          <section className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-text-muted">
              <ShelfIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
              Prateleiras públicas
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShelfFilter(null)}
                className={`rounded-full px-3.5 py-1.5 text-sm transition ${
                  shelfFilter === null
                    ? 'bg-[var(--accent)] font-semibold text-[#1a1208]'
                    : 'border border-[var(--border)] text-text-secondary hover:border-[var(--accent)]/40'
                }`}
              >
                Toda a biblioteca
              </button>
              {profile.shelves.map((shelf) => (
                <button
                  key={shelf.id}
                  type="button"
                  onClick={() => setShelfFilter(shelf.id)}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition ${
                    shelfFilter === shelf.id
                      ? 'bg-[var(--accent)] font-semibold text-[#1a1208]'
                      : 'border border-[var(--border)] text-text-secondary hover:border-[var(--accent)]/40'
                  }`}
                >
                  {shelf.name} ({shelf.bookCount})
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`rounded-full px-3 py-1.5 text-xs transition ${
                statusFilter === 'ALL'
                  ? 'bg-[var(--surface-secondary)] font-semibold text-text-primary border border-[var(--accent)]/40'
                  : 'border border-[var(--border)] text-text-secondary hover:border-[var(--accent)]/40'
              }`}
            >
              Todos
            </button>
            {BOOK_STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={`rounded-full px-3 py-1.5 text-xs transition ${
                  statusFilter === option.value
                    ? 'bg-[var(--surface-secondary)] font-semibold text-text-primary border border-[var(--accent)]/40'
                    : 'border border-[var(--border)] text-text-secondary hover:border-[var(--accent)]/40'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              setQuery(searchInput.trim())
            }}
            className="flex gap-2"
          >
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar na estante..."
              className="field-input max-w-xs py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[#1a1208]"
            >
              Buscar
            </button>
          </form>
        </section>

        {loadingBooks ? (
          <div className="flex justify-center py-16">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--accent)]" />
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] px-6 py-16 text-center text-text-secondary">
            Nenhum livro encontrado com os filtros selecionados.
          </div>
        ) : (
          <>
            <div className="mb-8">
              <TactileBookshelf
                books={books}
                showDetailLinks={false}
                headerLabel={`Estante pública de @${profile.handle}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {books.map((book) => (
                <article
                  key={book.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                >
                  <div className="aspect-[2/3] w-full overflow-hidden bg-[var(--surface-secondary)]">
                    {book.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-end p-2.5"
                        style={{ background: `linear-gradient(180deg, ${spineColor(book.title)} 0%, #8b6f4e 100%)` }}
                      >
                        <span className="line-clamp-4 text-xs font-semibold text-[#1a1208]">
                          {book.title}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3">
                    <h2 className="line-clamp-2 text-sm font-semibold text-text-primary">{book.title}</h2>
                    <p className="mt-0.5 truncate text-xs text-text-secondary">{book.author}</p>
                    <div className="mt-auto pt-2 flex items-center justify-between text-[11px] text-text-muted">
                      <span>{statusLabel(book.status)}</span>
                      {book.rating != null && <span className="text-[var(--accent)]">★ {book.rating}</span>}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <Pagination
              className="mt-8"
              page={pageMeta.page}
              totalPages={pageMeta.totalPages}
              totalElements={pageMeta.totalElements}
              onPageChange={(next) => {
                setPage(next)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </>
        )}
      </main>
    </div>
  )
}
