"use client"

import Layout from "@/components/Layout"
import BookSuggestionSearch from "@/components/BookSuggestionSearch"
import ExLibrisSeal from "@/components/ExLibrisSeal"
import TypographicCover from "@/components/TypographicCover"
import Link from "next/link"
import { useState } from "react"
import {
  ArrowLeft,
  ReadIcon,
  ReadingIcon,
  UnreadIcon,
  WishlistIcon,
  RatingIcon,
  NotesIcon,
  AddBookIcon,
} from "@/lib/icons"
import { bookService, mapUiStatusToApi, type BookSuggestion } from "@/services/bookService"

const DESCRIPTION_MAX = 1000
const TITLE_MAX = 150
const AUTHOR_MAX = 120
const PUBLISHER_MAX = 120
const GENRE_MAX = 120
const LANGUAGE_MAX = 80

const EMPTY_FORM = {
  title: "",
  author: "",
  isbn: "",
  publisher: "",
  year: "",
  pages: "",
  description: "",
  status: "unread",
  rating: 0,
  coverUrl: "",
  notes: "",
  genre: "",
  language: "",
}

function clip(value: string, max: number) {
  const trimmed = value.trim()
  if (!trimmed) return ""
  return trimmed.length > max ? trimmed.slice(0, max).trim() : trimmed
}

function normalizeIsbn(value: string) {
  return value.replace(/[\s-]/g, "").toUpperCase()
}

function applySuggestionToForm(suggestion: BookSuggestion) {
  const description = suggestion.description?.trim() || ""
  return {
    title: clip(suggestion.title || "", TITLE_MAX),
    author: clip(suggestion.author || "", AUTHOR_MAX),
    isbn: normalizeIsbn(suggestion.isbn || suggestion.isbn13 || suggestion.isbn10 || ""),
    publisher: clip(suggestion.publisher || "", PUBLISHER_MAX),
    year: suggestion.year != null ? String(suggestion.year) : "",
    pages: suggestion.pages != null && suggestion.pages >= 1 ? String(suggestion.pages) : "",
    description: clip(description, DESCRIPTION_MAX),
    coverUrl: suggestion.coverUrl || "",
    genre: clip(suggestion.genre || "", GENRE_MAX),
    language: clip(suggestion.language || "", LANGUAGE_MAX),
  }
}

export default function AddBookPage() {
  const [formData, setFormData] = useState({ ...EMPTY_FORM })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editorialOpen, setEditorialOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [addedTitle, setAddedTitle] = useState<string | null>(null)
  const [suggestionApplied, setSuggestionApplied] = useState(false)
  const [searchResetKey, setSearchResetKey] = useState(0)

  const handleSuggestionSelect = (suggestion: BookSuggestion) => {
    const filled = applySuggestionToForm(suggestion)
    setFormData((prev) => ({
      ...prev,
      ...filled,
    }))
    setSuggestionApplied(true)
    setAddedTitle(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitError(null)
    setAddedTitle(null)

    const savedTitle = clip(formData.title, TITLE_MAX)

    try {
      await bookService.createBook({
        title: savedTitle,
        author: clip(formData.author, AUTHOR_MAX),
        isbn: formData.isbn ? normalizeIsbn(formData.isbn) || undefined : undefined,
        publisher: formData.publisher ? clip(formData.publisher, PUBLISHER_MAX) || undefined : undefined,
        year: formData.year ? Number(formData.year) : undefined,
        description: formData.description ? clip(formData.description, DESCRIPTION_MAX) || undefined : undefined,
        coverUrl: formData.coverUrl || undefined,
        status: mapUiStatusToApi(formData.status),
        rating: formData.rating > 0 ? formData.rating : undefined,
        pages: formData.pages ? Number(formData.pages) : undefined,
        notes: formData.notes || undefined,
        genre: formData.genre ? clip(formData.genre, GENRE_MAX) || undefined : undefined,
        language: formData.language ? clip(formData.language, LANGUAGE_MAX) || undefined : undefined,
      })

      setFormData({ ...EMPTY_FORM })
      setEditorialOpen(false)
      setSuggestionApplied(false)
      setSearchResetKey((k) => k + 1)
      setAddedTitle(savedTitle)
      setIsSubmitting(false)
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Erro ao catalogar volume")
      setIsSubmitting(false)
    }
  }

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const statusOptions = [
    { value: "unread", label: "Na estante", icon: UnreadIcon },
    { value: "reading", label: "Lendo", icon: ReadingIcon },
    { value: "read", label: "Lido", icon: ReadIcon },
    { value: "wishlist", label: "Desejos", icon: WishlistIcon },
  ]

  const editorialFilledCount = [
    formData.isbn,
    formData.publisher,
    formData.year,
    formData.pages,
    formData.genre,
    formData.language,
    formData.description,
  ].filter((v) => String(v).trim().length > 0).length

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 py-4">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-text-secondary hover:text-brass-light transition mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a estante</span>
          </Link>

          <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass mb-1.5">
            Novo registro · Catálogo
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-text-primary">
            Catalogar volume
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary max-w-2xl">
            Busque pelo título, autor ou ISBN para preencher a ficha automaticamente, ou escreva à mão.
          </p>
        </div>

        {addedTitle && (
          <div className="mb-6">
            <ExLibrisSeal
              variant="confirmation"
              title={`“${addedTitle}” entrou para a estante`}
              subtitle="A ficha foi guardada na madeira. Pode catalogar o próximo volume quando quiser."
              action={
                <Link
                  href="/shelf"
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-brass px-4 py-2 text-xs font-semibold text-brass-ink transition hover:bg-brass-light"
                >
                  Ver na estante →
                </Link>
              }
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1.55fr_1fr] items-start">
          {/* Coluna esquerda: Busca + Essenciais + Acordeão editorial + Anotações */}
          <div className="space-y-6">
            <BookSuggestionSearch key={searchResetKey} onSelect={handleSuggestionSelect} />

            {suggestionApplied && (
              <div className="paper-sheet rounded-xl px-4 py-3 font-serif italic text-sm text-paper-ink">
                Dados trazidos do catálogo. Revise o essencial e guarde na estante.
              </div>
            )}

            <section className="rounded-2xl border border-border bg-wood-surface p-5 sm:p-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="field-label" htmlFor="book-title">Título *</label>
                  <input
                    id="book-title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    className="field-input min-h-[44px]"
                    placeholder="Digite o título do volume"
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="book-author">Autor *</label>
                  <input
                    id="book-author"
                    type="text"
                    required
                    value={formData.author}
                    onChange={(e) => handleInputChange("author", e.target.value)}
                    className="field-input min-h-[44px]"
                    placeholder="Digite o nome do autor"
                  />
                </div>
              </div>

              <div>
                <p className="field-label mb-2">Situação na estante</p>
                <div
                  role="radiogroup"
                  aria-label="Situação na estante"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl border border-border bg-wood-input p-1.5"
                >
                  {statusOptions.map((status) => {
                    const Icon = status.icon
                    const isSelected = formData.status === status.value
                    return (
                      <label
                        key={status.value}
                        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition ${
                          isSelected
                            ? "bg-brass text-brass-ink font-semibold"
                            : "text-text-secondary hover:bg-wood-surface hover:text-text-primary"
                        }`}
                      >
                        <input
                          type="radio"
                          name="status"
                          value={status.value}
                          checked={isSelected}
                          onChange={(e) => handleInputChange("status", e.target.value)}
                          className="sr-only"
                        />
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{status.label}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              {formData.status === "read" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-wood-input px-4 py-2.5">
                  <span className="font-mono text-xs uppercase tracking-[0.12em] text-text-muted">
                    Avaliação
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleInputChange("rating", star)}
                        aria-label={`${star} de 5 estrelas`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-wood-surface transition cursor-pointer"
                      >
                        <RatingIcon
                          className={`w-5 h-5 ${
                            star <= formData.rating
                              ? "text-brass fill-current"
                              : "text-border-light hover:text-brass/70"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Acordeão colapsável: Ficha editorial */}
            <section className="rounded-2xl border border-border bg-wood-surface overflow-hidden">
              <button
                type="button"
                aria-expanded={editorialOpen}
                onClick={() => setEditorialOpen((prev) => !prev)}
                className="flex min-h-[52px] w-full items-center justify-between px-5 sm:px-6 py-3.5 text-left transition hover:bg-hover cursor-pointer"
              >
                <div>
                  <span className="font-serif text-lg font-semibold text-text-primary">
                    Ficha editorial
                  </span>
                  <span className="ml-2.5 font-mono text-xs text-text-muted">
                    {editorialFilledCount > 0
                      ? `${editorialFilledCount} campo(s) preenchido(s)`
                      : "ISBN, editora, ano, páginas, sinopse"}
                  </span>
                </div>
                <span className="font-mono text-xs text-brass-light">
                  {editorialOpen ? "Recolher −" : "Expandir +"}
                </span>
              </button>

              {editorialOpen && (
                <div className="border-t border-border-subtle p-5 sm:p-6 space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-isbn">
                        ISBN
                      </label>
                      <input
                        id="book-isbn"
                        type="text"
                        value={formData.isbn}
                        onChange={(e) => handleInputChange("isbn", e.target.value)}
                        className="field-input min-h-[44px] font-mono"
                        placeholder="978-0-000-00000-0"
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="book-publisher">Editora</label>
                      <input
                        id="book-publisher"
                        type="text"
                        value={formData.publisher}
                        onChange={(e) => handleInputChange("publisher", e.target.value)}
                        className="field-input min-h-[44px]"
                        placeholder="Nome da editora"
                      />
                    </div>
                    <div>
                      <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-year">
                        Ano
                      </label>
                      <input
                        id="book-year"
                        type="number"
                        value={formData.year}
                        onChange={(e) => handleInputChange("year", e.target.value)}
                        className="field-input min-h-[44px] font-mono"
                        placeholder="2024"
                        min="1000"
                        max="2030"
                      />
                    </div>
                    <div>
                      <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-pages">
                        Páginas
                      </label>
                      <input
                        id="book-pages"
                        type="number"
                        value={formData.pages}
                        onChange={(e) => handleInputChange("pages", e.target.value)}
                        className="field-input min-h-[44px] font-mono"
                        placeholder="300"
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="book-genre">Gênero</label>
                      <input
                        id="book-genre"
                        type="text"
                        value={formData.genre}
                        onChange={(e) => handleInputChange("genre", e.target.value)}
                        className="field-input min-h-[44px]"
                        placeholder="Ficção, ensaio, biografia…"
                      />
                    </div>
                    <div>
                      <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-language">
                        Idioma
                      </label>
                      <input
                        id="book-language"
                        type="text"
                        value={formData.language}
                        onChange={(e) => handleInputChange("language", e.target.value)}
                        className="field-input min-h-[44px] font-mono"
                        placeholder="pt-BR, en…"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="book-description">Sinopse</label>
                    <textarea
                      id="book-description"
                      value={formData.description}
                      onChange={(e) => handleInputChange("description", e.target.value)}
                      rows={3}
                      maxLength={DESCRIPTION_MAX}
                      className="paper-sheet w-full rounded-xl p-4 font-serif italic text-sm leading-relaxed text-paper-ink placeholder:text-paper-muted/70 focus:outline-none focus:ring-2 focus:ring-brass resize-none"
                      placeholder="Breve apresentação da obra…"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Anotações em papel */}
            <section>
              <div className="flex items-center gap-2 mb-2.5">
                <NotesIcon className="w-4 h-4 text-brass" />
                <label className="field-label !mb-0" htmlFor="book-notes">
                  Anotações de leitura
                </label>
              </div>
              <textarea
                id="book-notes"
                value={formData.notes}
                onChange={(e) => handleInputChange("notes", e.target.value)}
                rows={3}
                className="paper-sheet w-full rounded-2xl p-5 font-serif italic text-base leading-relaxed text-paper-ink placeholder:text-paper-muted/70 focus:outline-none focus:ring-2 focus:ring-brass resize-none"
                placeholder="Citações marcantes, dedicatória ou primeiras impressões…"
              />
            </section>
          </div>

          {/* Coluna direita: Preview vivo da capa + URL + Ação principal */}
          <aside className="rounded-2xl border border-border bg-wood-surface p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
            <div className="mx-auto w-44 aspect-[2/3] relative rounded-xl overflow-hidden border border-border bg-wood-elevated shadow-lg">
              {formData.coverUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={formData.coverUrl}
                    alt="Pré-visualização da capa"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleInputChange("coverUrl", "")}
                    className="absolute top-2 right-2 h-9 w-9 bg-wood-deep/85 border border-border text-text-primary rounded-full flex items-center justify-center text-sm hover:border-danger hover:text-danger transition cursor-pointer"
                    title="Remover capa"
                    aria-label="Remover capa"
                  >
                    ×
                  </button>
                </>
              ) : (
                <TypographicCover
                  title={formData.title || "Novo volume"}
                  author={formData.author || "Autor"}
                  year={formData.year ? Number(formData.year) : undefined}
                  pages={formData.pages ? Number(formData.pages) : undefined}
                  size="md"
                />
              )}
            </div>

            <div>
              <label className="field-label" htmlFor="book-cover-url">URL da capa (opcional)</label>
              <input
                id="book-cover-url"
                type="url"
                value={formData.coverUrl}
                onChange={(e) => handleInputChange("coverUrl", e.target.value)}
                placeholder="https://…"
                className="field-input min-h-[44px] font-mono text-xs"
              />
              <p className="mt-1.5 text-xs text-text-muted">
                Sem URL, geramos uma capa tipográfica automaticamente.
              </p>
            </div>

            {submitError && (
              <div className="p-3.5 rounded-xl bg-danger-light text-danger border border-danger/30 text-xs">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !formData.title || !formData.author}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-6 bg-brass text-brass-ink rounded-xl hover:bg-brass-light transition text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>{isSubmitting ? "Guardando na estante…" : "Guardar na estante"}</span>
              {!isSubmitting && <AddBookIcon className="w-4 h-4" />}
            </button>
          </aside>
        </form>
      </div>
    </Layout>
  )
}
