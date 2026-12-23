"use client"

import Layout from "@/components/Layout"
import BookSuggestionSearch from "@/components/BookSuggestionSearch"
import ExLibrisSeal from "@/components/ExLibrisSeal"
import TypographicCover from "@/components/TypographicCover"
import Link from "next/link"
import { useState } from "react"
import {
  ArrowLeft,
  BrandIcon,
  ReadIcon,
  ReadingIcon,
  UnreadIcon,
  WishlistIcon,
  RatingIcon,
  UploadIcon,
  SearchIcon,
  ImageIcon,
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
  const [activeStep, setActiveStep] = useState(1)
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
      setActiveStep(1)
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

  const steps = [
    { id: 1, title: "Ficha catalográfica", icon: BrandIcon },
    { id: 2, title: "Situação e nota", icon: RatingIcon },
    { id: 3, title: "Capa e margens", icon: ImageIcon },
  ]

  const statusOptions = [
    { value: "unread", label: "Na estante", icon: UnreadIcon },
    { value: "reading", label: "Lendo agora", icon: ReadingIcon },
    { value: "read", label: "Lido", icon: ReadIcon },
    { value: "wishlist", label: "Lista de desejos", icon: WishlistIcon },
  ]

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-4">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-text-secondary hover:text-brass-light transition mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a estante</span>
          </Link>

          <div className="mb-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass mb-2">
              Novo registro · Catálogo
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-text-primary mb-2">
              Catalogar volume
            </h1>
            <p className="text-sm sm:text-base text-text-secondary max-w-2xl">
              Procure pelo título, autor ou ISBN para preencher a ficha automaticamente, ou registre o exemplar à mão.
            </p>
          </div>

          {addedTitle && (
            <div className="mb-8">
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

          {/* Progress Steps */}
          <nav aria-label="Etapas do cadastro" className="mb-8">
            <ol className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-wood-input p-1.5">
              {steps.map((step) => {
                const Icon = step.icon
                const isActive = activeStep === step.id
                const isCompleted = activeStep > step.id
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (step.id === 1 || (formData.title && formData.author)) {
                          setActiveStep(step.id)
                        }
                      }}
                      className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-2 sm:px-4 text-xs sm:text-sm font-medium transition cursor-pointer ${
                        isActive
                          ? "bg-brass font-semibold text-brass-ink"
                          : isCompleted
                            ? "bg-wood-surface text-brass-light border border-brass/30"
                            : "text-text-muted hover:text-text-secondary"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{step.title}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Step 1: Basic Information */}
          <div className={`bg-wood-surface border border-border rounded-3xl p-6 sm:p-8 ${activeStep === 1 ? "block" : "hidden"}`}>
            <div className="flex items-center gap-3 mb-6 border-b border-border-subtle pb-4">
              <div className="p-2.5 bg-wood-input rounded-xl border border-border text-brass">
                <BrandIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-semibold text-text-primary">Ficha catalográfica</h2>
                <p className="text-sm text-text-secondary">Identificação principal do volume</p>
              </div>
            </div>

            <BookSuggestionSearch key={searchResetKey} onSelect={handleSuggestionSelect} />

            {suggestionApplied && (
              <div className="paper-sheet mb-6 rounded-xl px-4 py-3 font-serif italic text-sm text-paper-ink">
                Dados trazidos do catálogo. Revise e ajuste o que preferir antes de guardar na estante.
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-5">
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

              <div>
                <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-isbn">ISBN</label>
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
                <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-year">Ano de publicação</label>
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
                <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-pages">Páginas</label>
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
                <label className="field-label font-mono text-xs uppercase tracking-[0.12em]" htmlFor="book-language">Idioma</label>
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

            <div className="mt-6">
              <label className="field-label" htmlFor="book-description">Sinopse</label>
              <textarea
                id="book-description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                rows={4}
                maxLength={DESCRIPTION_MAX}
                className="paper-sheet w-full rounded-xl p-4 font-serif italic text-sm leading-relaxed text-paper-ink placeholder:text-paper-muted/70 focus:outline-none focus:ring-2 focus:ring-brass resize-none"
                placeholder="Breve apresentação da obra…"
              />
            </div>

            <div className="flex justify-end mt-8">
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                disabled={!formData.title || !formData.author}
                className="min-h-[44px] px-7 bg-brass text-brass-ink rounded-xl font-semibold text-sm transition hover:bg-brass-light disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Continuar →
              </button>
            </div>
          </div>

          {/* Step 2: Status and Rating */}
          <div className={`bg-wood-surface border border-border rounded-3xl p-6 sm:p-8 ${activeStep === 2 ? "block" : "hidden"}`}>
            <div className="flex items-center gap-3 mb-6 border-b border-border-subtle pb-4">
              <div className="p-2.5 bg-wood-input rounded-xl border border-border text-brass">
                <RatingIcon className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-semibold text-text-primary">Situação e avaliação</h2>
                <p className="text-sm text-text-secondary">Onde este exemplar entra na sua estante</p>
              </div>
            </div>

            <div className={`grid gap-8 ${formData.status === "read" ? "lg:grid-cols-2" : "lg:grid-cols-1"}`}>
              <div>
                <p className="field-label mb-3">Situação de leitura</p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {statusOptions.map((status) => {
                    const Icon = status.icon
                    const isSelected = formData.status === status.value
                    return (
                      <label
                        key={status.value}
                        className={`flex min-h-[48px] items-center gap-3 p-3.5 border rounded-xl cursor-pointer transition ${
                          isSelected
                            ? "bg-brass text-brass-ink border-brass font-semibold"
                            : "bg-wood-input border-border text-text-secondary hover:border-brass/50 hover:text-text-primary"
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
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="flex-1 text-sm">{status.label}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              {formData.status === "read" && (
                <div>
                  <p className="field-label mb-3">Avaliação</p>
                  <div className="bg-wood-input border border-border rounded-2xl p-5">
                    <div className="flex items-center justify-center gap-1.5 mb-3">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleInputChange("rating", star)}
                          aria-label={`${star} de 5 estrelas`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl hover:bg-wood-surface transition cursor-pointer"
                        >
                          <RatingIcon
                            className={`w-6 h-6 transition ${
                              star <= formData.rating
                                ? "text-brass fill-current"
                                : "text-border-light hover:text-brass/70"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <div className="text-center">
                      <p className="font-mono text-xs text-text-secondary">
                        {formData.rating > 0 ? `${formData.rating}/5 estrelas` : "Toque nas estrelas para avaliar"}
                      </p>
                      {formData.rating > 0 && (
                        <p className="font-serif italic text-xs text-text-muted mt-1">
                          {formData.rating === 1
                            ? "Não me conquistou"
                            : formData.rating === 2
                              ? "Leitura irregular"
                              : formData.rating === 3
                                ? "Boa leitura"
                                : formData.rating === 4
                                  ? "Leitura marcante"
                                  : "Volume indispensável"}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between gap-3 mt-8">
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className="min-h-[44px] px-6 border border-border text-text-secondary rounded-xl hover:border-brass/50 hover:text-text-primary transition text-sm font-semibold cursor-pointer"
              >
                ← Voltar
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(3)}
                className="min-h-[44px] px-7 bg-brass text-brass-ink rounded-xl hover:bg-brass-light transition text-sm font-semibold cursor-pointer"
              >
                Continuar →
              </button>
            </div>
          </div>

          {/* Step 3: Cover and Notes */}
          <div className={`bg-wood-surface border border-border rounded-3xl p-6 sm:p-8 ${activeStep === 3 ? "block" : "hidden"}`}>
            <div className="flex items-center gap-3 mb-6 border-b border-border-subtle pb-4">
              <div className="p-2.5 bg-wood-input rounded-xl border border-border text-brass">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-semibold text-text-primary">Capa e margens</h2>
                <p className="text-sm text-text-secondary">Imagem da capa e suas primeiras anotações</p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <p className="field-label mb-3">Capa do exemplar</p>

                <div className="flex flex-col lg:flex-row gap-6">
                  <div className="flex-shrink-0 mx-auto lg:mx-0">
                    <div className="relative w-44 h-64 rounded-xl overflow-hidden border border-border bg-wood-elevated shadow-md">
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
                  </div>

                  <div className="flex-1 space-y-4">
                    <div className="p-4 bg-wood-input border border-border rounded-xl">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-wood-surface border border-border rounded-lg text-text-secondary">
                          <SearchIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-text-primary">URL da capa</h4>
                          <p className="text-xs text-text-muted">Cole o endereço direto da imagem, ou deixe vazio para usar capa tipográfica</p>
                        </div>
                      </div>
                      <input
                        type="url"
                        value={formData.coverUrl}
                        onChange={(e) => handleInputChange("coverUrl", e.target.value)}
                        placeholder="https://…"
                        className="field-input min-h-[44px] font-mono text-xs"
                      />
                    </div>

                    <div className="p-4 bg-wood-input border border-border rounded-xl opacity-75">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-wood-surface border border-border rounded-lg text-text-muted">
                          <UploadIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-text-secondary">Envio de arquivo</h4>
                          <p className="text-xs text-text-muted">JPG ou PNG até 2MB (em breve)</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-[44px] p-3 border border-dashed border-border rounded-xl text-text-muted text-xs font-mono disabled:cursor-not-allowed"
                      >
                        Upload personalizado indisponível no momento
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <NotesIcon className="w-4 h-4 text-brass" />
                  <label className="field-label !mb-0" htmlFor="book-notes">
                    Anotações de leitura
                  </label>
                </div>
                <textarea
                  id="book-notes"
                  value={formData.notes}
                  onChange={(e) => handleInputChange("notes", e.target.value)}
                  rows={4}
                  className="paper-sheet w-full rounded-2xl p-5 font-serif italic text-base leading-relaxed text-paper-ink placeholder:text-paper-muted/70 focus:outline-none focus:ring-2 focus:ring-brass resize-none"
                  placeholder="Citações marcantes, dedicatória, data de compra ou primeiras impressões…"
                />
              </div>
            </div>

            {submitError && (
              <div className="mt-6 p-4 rounded-xl bg-danger-light text-danger border border-danger/30 text-sm">
                {submitError}
              </div>
            )}

            <div className="flex justify-between gap-3 mt-8">
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="min-h-[44px] px-6 border border-border text-text-secondary rounded-xl hover:border-brass/50 hover:text-text-primary transition text-sm font-semibold cursor-pointer"
              >
                ← Voltar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !formData.title || !formData.author}
                className="inline-flex min-h-[44px] items-center gap-2 px-7 bg-brass text-brass-ink rounded-xl hover:bg-brass-light transition text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>{isSubmitting ? "Guardando na estante…" : "Guardar na estante"}</span>
                {!isSubmitting && <AddBookIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  )
}
