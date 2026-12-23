import { RatingIcon, ReadIcon, ReadingIcon, UnreadIcon, WishlistIcon, DateIcon, BrandIcon } from "@/lib/icons"
import TypographicCover from "@/components/TypographicCover"
import Link from "next/link"

type Book = {
  id: string
  title: string
  author: string
  coverUrl?: string
  status: 'read' | 'reading' | 'unread' | 'wishlist'
  rating?: number
  pages?: number
  year?: number
  publisher?: string
  isbn?: string
}

const statusConfig = {
  read: {
    label: 'Lido',
    icon: ReadIcon,
    badgeClass: 'bg-wood-elevated text-text-primary border-border',
  },
  reading: {
    label: 'Lendo',
    icon: ReadingIcon,
    badgeClass: 'bg-brass text-brass-ink border-brass',
  },
  unread: {
    label: 'Na estante',
    icon: UnreadIcon,
    badgeClass: 'bg-wood-input text-text-secondary border-border',
  },
  wishlist: {
    label: 'Desejos',
    icon: WishlistIcon,
    badgeClass: 'bg-wood-elevated text-text-secondary border-border',
  },
}

export default function BookCard({ book }: { book: Book }) {
  const status = statusConfig[book.status]
  const StatusIcon = status.icon

  return (
    <Link href={`/books/${book.id}`} className="block rounded-2xl">
      <div className="group relative bg-wood-surface border border-border-subtle rounded-2xl p-5 hover:border-brass/40 hover:bg-hover hover:-translate-y-0.5 transition-[transform,border-color,background-color] duration-300 ease-librian cursor-pointer">
        <div className="flex gap-4">
          {/* Cover */}
          <div className="relative flex-shrink-0">
            <div className="w-20 h-28 overflow-hidden rounded-xl border border-border bg-wood-elevated shadow-md">
              {book.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <TypographicCover
                  title={book.title}
                  author={book.author}
                  year={book.year}
                  pages={book.pages}
                  size="sm"
                />
              )}
            </div>

            {/* Status Badge */}
            <div
              className={`absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold flex items-center gap-1 border shadow-sm ${status.badgeClass}`}
            >
              <StatusIcon className="w-3 h-3" />
              {status.label}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-serif font-semibold text-text-primary group-hover:text-brass-light transition-colors line-clamp-2 leading-tight">
              {book.title}
            </h3>
            <p className="text-sm text-text-secondary mt-1 truncate">
              {book.author}
            </p>

            {/* Rating */}
            {book.rating != null && book.rating > 0 && (
              <div className="flex items-center gap-1 mt-2.5">
                {[...Array(5)].map((_, i) => (
                  <RatingIcon
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < book.rating!
                        ? 'text-brass fill-current'
                        : 'text-border'
                    }`}
                  />
                ))}
                <span className="text-xs font-mono text-text-muted ml-1.5">
                  {book.rating}/5
                </span>
              </div>
            )}

            {/* Book Details */}
            <div className="flex flex-wrap gap-3 mt-2.5 text-xs font-mono text-text-muted">
              {book.year && (
                <div className="flex items-center gap-1">
                  <DateIcon className="w-3 h-3" />
                  <span>{book.year}</span>
                </div>
              )}
              {book.pages && (
                <div className="flex items-center gap-1">
                  <BrandIcon className="w-3 h-3" />
                  <span>{book.pages} pp.</span>
                </div>
              )}
            </div>

            {/* Publisher */}
            {book.publisher && (
              <p className="text-xs text-text-muted mt-1.5 truncate">
                {book.publisher}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}