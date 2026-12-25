import { useState } from 'react'
import type { Tour } from '../types/tour'

interface TourThumbnailProps {
  theme: Tour['thumbnailTheme']
  title: string
  imageUrl?: string
  tagLabel?: string
  topBadge?: string
  onQuickView?: () => void
  large?: boolean
}

const THEME_PALETTES: Record<
  Tour['thumbnailTheme'],
  { bg: string; sky: string; hillBack: string; hillFront: string; accent: string; label: string }
> = {
  halong: {
    bg: '#F5F3D8',
    sky: '#F5F3D8',
    hillBack: '#87AECE',
    hillFront: '#1D2A62',
    accent: '#AFD06E',
    label: 'Vịnh Hạ Long',
  },
  danang: {
    bg: '#F5F3D8',
    sky: '#dce9f4',
    hillBack: '#87AECE',
    hillFront: '#1D2A62',
    accent: '#AFD06E',
    label: 'Đà Nẵng · Hội An',
  },
  phuquoc: {
    bg: '#F5F3D8',
    sky: '#eef4d8',
    hillBack: '#87AECE',
    hillFront: '#437118',
    accent: '#AFD06E',
    label: 'Đảo Ngọc Phú Quốc',
  },
  sapa: {
    bg: '#F5F3D8',
    sky: '#e5ecd8',
    hillBack: '#AFD06E',
    hillFront: '#437118',
    accent: '#87AECE',
    label: 'Sapa · Tây Bắc',
  },
  dalat: {
    bg: '#F5F3D8',
    sky: '#F5F3D8',
    hillBack: '#AFD06E',
    hillFront: '#1D2A62',
    accent: '#437118',
    label: 'Đà Lạt',
  },
  nhatrang: {
    bg: '#F5F3D8',
    sky: '#d9e8f4',
    hillBack: '#87AECE',
    hillFront: '#1D2A62',
    accent: '#AFD06E',
    label: 'Biển Miền Trung',
  },
}

export function TourThumbnail({
  theme,
  title,
  imageUrl,
  tagLabel,
  topBadge,
  onQuickView,
  large = false,
}: TourThumbnailProps) {
  const p = THEME_PALETTES[theme]
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showCustomImage = Boolean(imageUrl && failedUrl !== imageUrl)

  return (
    <div
      className={`tour-thumb ${large ? 'tour-thumb-lg' : ''}`}
      role="img"
      aria-label={`Ảnh minh họa ${title}`}
      style={{ backgroundColor: p.bg }}
    >
      {showCustomImage ? (
        <img
          src={imageUrl}
          alt={title}
          className="tour-thumb-img"
          onError={() => setFailedUrl(imageUrl ?? null)}
        />
      ) : (
        <svg
          viewBox="0 0 600 320"
          preserveAspectRatio="xMidYMid slice"
          className="tour-thumb-svg"
          aria-hidden="true"
        >
          <rect width="600" height="320" fill={p.sky} />
          <circle cx="470" cy="82" r="34" fill={p.accent} opacity="0.75" />
          <path
            d="M0 225 Q110 145 225 205 T460 175 T600 205 L600 320 L0 320 Z"
            fill={p.hillBack}
            opacity="0.7"
          />
          <path
            d="M0 250 Q140 180 280 235 T600 215 L600 320 L0 320 Z"
            fill={p.hillFront}
            opacity="0.9"
          />
          <path
            d="M0 278 Q180 258 340 278 T600 272 L600 320 L0 320 Z"
            fill="#ffffff"
            opacity="0.22"
          />
        </svg>
      )}
      {topBadge && <span className="tour-thumb-hot-badge">{topBadge}</span>}
      <span className="tour-thumb-tag">{tagLabel ?? p.label}</span>
      {onQuickView && (
        <button
          type="button"
          className="tour-quick-view-btn"
          onClick={(e) => {
            e.stopPropagation()
            onQuickView()
          }}
        >
          <span aria-hidden="true">◎</span> Xem nhanh
        </button>
      )}
    </div>
  )
}
