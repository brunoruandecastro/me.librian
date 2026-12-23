"use client"

import type { ReactNode } from "react"

interface ExLibrisSealProps {
  variant?: "empty" | "loading" | "confirmation" | "footer"
  title?: string
  subtitle?: string
  owner?: string
  action?: ReactNode
  className?: string
}

function SealCrest({ animate = false }: { animate?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`h-10 w-10 ${animate ? "animate-pulse" : ""}`}
    >
      <rect x="4" y="4" width="40" height="40" rx="4" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.45" />
      <rect x="7.5" y="7.5" width="33" height="33" rx="2" stroke="var(--brass-dark)" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="13" y="14" width="4.5" height="17" rx="0.8" fill="var(--brass-dark)" />
      <rect x="19.5" y="17" width="4.5" height="14" rx="0.8" fill="currentColor" fillOpacity="0.85" />
      <rect
        x="26.5"
        y="15"
        width="4.5"
        height="16"
        rx="0.8"
        transform="rotate(-10 26.5 15)"
        fill="var(--brass-dark)"
        fillOpacity="0.8"
      />
      <path d="M11 33.5H37" stroke="var(--brass-dark)" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

export default function ExLibrisSeal({
  variant = "empty",
  title,
  subtitle,
  owner,
  action,
  className = "",
}: ExLibrisSealProps) {
  if (variant === "footer") {
    return (
      <div
        className={`flex flex-col items-center gap-2 border-t border-border-subtle pt-10 pb-4 text-center ${className}`}
      >
        <div className="paper-sheet inline-flex items-center gap-3 rounded-xl px-4 py-2.5">
          <SealCrest />
          <div className="text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-paper-muted">
              Ex Libris · LIBR/AN
            </p>
            {owner && (
              <p className="font-serif italic text-sm font-semibold text-paper-ink">
                {owner}
              </p>
            )}
          </div>
        </div>
        {subtitle && (
          <p className="font-mono text-[11px] text-text-muted">{subtitle}</p>
        )}
      </div>
    )
  }

  if (variant === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-col items-center justify-center py-14 text-center ${className}`}
      >
        <div className="paper-sheet inline-flex flex-col items-center gap-2.5 rounded-2xl px-7 py-5">
          <SealCrest animate />
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-paper-muted">
            Ex Libris
          </span>
          <p className="font-serif italic text-sm text-paper-ink">
            {title || "Abrindo o fichário…"}
          </p>
        </div>
      </div>
    )
  }

  if (variant === "confirmation") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`paper-sheet rounded-2xl p-5 sm:p-6 ${className}`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="shrink-0 text-paper-ink">
              <SealCrest />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-paper-muted">
                Ex Libris · Registrado na estante
              </p>
              {title && (
                <p className="mt-1 font-serif text-lg font-semibold text-paper-ink">
                  {title}
                </p>
              )}
              {subtitle && (
                <p className="mt-0.5 font-serif italic text-sm text-paper-muted">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      </div>
    )
  }

  // variant === "empty"
  return (
    <div
      className={`paper-sheet mx-auto max-w-lg rounded-2xl px-6 py-10 text-center sm:px-10 ${className}`}
    >
      <div className="mx-auto mb-4 flex justify-center text-paper-ink">
        <SealCrest />
      </div>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-paper-muted">
        Ex Libris · LIBR/AN
      </p>
      {title && (
        <h2 className="mt-2 font-serif text-2xl font-semibold text-paper-ink">
          {title}
        </h2>
      )}
      {subtitle && (
        <p className="mx-auto mt-2 max-w-sm font-serif italic text-sm leading-relaxed text-paper-muted">
          {subtitle}
        </p>
      )}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  )
}
