"use client"

import Link from "next/link"

interface LibrianLogoProps {
  href?: string
  showSubtitle?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function LibrianMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="6" fill="var(--surface-secondary)" stroke="var(--border-strong)" strokeWidth="1.25" />
      <rect x="9" y="9" width="4.6" height="18" rx="0.8" fill="var(--accent)" />
      <rect x="15.6" y="12.5" width="4.6" height="14.5" rx="0.8" fill="var(--text-primary)" />
      <rect
        x="22.8"
        y="10.2"
        width="4.6"
        height="16.8"
        rx="0.8"
        transform="rotate(-11 22.8 10.2)"
        fill="var(--accent-dark)"
      />
      <path d="M7.5 30.2H32.5" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function LibrianWordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const textClass =
    size === 'lg'
      ? 'text-3xl tracking-[0.06em]'
      : size === 'sm'
        ? 'text-lg tracking-[0.05em]'
        : 'text-2xl tracking-[0.05em]'

  return (
    <span
      className={`font-semibold text-[var(--text-primary)] leading-none select-none ${textClass}`}
      style={{ fontFamily: 'var(--font-serif)' }}
    >
      LIBR
      <span
        className="inline-block text-[var(--accent)] mx-[0.5px]"
        style={{ transform: 'skewX(-12deg)' }}
      >
        /
      </span>
      AN
    </span>
  )
}

export default function LibrianBrand({ href = "/", showSubtitle = false, size = 'md' }: LibrianLogoProps) {
  const markSize = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'

  const content = (
    <span className="inline-flex items-center gap-3 group">
      <LibrianMark className={`${markSize} shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5`} />
      <span className="flex flex-col leading-none">
        <LibrianWordmark size={size} />
        {showSubtitle && (
          <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)] mt-1">
            estante física
          </span>
        )}
      </span>
    </span>
  )

  if (!href) return content
  return (
    <Link href={href} aria-label="Librian">
      {content}
    </Link>
  )
}
