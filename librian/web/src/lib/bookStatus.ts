import type { ApiBookStatus } from '@/services/bookService'

export type { ApiBookStatus }

export const BOOK_STATUS_OPTIONS: Array<{ value: ApiBookStatus; label: string }> = [
  { value: 'OWNED', label: 'Na estante' },
  { value: 'READING', label: 'Lendo' },
  { value: 'PAUSED_READING', label: 'Pausado' },
  { value: 'READ', label: 'Lido' },
  { value: 'WISHLIST', label: 'Desejos' },
  { value: 'DONATING', label: 'Doando' },
  { value: 'SELLING', label: 'À venda' },
]

export function statusLabel(status: string): string {
  return BOOK_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status
}

export type BindingMaterial = 'linen' | 'leather' | 'paper' | 'cloth'

export const BINDING_MATERIAL_OPTIONS: Array<{ value: BindingMaterial; label: string }> = [
  { value: 'linen', label: 'Linho trançado' },
  { value: 'leather', label: 'Couro com nervuras' },
  { value: 'paper', label: 'Papel algodão' },
  { value: 'cloth', label: 'Capa dura acetinada' },
]

export interface SpineAppearance {
  bg: string
  fg: string
  foil: string
  material: BindingMaterial
  heightPx: number
  widthPx: number
}

export const BOOKBINDING_SWATCHES: Array<{ label: string; bg: string; fg: string; foil: string }> = [
  { label: 'Terracota', bg: '#74382c', fg: '#f5efe4', foil: '#e0b37e' },
  { label: 'Verde biblioteca', bg: '#324838', fg: '#f4efe6', foil: '#d8ab74' },
  { label: 'Azul prússia', bg: '#273c4d', fg: '#f4efe6', foil: '#ddb17c' },
  { label: 'Ocre envelhecido', bg: '#9b6a35', fg: '#1a1209', foil: '#382410' },
  { label: 'Bordô vinho', bg: '#5a2934', fg: '#f5eee4', foil: '#e3b886' },
  { label: 'Linho cru', bg: '#a89272', fg: '#1a140d', foil: '#3b2b1a' },
  { label: 'Carvão', bg: '#2e2b29', fg: '#f3ece0', foil: '#d4a574' },
  { label: 'Ameixa seca', bg: '#483447', fg: '#f4eee6', foil: '#dfb27d' },
  { label: 'Couro caramelo', bg: '#6e5239', fg: '#f6efe4', foil: '#e5bc8a' },
]

const MATERIALS: BindingMaterial[] = ['linen', 'leather', 'paper', 'cloth']

function hashString(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash)
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.58
}

/** Cor de lombada compatível com componentes existentes */
export function spineColor(seed: string): string {
  return BOOKBINDING_SWATCHES[hashString(seed) % BOOKBINDING_SWATCHES.length].bg
}

/** Aparência tátil completa da lombada (respeita cor e material personalizados quando definidos) */
export function spineAppearance(
  seed: string,
  pages?: number,
  customColor?: string | null,
  customMaterial?: string | null,
): SpineAppearance {
  const hash = hashString(seed || 'librian')
  const defaultSwatch = BOOKBINDING_SWATCHES[hash % BOOKBINDING_SWATCHES.length]
  const matchedSwatch = customColor
    ? BOOKBINDING_SWATCHES.find((s) => s.bg.toLowerCase() === customColor.toLowerCase())
    : undefined

  let bg = defaultSwatch.bg
  let fg = defaultSwatch.fg
  let foil = defaultSwatch.foil

  if (matchedSwatch) {
    bg = matchedSwatch.bg
    fg = matchedSwatch.fg
    foil = matchedSwatch.foil
  } else if (customColor && /^#[0-9a-fA-F]{6}$/.test(customColor)) {
    bg = customColor
    const light = isLightHex(customColor)
    fg = light ? '#1a140d' : '#f4efe6'
    foil = light ? '#3b2b1a' : '#e0b37e'
  }

  const material: BindingMaterial =
    customMaterial === 'linen' ||
    customMaterial === 'leather' ||
    customMaterial === 'paper' ||
    customMaterial === 'cloth'
      ? customMaterial
      : MATERIALS[(hash >> 3) % MATERIALS.length]

  const heightPx = 178 + (hash % 4) * 14
  const safePages = pages && pages > 0 ? pages : 220 + (hash % 180)
  const widthPx = Math.max(42, Math.min(72, Math.round(34 + safePages / 14)))

  return {
    bg,
    fg,
    foil,
    material,
    heightPx,
    widthPx,
  }
}
