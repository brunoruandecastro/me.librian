"use client"

import Layout from "@/components/Layout"
import ProtectedRoute from "@/components/ProtectedRoute"
import TactileBookshelf from "@/components/TactileBookshelf"
import NightstandStack from "@/components/NightstandStack"
import CountUp from "@/components/CountUp"
import ExLibrisSeal from "@/components/ExLibrisSeal"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { AddBookIcon, ShelfIcon } from "@/lib/icons"
import { Book, bookService, UserStats } from "@/services/bookService"

export default function HomePage() {
  const [stats, setStats] = useState<UserStats | null>(null)
  const [shelfPreviewBooks, setShelfPreviewBooks] = useState<Book[]>([])
  const [readingApiBooks, setReadingApiBooks] = useState<Book[]>([])
  const [loadingBooks, setLoadingBooks] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadHome = useCallback(async () => {
    try {
      setLoadingBooks(true)
      setError(null)
      const [userStats, recentPage, readingPage] = await Promise.all([
        bookService.getUserStats(),
        bookService.getBooks({ page: 0, size: 12 }),
        bookService.getBooks({ page: 0, size: 6, status: "READING" }),
      ])
      setStats(userStats)
      setShelfPreviewBooks(recentPage.content)
      setReadingApiBooks(readingPage.content)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar estante")
    } finally {
      setLoadingBooks(false)
    }
  }, [])

  useEffect(() => {
    loadHome()
  }, [loadHome])

  const totalBooks = stats?.totalBooks ?? shelfPreviewBooks.length
  const readingCount = stats?.readingBooks ?? readingApiBooks.length
  const readCount = stats?.readBooks ?? 0

  return (
    <ProtectedRoute>
      <Layout>
        <section className="mb-10 pt-2">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-1.5 text-xs font-mono uppercase tracking-[0.22em] text-brass">
                Acervo físico · Librian
              </p>
              <h1 className="font-serif text-4xl font-semibold leading-tight text-text-primary md:text-5xl">
                Sua estante
              </h1>
              <p className="mt-2 max-w-xl text-sm text-text-secondary">
                Puxe qualquer lombada da madeira para inspecionar o volume ou arraste para reorganizar suas prateleiras.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-6 border-r border-border-subtle pr-6">
                <div>
                  <div className="text-2xl font-semibold font-serif leading-none text-text-primary">
                    <CountUp value={loadingBooks ? 0 : totalBooks} />
                  </div>
                  <div className="mt-1 text-[11px] font-mono uppercase tracking-[0.14em] text-text-muted">
                    Volumes
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-semibold font-serif leading-none text-brass">
                    <CountUp value={loadingBooks ? 0 : readingCount} />
                  </div>
                  <div className="mt-1 text-[11px] font-mono uppercase tracking-[0.14em] text-text-muted">
                    Lendo
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-semibold font-serif leading-none text-text-primary">
                    <CountUp value={loadingBooks ? 0 : readCount} />
                  </div>
                  <div className="mt-1 text-[11px] font-mono uppercase tracking-[0.14em] text-text-muted">
                    Lidos
                  </div>
                </div>
              </div>

              <Link
                href="/books/new"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brass px-5 py-2.5 text-sm font-semibold text-brass-ink transition hover:bg-brass-light"
              >
                <AddBookIcon className="h-4 w-4" />
                Catalogar volume
              </Link>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-8 rounded-2xl border border-danger/30 bg-danger-light p-4 text-sm text-danger">
            {error}
          </div>
        )}

        {loadingBooks ? (
          <ExLibrisSeal variant="loading" title="Arrumando as prateleiras…" />
        ) : totalBooks === 0 ? (
          <ExLibrisSeal
            variant="empty"
            title="A estante ainda espera o primeiro volume"
            subtitle="Nada por aqui ainda. Quer procurar pelo ISBN ou trazer sua planilha?"
            action={
              <Link
                href="/books/new"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brass px-6 py-2.5 text-sm font-semibold text-brass-ink transition hover:bg-brass-light"
              >
                <AddBookIcon className="h-4 w-4" />
                Catalogar primeiro volume
              </Link>
            }
          />
        ) : (
          <div className="space-y-12">
            <TactileBookshelf
              books={shelfPreviewBooks}
              booksPerShelf={6}
              headerLabel="Na madeira"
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

            {readingApiBooks.length > 0 && <NightstandStack books={readingApiBooks} />}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-6 pb-4">
              <p className="font-mono text-xs text-text-muted">
                Estatísticas completas ficam disponíveis no seu perfil.
              </p>
              <Link
                href="/shelf"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-wood-surface px-4 py-2 text-sm font-medium text-text-secondary transition hover:border-brass/50 hover:text-brass-light"
              >
                <ShelfIcon className="h-4 w-4" />
                Abrir inventário completo →
              </Link>
            </div>
          </div>
        )}
      </Layout>
    </ProtectedRoute>
  )
}
