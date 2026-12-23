"use client"

import {
  BrandIcon,
  ReadIcon,
  ReadingIcon,
  UnreadIcon,
  WishlistIcon,
  RatingIcon,
  ProgressIcon,
} from "@/lib/icons"
import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { bookService, UserStats } from "@/services/bookService"

interface LibraryStatsProps {
  stats?: UserStats | null
  loading?: boolean
}

export default function LibraryStats({ stats: externalStats, loading: externalLoading }: LibraryStatsProps = {}) {
  const { token } = useAuth()
  const [internalStats, setInternalStats] = useState<UserStats | null>(null)
  const [internalLoading, setInternalLoading] = useState(externalStats === undefined)

  useEffect(() => {
    if (externalStats !== undefined || !token) return
    const load = async () => {
      try {
        setInternalStats(await bookService.getUserStats())
      } catch {
        setInternalStats(null)
      } finally {
        setInternalLoading(false)
      }
    }
    load()
  }, [token, externalStats])

  const stats = externalStats !== undefined ? externalStats : internalStats
  const loading = externalLoading !== undefined ? externalLoading : internalLoading

  if (loading || !stats) {
    return (
      <section className="mb-12">
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
        </div>
      </section>
    )
  }

  const completion = stats.totalBooks > 0
    ? Math.round((stats.readBooks / stats.totalBooks) * 100)
    : 0

  const statCards = [
    { label: "Total de Livros", value: stats.totalBooks, icon: BrandIcon },
    { label: "Livros Lidos", value: stats.readBooks, icon: ReadIcon },
    { label: "Lendo Agora", value: stats.readingBooks, icon: ReadingIcon },
    { label: "Para Ler", value: stats.ownedBooks, icon: UnreadIcon },
    { label: "Lista de Desejos", value: stats.wishlistBooks, icon: WishlistIcon },
    {
      label: "Avaliação Média",
      value: stats.averageRating != null ? `${stats.averageRating}/5` : "—",
      icon: RatingIcon,
    },
  ]

  return (
    <section className="mb-12">
      <div className="mb-6">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-text-muted mb-1">
          Registro do acervo
        </p>
        <h2 className="text-2xl font-serif font-semibold text-text-primary mb-1">
          Estatísticas da Biblioteca
        </h2>
        <p className="text-sm text-text-secondary">Resumo dos seus volumes e leituras</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon
          const isReadingCard = stat.label === "Lendo Agora"
          return (
            <div
              key={stat.label}
              className="group bg-wood-surface border border-border-subtle rounded-2xl p-5 hover:border-brass/35 transition-[border-color] duration-300 ease-librian"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`p-2.5 rounded-xl bg-wood-input border border-border ${
                    isReadingCard ? "text-brass" : "text-text-secondary"
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-text-muted font-medium truncate">{stat.label}</p>
                  <p
                    className={`text-2xl font-serif font-semibold leading-tight mt-0.5 ${
                      isReadingCard ? "text-brass" : "text-text-primary"
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="bg-wood-surface border border-border-subtle rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-wood-input border border-border text-text-secondary">
            <ProgressIcon className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <h3 className="text-xl font-serif font-semibold text-text-primary">Progresso de Leitura</h3>
            <p className="text-sm text-text-secondary">Números apurados diretamente da sua estante</p>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="flex justify-between items-center md:block">
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-text-muted">Páginas lidas</span>
            <span className="font-serif text-2xl font-semibold text-text-primary block md:mt-1">
              {stats.pagesRead.toLocaleString("pt-BR")}
            </span>
          </div>
          <div className="flex justify-between items-center md:block">
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-text-muted">Taxa de conclusão</span>
            <span className="font-serif text-2xl font-semibold text-brass block md:mt-1">{completion}%</span>
          </div>
          <div className="flex justify-between items-center md:block">
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-text-muted">Avaliação média</span>
            <span className="font-serif text-2xl font-semibold text-text-primary block md:mt-1">
              {stats.averageRating != null ? `${stats.averageRating}/5` : "—"}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
