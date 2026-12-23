"use client"

import Link from "next/link"

interface LibrianLogoProps {
  href?: string
  showSubtitle?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export type LibrianMarkVariant = 'default' | 'on-paper' | 'on-brass' | 'mono'

const MARK_COLORS: Record<LibrianMarkVariant, { primary: string; secondary: string }> = {
  default: { primary: 'var(--accent)', secondary: 'var(--paper)' },
  'on-paper': { primary: 'var(--paper-ink)', secondary: 'var(--brass-dark)' },
  'on-brass': { primary: 'var(--brass-ink)', secondary: 'var(--paper-elevated)' },
  mono: { primary: 'currentColor', secondary: 'currentColor' },
}

export function LibrianMark({
  className = "w-9 h-9",
  variant = 'default',
}: {
  className?: string
  variant?: LibrianMarkVariant
}) {
  const { primary, secondary } = MARK_COLORS[variant]

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M9 10C9 8.9 9.9 8 11 8H21L31.5 43H55V48C55 52.42 51.42 56 47 56H11C9.9 56 9 55.1 9 54V10Z"
        fill={primary}
      />
      <path
        d="M33 8H47C51.42 8 55 11.58 55 16V38.5H42.15L33 8Z"
        fill={secondary}
      />
    </svg>
  )
}

export function LibrianWordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const textClass =
    size === 'lg'
      ? 'text-3xl tracking-[-0.02em]'
      : size === 'sm'
        ? 'text-lg tracking-[-0.02em]'
        : 'text-2xl tracking-[-0.02em]'

  return (
    <span
      className={`font-semibold text-[var(--text-primary)] leading-none select-none ${textClass}`}
      style={{ fontFamily: 'var(--font-serif)' }}
    >
      Librian
    </span>
  )
}

export default function LibrianBrand({ href = "/", showSubtitle = false, size = 'md' }: LibrianLogoProps) {
  const markSize = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'

  const content = (
    <span className="inline-flex items-center gap-2.5 group">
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
