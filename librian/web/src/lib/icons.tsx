import type { SVGProps } from "react"

export type IconProps = SVGProps<SVGSVGElement> & {
  strokeWidth?: number | string
}

function EngravedIcon({
  children,
  strokeWidth = 1.35,
  className = "w-5 h-5",
  ...rest
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  )
}

/** Estante com volumes de pé e um levemente inclinado */
export function BrandIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M3 20H21" />
      <rect x="4.5" y="5" width="3.5" height="15" />
      <path d="M4.5 8.5H8M4.5 16.5H8" />
      <rect x="9.5" y="7" width="3.5" height="13" />
      <path d="M9.5 10.5H13" />
      <path d="M14.5 6.5L17.8 5.6L20.5 19.2L17.2 20L14.5 6.5Z" />
    </EngravedIcon>
  )
}

/** Prateleira de biblioteca clássica */
export function ShelfIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M3 19.5H21" />
      <path d="M5 19.5V5.5H8.5V19.5" />
      <path d="M10.25 19.5V7.5H13.75V19.5" />
      <path d="M15.5 19.5V4.5H19V19.5" />
      <path d="M5 9H8.5M10.25 11H13.75M15.5 8H19" />
    </EngravedIcon>
  )
}

/** Livro aberto com páginas anguladas e fita de leitura */
export function ReadingIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M12 6.5C10 5.2 6.8 5 4 5.5V18.5C6.8 18 10 18.2 12 19.5C14 18.2 17.2 18 20 18.5V5.5C17.2 5 14 5.2 12 6.5Z" />
      <path d="M12 6.5V19.5" />
      <path d="M15.5 5.5V11L17 9.8L18.5 11V5.5" />
    </EngravedIcon>
  )
}

/** Volume fechado com lombada marcada e frisos */
export function UnreadIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M5.5 4H18.5V20H5.5V4Z" />
      <path d="M8.5 4V20" />
      <path d="M11 8.5H16M11 11.5H14.5" />
    </EngravedIcon>
  )
}

/** Marcador de página de fita com recorte em V */
export function WishlistIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M6.5 3.5H17.5V20.5L12 16.5L6.5 20.5V3.5Z" />
      <path d="M9.5 7.5H14.5" />
    </EngravedIcon>
  )
}

/** Selo circular de ex-libris concluído */
export function ReadIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="6" strokeDasharray="1.5 2" />
      <path d="M9.2 12.2L11.2 14.2L15 10" />
    </EngravedIcon>
  )
}

/** Volume com sinal tipográfico + para catalogar */
export function AddBookIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M5 4H15.5V11" />
      <path d="M5 4V20H12" />
      <path d="M8 4V20" />
      <path d="M17 13V20M13.5 16.5H20.5" />
    </EngravedIcon>
  )
}

/** Envelope lacrado (magic link) */
export function MagicLinkIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" />
      <path d="M3.5 6.5L12 12.5L20.5 6.5" />
      <circle cx="12" cy="12.5" r="1.5" />
    </EngravedIcon>
  )
}

/** Chave antiga de latão */
export function PasswordIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H20.5" />
      <path d="M17 12V15.5M20 12V14.5" />
    </EngravedIcon>
  )
}

/** Entrar na biblioteca */
export function LoginIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M13 4.5H19.5V19.5H13" />
      <path d="M4.5 12H15" />
      <path d="M11.5 8.5L15 12L11.5 15.5" />
    </EngravedIcon>
  )
}

/** Sair */
export function LogoutIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M11 4.5H4.5V19.5H11" />
      <path d="M9.5 12H19.5" />
      <path d="M16 8.5L19.5 12L16 15.5" />
    </EngravedIcon>
  )
}

/** Lupa de antiquário com cabo reto */
export function SearchIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15L20 20" />
    </EngravedIcon>
  )
}

/** Rosa dos ventos / bússola */
export function ExploreIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.2 8.8L13.5 13.5L8.8 15.2L10.5 10.5L15.2 8.8Z" />
    </EngravedIcon>
  )
}

/** Controles de filtro editoriais */
export function FilterIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M4 7H20M4 12H20M4 17H20" />
      <rect x="7" y="5.5" width="3" height="3" fill="var(--background)" />
      <rect x="14" y="10.5" width="3" height="3" fill="var(--background)" />
      <rect x="9" y="15.5" width="3" height="3" fill="var(--background)" />
    </EngravedIcon>
  )
}

/** Estrela clássica de 5 pontas gravada (respeita fill-current) */
export function RatingIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M12 3.2L14.55 8.65L20.5 9.35L16.1 13.4L17.25 19.3L12 16.35L6.75 19.3L7.9 13.4L3.5 9.35L9.45 8.65L12 3.2Z" />
    </EngravedIcon>
  )
}

/** Caderno de anotações com margem */
export function NotesIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <rect x="5" y="3.5" width="14" height="17" />
      <path d="M8.5 3.5V20.5" />
      <path d="M11 8.5H16M11 12H16M11 15.5H14" />
    </EngravedIcon>
  )
}

/** Fachada clássica de editora / livraria */
export function PublisherIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M3.5 20H20.5" />
      <path d="M4.5 9.5L12 4.5L19.5 9.5H4.5Z" />
      <path d="M7 9.5V20M12 9.5V20M17 9.5V20" />
    </EngravedIcon>
  )
}

/** Calendário tipográfico */
export function DateIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <rect x="4" y="5.5" width="16" height="14.5" />
      <path d="M4 10H20" />
      <path d="M8 3.5V7M16 3.5V7" />
      <path d="M8.5 13.5H11M13 13.5H15.5M8.5 16.5H11" />
    </EngravedIcon>
  )
}

/** Perfil / busto minimalista em moldura */
export function ProfileIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="12" cy="8.5" r="3.2" />
      <path d="M5.5 19.5C5.5 16.2 8.4 14 12 14C15.6 14 18.5 16.2 18.5 19.5" />
    </EngravedIcon>
  )
}

/** Ajustes finos */
export function SettingsIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5V6M12 18V20.5M3.5 12H6M18 12H20.5M6 6L7.8 7.8M16.2 16.2L18 18M18 6L16.2 7.8M7.8 16.2L6 18" />
    </EngravedIcon>
  )
}

/** Sininho clássico de balcão */
export function NotificationsIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M6.5 16.5V11C6.5 7.9 8.9 5.5 12 5.5C15.1 5.5 17.5 7.9 17.5 11V16.5" />
      <path d="M4.5 16.5H19.5" />
      <path d="M10.2 19.5H13.8" />
    </EngravedIcon>
  )
}

/** Menu de três traços finos */
export function MenuIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M4 7H20M4 12H20M4 17H15" />
    </EngravedIcon>
  )
}

/** Fechar em X fino */
export function CloseIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M6 6L18 18M18 6L6 18" />
    </EngravedIcon>
  )
}

export function ChevronLeft(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M14.5 5.5L8 12L14.5 18.5" />
    </EngravedIcon>
  )
}

export function ChevronRight(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M9.5 5.5L16 12L9.5 18.5" />
    </EngravedIcon>
  )
}

export const ChevronRightIcon = ChevronRight

export function ArrowLeft(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M19 12H5.5" />
      <path d="M10.5 7L5.5 12L10.5 17" />
    </EngravedIcon>
  )
}

/** Progresso de leitura (linha ascendente) */
export function ProgressIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M4 17.5L9.5 12L13 15.5L20 7.5" />
      <path d="M15.5 7.5H20V12" />
    </EngravedIcon>
  )
}

export function GridIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <rect x="4" y="4" width="6.5" height="6.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" />
    </EngravedIcon>
  )
}

export function ListIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20" />
      <path d="M4 6.5H5.5M4 12H5.5M4 17.5H5.5" />
    </EngravedIcon>
  )
}

export function SortIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M8 5V19M5 8L8 5L11 8" />
      <path d="M16 19V5M13 16L16 19L19 16" />
    </EngravedIcon>
  )
}

export function UploadIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M12 15.5V4.5" />
      <path d="M8 8.5L12 4.5L16 8.5" />
      <path d="M4.5 15.5V19.5H19.5V15.5" />
    </EngravedIcon>
  )
}

export function DownloadIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M12 4.5V15.5" />
      <path d="M8 11.5L12 15.5L16 11.5" />
      <path d="M4.5 15.5V19.5H19.5V15.5" />
    </EngravedIcon>
  )
}

export function SuccessIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.2L11 14.7L15.8 9.5" />
    </EngravedIcon>
  )
}

export function WarningIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M12 4L20.5 19H3.5L12 4Z" />
      <path d="M12 10V13.8" />
      <path d="M12 16.5H12.01" />
    </EngravedIcon>
  )
}

export function ErrorIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8V12.8" />
      <path d="M12 16H12.01" />
    </EngravedIcon>
  )
}

/** Duas folhas empilhadas */
export function DuplicateIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <rect x="8.5" y="8.5" width="11" height="12" />
      <path d="M15.5 8.5V4.5H4.5V16.5H8.5" />
    </EngravedIcon>
  )
}

/** Retirar exemplar */
export function DeleteIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M4.5 6.5H19.5" />
      <path d="M9 6.5V4H15V6.5" />
      <path d="M6.5 6.5L7.5 20H16.5L17.5 6.5" />
      <path d="M10.2 10.5V16.5M13.8 10.5V16.5" />
    </EngravedIcon>
  )
}

/** Pena / lápis de edição */
export function EditIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M15.5 4.5L19.5 8.5L8.5 19.5H4.5V15.5L15.5 4.5Z" />
      <path d="M13 7L17 11" />
    </EngravedIcon>
  )
}

/** Moldura de gravura / capa */
export function ImageIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <rect x="4" y="4.5" width="16" height="15" />
      <path d="M4 16L9.2 11L13 14.5L16 11.8L20 15.5" />
      <circle cx="8.5" cy="8.5" r="1.2" />
    </EngravedIcon>
  )
}

export function MailIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" />
      <path d="M3.5 6.5L12 12.5L20.5 6.5" />
    </EngravedIcon>
  )
}

export function GithubIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M9 19C5 20.2 5 16.5 3.5 16M15 20V16.5C15 15.5 14.8 14.8 14.2 14.3C17 14 19.5 12.8 19.5 8.5C19.5 7.3 19 6.2 18.2 5.4C18.5 4.5 18.4 3.5 18 2.7C18 2.7 17 2.4 15 3.8C13.1 3.3 10.9 3.3 9 3.8C7 2.4 6 2.7 6 2.7C5.6 3.5 5.5 4.5 5.8 5.4C5 6.2 4.5 7.3 4.5 8.5C4.5 12.8 7 14 9.8 14.3C9.2 14.8 9 15.5 9 16.5V20" />
    </EngravedIcon>
  )
}

/** Ornamento editorial (florão / asterismo de rodapé) */
export function AwkwardSmileIcon(props: IconProps) {
  return (
    <EngravedIcon {...props}>
      <path d="M12 4.5V19.5M4.5 12H19.5" />
      <path d="M7.5 7.5L16.5 16.5M16.5 7.5L7.5 16.5" />
      <circle cx="12" cy="12" r="2" fill="var(--background)" />
    </EngravedIcon>
  )
}
