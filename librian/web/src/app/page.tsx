"use client"

import Layout from "@/components/Layout"
import ProtectedRoute from "@/components/ProtectedRoute"
import LibraryStats from "@/components/LibraryStats"
import ShelfSection from "@/components/ShelfSection"
import HighlightsCarousel from "@/components/HighlightsCarousel"
import TactileBookshelf from "@/components/TactileBookshelf"
import NightstandStack from "@/components/NightstandStack"
import CountUp from "@/components/CountUp"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { AddBookIcon, BrandIcon, ShelfIcon } from "@/lib/icons"
import { useShelf } from "@/contexts/ShelfContext"
import { Book, bookService, mapApiStatusToUi, UiBookStatus, UserStats } from "@/services/bookService"

type UiBook = {
  id: string
  title: string
  author: string
  coverUrl?: string
  status: UiBookStatus
  year?: number
  publisher?: string
  isbn?: string
}

function toUiBook(book: Book): UiBook {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    coverUrl: book.coverUrl,
    status: mapApiStatusToUi(book.status),
    year: book.year,
    publisher: book.publisher,
    isbn: book.isbn,
  }
}

export default function HomePage() {
  const { open: openShelf } = useShelf()
  const [stats, setStats] = useState<UserStats | null>(null)
  const [shelfPreviewBooks, setShelfPreviewBooks] = useState<Book[]>([])
  const [readingApiBooks, setReadingApiBooks] = useState<Book[]>([])
  const [readHighlights, setReadHighlights] = useState<UiBook[]>([])
  const [recentBooks, setRecentBooks] = useState<UiBook[]>([])
  const [loadingBooks, setLoadingBooks] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadHome = useCallback(async () => {
    try {
      setLoadingBooks(true)
      setError(null)
      const [userStats, recentPage, readingPage, readPage] = await Promise.all([
        bookService.getUserStats(),
        bookService.getBooks({ page: 0, size: 12 }),
        bookService.getBooks({ page: 0, size: 12, status: 'READING' }),
        bookService.getBooks({ page: 0, size: 3, status: 'READ' }),
      ])
      setStats(userStats)
      setShelfPreviewBooks(recentPage.content)
      setRecentBooks(recentPage.content.slice(0, 4).map(toUiBook))
      setReadingApiBooks(readingPage.content)
      setReadHighlights(readPage.content.map(toUiBook))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar livros')
    } finally {
      setLoadingBooks(false)
    }
  }, [])

  useEffect(() => {
    loadHome()
  }, [loadHome])

  const totalBooks = stats?.totalBooks ?? recentBooks.length
  const readingCount = stats?.readingBooks ?? readingApiBooks.length
  const readCount = stats?.readBooks ?? readHighlights.length

  return (
    <ProtectedRoute>
      <Layout>
        <section className="mb-10 border-b border-[var(--border)] pb-10 pt-4">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-2 text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent)]">
                Acervo físico · Librian
              </p>
              <h1
                className="text-4xl font-semibold leading-tight text-[var(--text-primary)] md:text-5xl"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Sua estante
              </h1>
              <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
                Puxe qualquer lombada da madeira para inspecionar o volume, ou abra a estante completa para organizar coleções.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openShelf}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--hover)]"
              >
                <ShelfIcon className="h-4 w-4 text-[var(--accent)]" />
                Gaveta rápida
              </button>
              <Link
                href="/shelf"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)]/50 hover:text-[var(--accent-light)]"
              >
                Estante completa
              </Link>
              <Link
                href="/books/new"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[#1a1208] transition hover:bg-[var(--accent-light)]"
              >
                <AddBookIcon className="h-4 w-4" />
                Adicionar volume
              </Link>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-8 border-t border-[var(--border-subtle)] pt-5">
            <div>
              <div className="text-2xl font-bold font-mono text-[var(--text-primary)]">
                <CountUp value={loadingBooks ? 0 : totalBooks} />
              </div>
              <div className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">Volumes</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[var(--accent)]">
                <CountUp value={loadingBooks ? 0 : readingCount} />
              </div>
              <div className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">Lendo</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[var(--text-primary)]">
                <CountUp value={loadingBooks ? 0 : readCount} />
              </div>
              <div className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">Lidos</div>
            </div>
          </div>

          {!loadingBooks && shelfPreviewBooks.length > 0 && (
            <div className="mt-7">
              <TactileBookshelf
                books={shelfPreviewBooks}
                booksPerShelf={6}
                headerLabel="Na madeira recentemente"
                onReorder={async (placements) => {
                  await bookService.reorderBooks(placements)
                  const byId = new Map(shelfPreviewBooks.map((b) => [b.id, b]))
                  const reordered: Book[] = placements.flatMap((p) => {
                    const found = byId.get(p.bookId)
                    return found ? [{ ...found, shelfRow: p.shelfRow, shelfPosition: p.shelfPosition }] : []
                  })
                  setShelfPreviewBooks(reordered)
                }}
              />
            </div>
          )}
        </section>

        <LibraryStats stats={stats} loading={loadingBooks} />

        {error && (
          <div className="mb-8 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-light)] p-4 text-[var(--danger)]">
            {error}
          </div>
        )}

        {loadingBooks ? (
          <div className="flex justify-center py-16">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-accent" />
          </div>
        ) : totalBooks === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--border)] px-6 py-16 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-muted)]">
              <BrandIcon className="h-8 w-8 text-accent" />
            </div>
            <h2 className="mb-2 text-2xl font-semibold text-[var(--text-primary)]" style={{ fontFamily: 'var(--font-serif)' }}>
              Comece sua estante
            </h2>
            <p className="mx-auto mb-6 max-w-md text-[var(--text-secondary)]">
              Adicione o primeiro livro ou importe uma planilha na estante completa.
            </p>
            <Link
              href="/books/new"
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-3 font-semibold text-[#1a1208]"
            >
              <AddBookIcon className="h-5 w-5" />
              Adicionar livro
            </Link>
          </div>
        ) : (
          <>
            {readingApiBooks.length > 0 && <NightstandStack books={readingApiBooks} />}
            {readHighlights.length > 0 && <HighlightsCarousel books={readHighlights} />}
            <ShelfSection title="Na madeira recentemente" books={recentBooks} type="all" view="grid" />

            <div className="mt-4 mb-8 flex justify-center">
              <Link
                href="/shelf"
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] px-5 py-3 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)]/40 hover:text-[var(--accent-light)]"
              >
                <ShelfIcon className="h-4 w-4" />
                Ver e gerenciar todos os livros
              </Link>
            </div>
          </>
        )}
      </Layout>
    </ProtectedRoute>
  )
}
