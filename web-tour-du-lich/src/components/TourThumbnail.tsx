import type { Tour } from '../types/tour'

interface TourThumbnailProps {
  theme: Tour['thumbnailTheme']
  title: string
  large?: boolean
}

const THEME_PALETTES: Record<
  Tour['thumbnailTheme'],
  { bg: string; sky: string; hillBack: string; hillFront: string; accent: string; label: string }
> = {
  halong: {
    bg: '#e2e8f0',
    sky: '#d9ecea',
    hillBack: '#64a69e',
    hillFront: '#0f766e',
    accent: '#f59e0b',
    label: 'Vịnh Hạ Long',
  },
  danang: {
    bg: '#e5e7eb',
    sky: '#e0f2fe',
    hillBack: '#5da2b8',
    hillFront: '#0f766e',
    accent: '#fbbf24',
    label: 'Đà Nẵng · Hội An',
  },
  phuquoc: {
    bg: '#e5e7eb',
    sky: '#dcfce7',
    hillBack: '#4fb0a5',
    hillFront: '#0d9488',
    accent: '#f97316',
    label: 'Đảo Ngọc Phú Quốc',
  },
  sapa: {
    bg: '#e5e7eb',
    sky: '#e2e8f0',
    hillBack: '#6b9080',
    hillFront: '#115e59',
    accent: '#fde68a',
    label: 'Sapa · Tây Bắc',
  },
  dalat: {
    bg: '#e5e7eb',
    sky: '#ede9fe',
    hillBack: '#6d9b94',
    hillFront: '#0f766e',
    accent: '#fda4af',
    label: 'Đà Lạt',
  },
  nhatrang: {
    bg: '#e5e7eb',
    sky: '#cffafe',
    hillBack: '#38bdf8',
    hillFront: '#0f766e',
    accent: '#fde047',
    label: 'Biển Miền Trung',
  },
}

export function TourThumbnail({ theme, title, large = false }: TourThumbnailProps) {
  const p = THEME_PALETTES[theme]

  return (
    <div
      className={`tour-thumb ${large ? 'tour-thumb-lg' : ''}`}
      role="img"
      aria-label={`Ảnh minh họa ${title}`}
      style={{ backgroundColor: p.bg }}
    >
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
      <span className="tour-thumb-tag">{p.label}</span>
    </div>
  )
}
