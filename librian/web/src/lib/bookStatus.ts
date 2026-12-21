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

export interface SpineAppearance {
  bg: string
  fg: string
  foil: string
  material: BindingMaterial
  heightPx: number
  widthPx: number
}

const BOOKBINDING_SWATCHES: Array<{ bg: string; fg: string; foil: string }> = [
  { bg: '#74382c', fg: '#f5efe4', foil: '#e0b37e' }, // terracota clássica
  { bg: '#324838', fg: '#f4efe6', foil: '#d8ab74' }, // verde biblioteca
  { bg: '#273c4d', fg: '#f4efe6', foil: '#ddb17c' }, // azul prússia
  { bg: '#9b6a35', fg: '#1a1209', foil: '#382410' }, // ocre envelhecido
  { bg: '#5a2934', fg: '#f5eee4', foil: '#e3b886' }, // bordô vinho
  { bg: '#a89272', fg: '#1a140d', foil: '#3b2b1a' }, // linho cru
  { bg: '#2e2b29', fg: '#f3ece0', foil: '#d4a574' }, // carvão encadernado
  { bg: '#483447', fg: '#f4eee6', foil: '#dfb27d' }, // ameixa seca
  { bg: '#6e5239', fg: '#f6efe4', foil: '#e5bc8a' }, // couro caramelo
]

const MATERIALS: BindingMaterial[] = ['linen', 'leather', 'paper', 'cloth']

function hashString(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash)
}

/** Cor de lombada compatível com componentes existentes */
export function spineColor(seed: string): string {
  return BOOKBINDING_SWATCHES[hashString(seed) % BOOKBINDING_SWATCHES.length].bg
}

/** Aparência tátil completa da lombada (cor de encadernação, material, altura e espessura) */
export function spineAppearance(seed: string, pages?: number): SpineAppearance {
  const hash = hashString(seed || 'librian')
  const swatch = BOOKBINDING_SWATCHES[hash % BOOKBINDING_SWATCHES.length]
  const material = MATERIALS[(hash >> 3) % MATERIALS.length]
  const heightPx = 178 + (hash % 4) * 14 // 178px .. 220px
  const safePages = pages && pages > 0 ? pages : 220 + (hash % 180)
  const widthPx = Math.max(42, Math.min(72, Math.round(34 + safePages / 14)))

  return {
    ...swatch,
    material,
    heightPx,
    widthPx,
  }
}
