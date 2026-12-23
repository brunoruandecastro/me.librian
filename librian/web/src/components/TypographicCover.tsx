"use client"

import { spineAppearance } from "@/lib/bookStatus"

interface TypographicCoverProps {
  title: string
  author: string
  year?: number
  pages?: number
  spineColor?: string | null
  bindingMaterial?: string | null
  size?: "xs" | "sm" | "md" | "lg"
  className?: string
}

function coverTitleSizeClass(title: string, size: "xs" | "sm" | "md" | "lg"): string {
  const len = (title || "").trim().length
  if (size === "xs") return len > 24 ? "text-[8px]" : "text-[9px]"
  if (size === "sm") return len > 28 ? "text-[10px]" : "text-[11px]"
  if (size === "md") return len > 32 ? "text-xs" : "text-sm"
  if (len <= 18) return "text-2xl"
  if (len <= 34) return "text-xl"
  return "text-lg"
}

export default function TypographicCover({
  title,
  author,
  year,
  pages,
  spineColor,
  bindingMaterial,
  size = "md",
  className = "",
}: TypographicCoverProps) {
  const look = spineAppearance(`${title}-${author}`, pages, spineColor, bindingMaterial)
  const titleSize = coverTitleSizeClass(title, size)
  const paddingClass =
    size === "xs"
      ? "p-1.5"
      : size === "sm"
        ? "p-2.5"
        : size === "md"
          ? "p-3.5"
          : "p-6"

  const isCompact = size === "xs" || size === "sm"

  return (
    <div
      className={`binding-${look.material} relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${paddingClass} ${className}`}
      style={{ backgroundColor: look.bg, color: look.fg }}
    >
      {/* Vinco sutil da lombada */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1.5 w-[1.5px] bg-black/30"
      />

      {/* Faixa superior de latão */}
      <span
        aria-hidden="true"
        className="h-[1.5px] w-full shrink-0 opacity-80"
        style={{ backgroundColor: look.foil }}
      />

      {/* Miolo tipográfico: título vertical nas miniaturas ou composição editorial nos tamanhos maiores */}
      {isCompact ? (
        <div className="my-auto flex flex-1 items-center justify-center overflow-hidden py-1">
          <span
            className={`book-spine-text font-serif font-semibold leading-tight tracking-wide line-clamp-2 ${titleSize}`}
            style={{ maxHeight: "100%" }}
          >
            {title}
          </span>
        </div>
      ) : (
        <div className="my-auto flex flex-col gap-2 pl-1.5">
          <p className={`font-serif font-semibold leading-snug line-clamp-4 ${titleSize}`}>
            {title}
          </p>
          <p className="truncate font-sans text-xs opacity-85">{author}</p>
        </div>
      )}

      {/* Rodapé + faixa inferior de latão */}
      <div className="flex flex-col gap-1.5 shrink-0">
        {!isCompact && (
          <div className="flex items-center justify-between pl-1.5 font-mono text-[10px] opacity-80">
            <span>{year || "EX LIBRIS"}</span>
            {pages ? <span>{pages} pp.</span> : null}
          </div>
        )}
        <span
          aria-hidden="true"
          className="h-[1.5px] w-full opacity-80"
          style={{ backgroundColor: look.foil }}
        />
      </div>
    </div>
  )
}
