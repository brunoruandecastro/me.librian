"use client"

import { useEffect, useId, useRef, useState } from "react"

export interface EditorialSelectOption {
  value: string
  label: string
}

interface EditorialSelectProps {
  id?: string
  ariaLabel?: string
  value: string
  options: EditorialSelectOption[]
  placeholder?: string
  disabled?: boolean
  onChange: (value: string) => void
  align?: "left" | "right"
  direction?: "down" | "up"
  highlightActive?: boolean
  className?: string
}

export default function EditorialSelect({
  id,
  ariaLabel,
  value,
  options,
  placeholder = "Selecionar…",
  disabled = false,
  onChange,
  align = "left",
  direction = "down",
  highlightActive = false,
  className = "",
}: EditorialSelectProps) {
  const [open, setOpen] = useState(false)
  const [focusedIdx, setFocusedIdx] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const selectedOption = options.find((opt) => opt.value === value)
  const displayLabel = selectedOption ? selectedOption.label : placeholder

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
      } else if (event.key === "ArrowDown") {
        event.preventDefault()
        setFocusedIdx((prev) => (prev + 1) % options.length)
      } else if (event.key === "ArrowUp") {
        event.preventDefault()
        setFocusedIdx((prev) => (prev <= 0 ? options.length - 1 : prev - 1))
      } else if (event.key === "Enter" && focusedIdx >= 0 && options[focusedIdx]) {
        event.preventDefault()
        onChange(options[focusedIdx].value)
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open, focusedIdx, options, onChange])

  const handleToggle = () => {
    if (disabled) return
    setOpen((prev) => {
      const next = !prev
      if (next) {
        const currentIdx = options.findIndex((o) => o.value === value)
        setFocusedIdx(currentIdx >= 0 ? currentIdx : 0)
      }
      return next
    })
  }

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={handleToggle}
        className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left text-sm leading-none transition duration-250 ease-librian disabled:opacity-50 cursor-pointer ${
          open || highlightActive
            ? "border-brass bg-wood-elevated text-brass-light"
            : "border-border-strong bg-wood-input text-text-primary hover:border-brass/60"
        }`}
      >
        <span className="truncate font-sans">{displayLabel}</span>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-brass transition-transform duration-250 ease-librian ${
            open ? "rotate-180" : ""
          }`}
        >
          <path
            d="M3.5 6L8 10.5L12.5 6"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`absolute z-50 min-w-full w-max max-w-[18rem] max-h-64 overflow-y-auto rounded-xl border border-border bg-wood-panel p-1.5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.85)] ${
            align === "right" ? "right-0" : "left-0"
          } ${direction === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value
            const isFocused = idx === focusedIdx
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setFocusedIdx(idx)}
                  onClick={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm leading-snug transition cursor-pointer ${
                    isSelected
                      ? "bg-wood-elevated font-medium text-brass-light"
                      : isFocused
                        ? "bg-hover text-text-primary"
                        : "text-text-secondary hover:bg-hover hover:text-text-primary"
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rotate-45 ${
                      isSelected ? "bg-brass" : "bg-transparent"
                    }`}
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
