"use client"

import Link from "next/link"
import { spineAppearance } from "@/lib/bookStatus"
import { Book } from "@/services/bookService"

interface NightstandStackProps {
  books: Book[]
}

export default function NightstandStack({ books }: NightstandStackProps) {
  if (books.length === 0) return null

  return (
    <section className="mb-12">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--accent)]">
            Mesa de cabeceira
          </p>
          <h2
            className="text-2xl font-semibold text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Lendo agora
          </h2>
        </div>
        <span className="text-xs font-mono text-[var(--text-muted)]">
          {books.length} volume(s) empilhado(s)
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-elevated)] p-6">
        <div className="mx-auto flex max-w-xl flex-col items-center">
          {books.slice(0, 6).map((book, idx) => {
            const look = spineAppearance(
              `${book.title}-${book.author}`,
              book.pages,
              book.spineColor,
              book.bindingMaterial,
            )
            // Empilhamento físico com deslocamento sutil alternado
            const offsetX = idx % 2 === 0 ? -8 : 10
            const widthPct = Math.max(76, Math.min(100, 84 + ((book.pages ?? 260) % 16)))

            return (
              <Link
                key={book.id}
                href={`/books/${book.id}`}
                style={{
                  width: `${widthPct}%`,
                  transform: `translateX(${offsetX}px)`,
                }}
                className="group relative -mt-0.5 flex items-stretch transition-transform duration-200 hover:-translate-y-1 hover:z-10"
              >
                {/* Lombada horizontal com textura real */}
                <div
                  className={`binding-${look.material} flex flex-1 items-center justify-between gap-3 rounded-l-md border border-black/40 px-4 py-3 shadow-md`}
                  style={{
                    backgroundColor: look.bg,
                    color: look.fg,
                    minHeight: `${Math.max(44, Math.min(60, Math.round(look.widthPx * 0.92)))}px`,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-6 w-[2px] shrink-0 opacity-70"
                      style={{ backgroundColor: look.foil }}
                    />
                    <div className="min-w-0">
                      <p
                        className="truncate text-sm font-semibold leading-tight group-hover:underline underline-offset-2"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {book.title}
                      </p>
                      <p className="truncate text-[11px] opacity-80">{book.author}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[10px] font-mono opacity-80">
                    {book.pages ? <span>{book.pages}p</span> : null}
                    {book.year ? <span>· {book.year}</span> : null}
                  </div>
                </div>

                {/* Corte lateral creme das páginas empilhadas */}
                <div
                  aria-hidden="true"
                  className="w-3 shrink-0 rounded-r-sm border-y border-r border-black/35"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(0deg, #ece2cf 0px, #ece2cf 2px, #d5c7ae 2px, #d5c7ae 4px)',
                  }}
                />
              </Link>
            )
          })}

          {/* Superfície da mesa */}
          <div className="shelf-wood-ledge mt-0.5 w-full rounded-sm" />
        </div>
      </div>
    </section>
  )
}
