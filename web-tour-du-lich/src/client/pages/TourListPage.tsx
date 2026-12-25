import { type CSSProperties, useEffect, useMemo, useState } from 'react'
import thalassaLogoNavy from '../../assets/thalassa-logo-navy.png'
import { TourQuickViewModal } from '../../shared/components/TourQuickViewModal'
import { TourThumbnail } from '../../shared/components/TourThumbnail'
import {
  DESTINATION_CITY_DIRECTORY,
  PROMO_CAMPAIGNS,
  inferTourRegion,
} from '../../shared/data/mockData'
import {
  PRICE_SEGMENT_OPTIONS,
  TOUR_REGION_LABELS,
  TOUR_REGION_OPTIONS,
  type BookingOrder,
  type PriceSegmentKey,
  type Tour,
  type TourRegion,
} from '../../shared/types/tour'
import { ddmmyyyyToIso, formatCurrencyVND } from '../../shared/utils/format'

interface TourListPageProps {
  tours: Tour[]
  orders: BookingOrder[]
  viewMode?: 'home' | 'all-tours'
  onSelectTour: (tourId: string) => void
  onSwitchViewMode?: (mode: 'home' | 'all-tours') => void
}

type DurationFilterKey = 'all' | 'short_1_2' | 'mid_3' | 'long_4_plus'
type SeatFilterKey = 'all' | 'available' | 'low_seats' | 'has_pending'
type SortOptionKey = 'default' | 'price_asc' | 'price_desc' | 'date_asc' | 'updated_desc'

export function TourListPage({
  tours,
  orders,
  viewMode = 'home',
  onSelectTour,
  onSwitchViewMode,
}: TourListPageProps) {
  const [keywordInput, setKeywordInput] = useState('')
  const [regionInput, setRegionInput] = useState<'all' | TourRegion>('all')
  const [destinationInput, setDestinationInput] = useState('all')
  const [priceRangeInput, setPriceRangeInput] = useState<PriceSegmentKey>('all')
  const [dateInput, setDateInput] = useState('')

  // Bộ lọc nâng cao tự mở rộng
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false)
  const [minPriceInput, setMinPriceInput] = useState('')
  const [maxPriceInput, setMaxPriceInput] = useState('')
  const [durationInput, setDurationInput] = useState<DurationFilterKey>('all')
  const [seatStatusInput, setSeatStatusInput] = useState<SeatFilterKey>('all')
  const [sortByInput, setSortByInput] = useState<SortOptionKey>('default')

  const [appliedFilters, setAppliedFilters] = useState<{
    keyword: string
    region: 'all' | TourRegion
    destination: string
    priceRange: PriceSegmentKey
    dateIso: string
    minPrice: string
    maxPrice: string
    duration: DurationFilterKey
    seatStatus: SeatFilterKey
    sortBy: SortOptionKey
  }>({
    keyword: '',
    region: 'all',
    destination: 'all',
    priceRange: 'all',
    dateIso: '',
    minPrice: '',
    maxPrice: '',
    duration: 'all',
    seatStatus: 'all',
    sortBy: 'default',
  })

  const [quickViewTour, setQuickViewTour] = useState<Tour | null>(null)
  const [expandedAll, setExpandedAll] = useState(false)
  const [bannerStep, setBannerStep] = useState(0)
  const [enableBannerTransition, setEnableBannerTransition] = useState(true)
  const [activePromoId, setActivePromoId] = useState<string>(
    PROMO_CAMPAIGNS[0].id,
  )
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!enableBannerTransition) {
      const raf = window.requestAnimationFrame(() => {
        setEnableBannerTransition(true)
      })
      return () => window.cancelAnimationFrame(raf)
    }
  }, [enableBannerTransition])

  useEffect(() => {
    const autoTimer = window.setTimeout(() => {
      setEnableBannerTransition(true)
      setBannerStep((prev) =>
        prev >= PROMO_CAMPAIGNS.length ? 1 : prev + 1,
      )
    }, 3500)
    return () => window.clearTimeout(autoTimer)
  }, [bannerStep])

  const activeTours = useMemo(
    () => tours.filter((t) => !t.daXoaMem),
    [tours],
  )

  const pendingSeatsByTour = useMemo(() => {
    const map: Record<string, number> = {}
    for (const ord of orders) {
      if (ord.trangThai === 'cho_xac_nhan') {
        map[ord.tourId] = (map[ord.tourId] ?? 0) + ord.soKhach
      }
    }
    return map
  }, [orders])

  const waitlistSeatsByTour = useMemo(() => {
    const map: Record<string, number> = {}
    for (const ord of orders) {
      if (ord.trangThai === 'danh_sach_cho') {
        map[ord.tourId] = (map[ord.tourId] ?? 0) + ord.soKhach
      }
    }
    return map
  }, [orders])

  const regionCounts = useMemo(() => {
    const counts: Record<TourRegion, number> = {
      mien_bac: 0,
      mien_trung: 0,
      mien_nam: 0,
      mien_tay: 0,
    }
    for (const t of activeTours) {
      const reg = inferTourRegion(t.diemDen, t.khuVuc)
      counts[reg] += 1
    }
    return counts
  }, [activeTours])

  const destinations = useMemo(() => {
    const filteredByRegion =
      regionInput === 'all'
        ? activeTours
        : activeTours.filter(
            (t) => inferTourRegion(t.diemDen, t.khuVuc) === regionInput,
          )
    const unique = Array.from(
      new Set([
        ...filteredByRegion.map((t) => t.diemDen),
        ...(regionInput === 'all' ? DESTINATION_CITY_DIRECTORY : []),
      ]),
    )
    return unique.sort((a, b) => a.localeCompare(b, 'vi'))
  }, [activeTours, regionInput])

  const filteredTours = useMemo(() => {
    const kw = appliedFilters.keyword.trim().toLowerCase()
    const customMin = Number.parseInt(appliedFilters.minPrice, 10)
    const customMax = Number.parseInt(appliedFilters.maxPrice, 10)
    const selectedPriceSeg = PRICE_SEGMENT_OPTIONS.find(
      (p) => p.key === appliedFilters.priceRange,
    )

    const result = activeTours.filter((tour) => {
      const tourRegion = inferTourRegion(tour.diemDen, tour.khuVuc)
      const pendingSeats = pendingSeatsByTour[tour.id] ?? 0

      if (kw) {
        const matchSchedule = tour.lichTrinh.some(
          (item) =>
            item.title.toLowerCase().includes(kw) ||
            (item.diemDen?.toLowerCase().includes(kw) ?? false),
        )
        const matchText =
          tour.tenTour.toLowerCase().includes(kw) ||
          tour.diemDen.toLowerCase().includes(kw) ||
          TOUR_REGION_LABELS[tourRegion].toLowerCase().includes(kw) ||
          matchSchedule
        if (!matchText) return false
      }

      if (appliedFilters.region !== 'all' && tourRegion !== appliedFilters.region) {
        return false
      }

      if (
        appliedFilters.destination !== 'all' &&
        tour.diemDen !== appliedFilters.destination
      ) {
        return false
      }

      if (selectedPriceSeg && selectedPriceSeg.key !== 'all') {
        if (
          selectedPriceSeg.min !== undefined &&
          tour.gia < selectedPriceSeg.min
        ) {
          return false
        }
        if (
          selectedPriceSeg.max !== undefined &&
          tour.gia > selectedPriceSeg.max
        ) {
          return false
        }
      }

      if (!Number.isNaN(customMin) && tour.gia < customMin) {
        return false
      }
      if (!Number.isNaN(customMax) && tour.gia > customMax) {
        return false
      }

      if (appliedFilters.dateIso) {
        const matchDate = tour.ngayKhoiHanhList.some(
          (d) => ddmmyyyyToIso(d) === appliedFilters.dateIso,
        )
        if (!matchDate) return false
      }

      if (appliedFilters.duration === 'short_1_2' && tour.soNgay > 2) {
        return false
      }
      if (appliedFilters.duration === 'mid_3' && tour.soNgay !== 3) {
        return false
      }
      if (appliedFilters.duration === 'long_4_plus' && tour.soNgay < 4) {
        return false
      }

      if (appliedFilters.seatStatus === 'available' && tour.soChoConLai <= 0) {
        return false
      }
      if (
        appliedFilters.seatStatus === 'low_seats' &&
        (tour.soChoConLai <= 0 || tour.soChoConLai > 8)
      ) {
        return false
      }
      if (appliedFilters.seatStatus === 'has_pending' && pendingSeats <= 0) {
        return false
      }

      return true
    })

    if (appliedFilters.sortBy === 'price_asc') {
      return [...result].sort((a, b) => a.gia - b.gia)
    }
    if (appliedFilters.sortBy === 'price_desc') {
      return [...result].sort((a, b) => b.gia - a.gia)
    }
    if (appliedFilters.sortBy === 'date_asc') {
      return [...result].sort((a, b) =>
        ddmmyyyyToIso(a.ngayKhoiHanh).localeCompare(
          ddmmyyyyToIso(b.ngayKhoiHanh),
        ),
      )
    }
    if (appliedFilters.sortBy === 'updated_desc') {
      return [...result].sort((a, b) =>
        ddmmyyyyToIso(b.ngayCapNhatGanNhat).localeCompare(
          ddmmyyyyToIso(a.ngayCapNhatGanNhat),
        ),
      )
    }
    return result
  }, [activeTours, appliedFilters, pendingSeatsByTour])

  const isShowingAllTours = viewMode === 'all-tours'
  const showAllTours = isShowingAllTours || expandedAll

  const activeCampaign = useMemo(
    () =>
      PROMO_CAMPAIGNS.find((c) => c.id === activePromoId) ?? PROMO_CAMPAIGNS[0],
    [activePromoId],
  )

  const promoToursForCampaign = useMemo(
    () =>
      activeTours.filter(
        (t) =>
          t.chuongTrinhUuDai === activeCampaign.id &&
          t.giaGoc &&
          t.giaGoc > t.gia,
      ),
    [activeTours, activeCampaign.id],
  )

  const remainingPromoSec = Math.max(
    0,
    activeCampaign.countdownSeconds - elapsedSeconds,
  )
  const countdownParts = {
    days: String(Math.floor(remainingPromoSec / 86400)).padStart(2, '0'),
    hours: String(Math.floor((remainingPromoSec % 86400) / 3600)).padStart(2, '0'),
    minutes: String(Math.floor((remainingPromoSec % 3600) / 60)).padStart(2, '0'),
    seconds: String(remainingPromoSec % 60).padStart(2, '0'),
  }

  const bannerSlides = useMemo(
    () => [...PROMO_CAMPAIGNS, PROMO_CAMPAIGNS[0]],
    [],
  )
  const activeBannerDot = bannerStep % PROMO_CAMPAIGNS.length

  const handleFeaturedTagClick = (tag: {
    keyword?: string
    region?: 'all' | TourRegion
    destination?: string
  }) => {
    const nextRegion = tag.region ?? 'all'
    const nextDest = tag.destination ?? 'all'
    const nextKw = tag.keyword ?? ''
    setKeywordInput(nextKw)
    setRegionInput(nextRegion)
    setDestinationInput(nextDest)
    setAppliedFilters((prev) => ({
      ...prev,
      keyword: nextKw,
      region: nextRegion,
      destination: nextDest,
    }))
    document
      .getElementById('tour-list-section')
      ?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSelectCampaignFromBanner = (campaignId: string) => {
    setActivePromoId(campaignId)
    document
      .getElementById('promo-section')
      ?.scrollIntoView({ behavior: 'smooth' })
  }

  const INITIAL_VISIBLE_COUNT = 9
  const visibleTours = showAllTours
    ? filteredTours
    : filteredTours.slice(0, INITIAL_VISIBLE_COUNT)

  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault()
    setAppliedFilters({
      keyword: keywordInput,
      region: regionInput,
      destination: destinationInput,
      priceRange: priceRangeInput,
      dateIso: dateInput,
      minPrice: minPriceInput,
      maxPrice: maxPriceInput,
      duration: durationInput,
      seatStatus: seatStatusInput,
      sortBy: sortByInput,
    })
  }

  const handleReset = () => {
    setKeywordInput('')
    setRegionInput('all')
    setDestinationInput('all')
    setPriceRangeInput('all')
    setDateInput('')
    setMinPriceInput('')
    setMaxPriceInput('')
    setDurationInput('all')
    setSeatStatusInput('all')
    setSortByInput('default')
    setAppliedFilters({
      keyword: '',
      region: 'all',
      destination: 'all',
      priceRange: 'all',
      dateIso: '',
      minPrice: '',
      maxPrice: '',
      duration: 'all',
      seatStatus: 'all',
      sortBy: 'default',
    })
  }

  const handleQuickRegionSelect = (region: 'all' | TourRegion) => {
    setRegionInput(region)
    setDestinationInput('all')
    setAppliedFilters((prev) => ({
      ...prev,
      region,
      destination: 'all',
    }))
  }

  const handleQuickPriceSelect = (segment: PriceSegmentKey) => {
    setPriceRangeInput(segment)
    setMinPriceInput('')
    setMaxPriceInput('')
    setAppliedFilters((prev) => ({
      ...prev,
      priceRange: segment,
      minPrice: '',
      maxPrice: '',
    }))
  }

  const hasActiveFilters = Boolean(
    appliedFilters.keyword ||
      appliedFilters.region !== 'all' ||
      appliedFilters.destination !== 'all' ||
      appliedFilters.priceRange !== 'all' ||
      appliedFilters.dateIso ||
      appliedFilters.minPrice ||
      appliedFilters.maxPrice ||
      appliedFilters.duration !== 'all' ||
      appliedFilters.seatStatus !== 'all' ||
      appliedFilters.sortBy !== 'default',
  )

  return (
    <main className="page-main">
      <div className="container">
        <div className="page-header-row">
          <h1 className="page-title" style={{ margin: 0 }}>
            {isShowingAllTours
              ? `Tất cả tour đang mở (${activeTours.length})`
              : 'Tìm tour du lịch'}
          </h1>
        </div>

        {/* Thanh tìm kiếm & lọc mở rộng */}
        <form
          className="card filter-bar-card"
          onSubmit={handleApplyFilter}
          aria-label="Bộ lọc tìm kiếm tour"
        >
          <div className="filter-bar-grid-extended">
            <div className="field-group">
              <label className="field-label" htmlFor="filter-keyword">
                Từ khóa
              </label>
              <input
                id="filter-keyword"
                type="text"
                className="input-control"
                placeholder="Tên tour, điểm đến, địa danh..."
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="filter-region">
                Khu vực / Vùng miền
              </label>
              <select
                id="filter-region"
                className="select-control"
                value={regionInput}
                onChange={(e) => {
                  setRegionInput(e.target.value as 'all' | TourRegion)
                  setDestinationInput('all')
                }}
              >
                <option value="all">Tất cả vùng miền</option>
                {TOUR_REGION_OPTIONS.map((reg) => (
                  <option key={reg.key} value={reg.key}>
                    {reg.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="filter-destination">
                Điểm đến / Thành phố
              </label>
              <select
                id="filter-destination"
                className="select-control"
                value={destinationInput}
                onChange={(e) => setDestinationInput(e.target.value)}
              >
                <option value="all">Tất cả</option>
                {destinations.map((dest) => (
                  <option key={dest} value={dest}>
                    {dest}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="filter-price">
                Phân khúc giá
              </label>
              <select
                id="filter-price"
                className="select-control"
                value={priceRangeInput}
                onChange={(e) =>
                  setPriceRangeInput(e.target.value as PriceSegmentKey)
                }
              >
                {PRICE_SEGMENT_OPTIONS.map((seg) => (
                  <option key={seg.key} value={seg.key}>
                    {seg.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="filter-date">
                Ngày khởi hành
              </label>
              <input
                id="filter-date"
                type="date"
                className="input-control"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Tìm kiếm / Lọc
            </button>
          </div>

          {/* Hàng mở rộng bộ lọc chi tiết */}
          <div className="filter-expand-toolbar">
            <div className="quick-filter-pills" aria-label="Lọc nhanh theo miền">
              <span className="quick-filter-caption">Vùng miền:</span>
              <button
                type="button"
                className={`city-chip ${appliedFilters.region === 'all' ? 'active' : ''}`}
                onClick={() => handleQuickRegionSelect('all')}
              >
                Tất cả ({activeTours.length})
              </button>
              {TOUR_REGION_OPTIONS.map((reg) => (
                <button
                  key={reg.key}
                  type="button"
                  className={`city-chip ${appliedFilters.region === reg.key ? 'active' : ''}`}
                  onClick={() => handleQuickRegionSelect(reg.key)}
                >
                  {reg.label} ({regionCounts[reg.key]})
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-ghost-border btn-xs"
              onClick={() => setIsAdvancedOpen((prev) => !prev)}
              aria-expanded={isAdvancedOpen}
            >
              {isAdvancedOpen
                ? '▲ Thu gọn bộ lọc chi tiết'
                : '▼ Mở rộng bộ lọc chi tiết'}
            </button>
          </div>

          {isAdvancedOpen && (
            <div className="advanced-filter-panel">
              <div className="quick-filter-pills" style={{ marginBottom: 12 }}>
                <span className="quick-filter-caption">Phân khúc giá nhanh:</span>
                {PRICE_SEGMENT_OPTIONS.map((seg) => (
                  <button
                    key={seg.key}
                    type="button"
                    className={`city-chip ${appliedFilters.priceRange === seg.key ? 'active' : ''}`}
                    onClick={() => handleQuickPriceSelect(seg.key)}
                  >
                    {seg.shortLabel}
                  </button>
                ))}
              </div>

              <div className="advanced-filter-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="filter-min-price">
                    Giá tối thiểu (VND)
                  </label>
                  <input
                    id="filter-min-price"
                    type="number"
                    min={0}
                    step={500000}
                    className="input-control"
                    placeholder="VD: 2000000"
                    value={minPriceInput}
                    onChange={(e) => {
                      const val = e.target.value
                      setMinPriceInput(val)
                      setAppliedFilters((prev) => ({ ...prev, minPrice: val }))
                    }}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="filter-max-price">
                    Giá tối đa (VND)
                  </label>
                  <input
                    id="filter-max-price"
                    type="number"
                    min={0}
                    step={500000}
                    className="input-control"
                    placeholder="VD: 7000000"
                    value={maxPriceInput}
                    onChange={(e) => {
                      const val = e.target.value
                      setMaxPriceInput(val)
                      setAppliedFilters((prev) => ({ ...prev, maxPrice: val }))
                    }}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="filter-duration">
                    Thời lượng tour
                  </label>
                  <select
                    id="filter-duration"
                    className="select-control"
                    value={durationInput}
                    onChange={(e) => {
                      const val = e.target.value as DurationFilterKey
                      setDurationInput(val)
                      setAppliedFilters((prev) => ({ ...prev, duration: val }))
                    }}
                  >
                    <option value="all">Tất cả thời lượng</option>
                    <option value="short_1_2">Ngắn ngày (1 – 2 ngày)</option>
                    <option value="mid_3">Trung bình (3 ngày)</option>
                    <option value="long_4_plus">Dài ngày (Từ 4 ngày)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="filter-seat-status">
                    Tình trạng chỗ
                  </label>
                  <select
                    id="filter-seat-status"
                    className="select-control"
                    value={seatStatusInput}
                    onChange={(e) => {
                      const val = e.target.value as SeatFilterKey
                      setSeatStatusInput(val)
                      setAppliedFilters((prev) => ({ ...prev, seatStatus: val }))
                    }}
                  >
                    <option value="all">Tất cả tình trạng</option>
                    <option value="available">Còn chỗ đặt ngay</option>
                    <option value="low_seats">Sắp hết chỗ (≤ 8 chỗ)</option>
                    <option value="has_pending">Có chỗ chờ xác nhận</option>
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="filter-sort">
                    Sắp xếp kết quả
                  </label>
                  <select
                    id="filter-sort"
                    className="select-control"
                    value={sortByInput}
                    onChange={(e) => {
                      const val = e.target.value as SortOptionKey
                      setSortByInput(val)
                      setAppliedFilters((prev) => ({ ...prev, sortBy: val }))
                    }}
                  >
                    <option value="default">Mặc định</option>
                    <option value="price_asc">Giá: Thấp → Cao</option>
                    <option value="price_desc">Giá: Cao → Thấp</option>
                    <option value="date_asc">Khởi hành sớm nhất</option>
                    <option value="updated_desc">Mới cập nhật gần nhất</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Tìm kiếm nổi bật (chỉ tour du lịch trong nước) */}
        <section className="featured-search-bar" aria-label="Tìm kiếm nổi bật trong nước">
          <span className="featured-search-label">Tìm kiếm nổi bật:</span>
          <div className="featured-search-chips">
            {[
              { label: 'Tour Tết Trong Nước', region: 'all' as const },
              { label: 'Du Thuyền Hạ Long', destination: 'Quảng Ninh' },
              { label: 'Biển Đảo Phú Quốc', keyword: 'Phú Quốc' },
              { label: 'Săn Mây Tây Bắc', region: 'mien_bac' as const },
              { label: 'Di Sản Miền Trung', region: 'mien_trung' as const },
              { label: 'Sông Nước Miền Tây', region: 'mien_tay' as const },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                className="featured-search-chip"
                onClick={() => handleFeaturedTagClick(item)}
              >
                <span aria-hidden="true">☆</span> {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* Banner Ưu đãi cho khách hàng (5 ưu đãi nội địa tự động trượt mượt) */}
        <section
          className="promo-banners-section"
          aria-label="Ưu đãi dành cho khách hàng"
        >
          <div className="promo-banners-stage">
            <button
              type="button"
              className="promo-edge-btn prev"
              aria-label="Ưu đãi trước"
              onClick={() => {
                setEnableBannerTransition(true)
                setBannerStep(
                  (prev) =>
                    (prev - 1 + PROMO_CAMPAIGNS.length) %
                    PROMO_CAMPAIGNS.length,
                )
              }}
            >
              ‹
            </button>

            <div className="promo-banners-viewport">
              <div
                className={`promo-banners-track ${enableBannerTransition ? 'is-animated' : ''}`}
                style={{ '--banner-step': bannerStep } as CSSProperties}
                onTransitionEnd={() => {
                  if (bannerStep >= PROMO_CAMPAIGNS.length) {
                    setEnableBannerTransition(false)
                    setBannerStep(0)
                  }
                }}
              >
                {bannerSlides.map((banner, idx) => (
                  <div key={`${banner.id}-${idx}`} className="promo-banner-slide">
                    <button
                      type="button"
                      className={`promo-banner-card tone-${banner.accentTone}`}
                      onClick={() => handleSelectCampaignFromBanner(banner.id)}
                    >
                      <img
                        src={banner.bannerImageUrl}
                        alt={banner.bannerTitle}
                        className="promo-banner-bg-img"
                      />
                      <div className="promo-banner-overlay" aria-hidden="true" />
                      <div className="promo-banner-content">
                        <div className="promo-banner-left">
                          <div className="promo-banner-top">
                            <span className="promo-banner-pill">{banner.tag}</span>
                            <span className="promo-banner-scope">
                              Du lịch trong nước
                            </span>
                          </div>
                          <strong className="promo-banner-title">
                            {banner.bannerTitle}
                          </strong>
                          <div className="promo-banner-highlight">
                            {banner.discountBadge}
                          </div>
                          <p className="promo-banner-sub">{banner.bannerSub}</p>
                          <div className="promo-banner-bottom">
                            <span className="promo-banner-gift">
                              ✦ {banner.giftNote}
                            </span>
                            <span className="promo-banner-cta">
                              {banner.bannerCta} →
                            </span>
                          </div>
                        </div>
                        <div className="promo-banner-inset" aria-hidden="true">
                          <img src={banner.bannerInsetImageUrl} alt="" />
                        </div>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="promo-edge-btn next"
              aria-label="Ưu đãi tiếp theo"
              onClick={() => {
                setEnableBannerTransition(true)
                setBannerStep((prev) =>
                  prev >= PROMO_CAMPAIGNS.length ? 1 : prev + 1,
                )
              }}
            >
              ›
            </button>
          </div>

          <div className="promo-banner-dots" role="tablist" aria-label="Chọn banner ưu đãi">
            {PROMO_CAMPAIGNS.map((camp, idx) => (
              <button
                key={camp.id}
                type="button"
                role="tab"
                aria-selected={activeBannerDot === idx}
                aria-label={`Ưu đãi ${idx + 1}: ${camp.tag}`}
                className={`promo-dot-btn ${activeBannerDot === idx ? 'active' : ''}`}
                onClick={() => {
                  setEnableBannerTransition(true)
                  setBannerStep(idx)
                }}
              />
            ))}
          </div>
        </section>

        {/* Danh sách khuyến mãi cho Tour & Các tour đang giảm giá */}
        <section
          id="promo-section"
          className="card promo-showcase-card"
          aria-label="Danh sách khuyến mãi cho Tour"
        >
          <div className="promo-showcase-header">
            <div>
              <div className="promo-showcase-title-row">
                <span className="promo-icon-badge" aria-hidden="true">
                  %
                </span>
                <h2>Danh sách khuyến mãi cho Tour</h2>
              </div>
              <p className="promo-showcase-subtitle">
                Chọn một chương trình để xem ưu đãi và các tour du lịch trong nước đang giảm giá.
              </p>
            </div>
            <button
              type="button"
              className="back-link-btn"
              style={{ margin: 0 }}
              onClick={() => {
                setExpandedAll(true)
                document
                  .getElementById('tour-list-section')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              Xem tất cả tour ưu đãi &gt;
            </button>
          </div>

            <div className="promo-campaign-tabs" role="tablist" aria-label="Chọn chương trình khuyến mãi">
              {PROMO_CAMPAIGNS.map((camp) => (
                <button
                  key={camp.id}
                  type="button"
                  role="tab"
                  aria-selected={camp.id === activeCampaign.id}
                  className={`city-chip ${camp.id === activeCampaign.id ? 'active' : ''}`}
                  onClick={() => setActivePromoId(camp.id)}
                >
                  {camp.tag}
                </button>
              ))}
            </div>

            <div className="promo-ticket-box">
              <div className="promo-ticket-left">
                <span className="status-badge badge-blue">{activeCampaign.tag}</span>
                <h3>{activeCampaign.title}</h3>
                <p>{activeCampaign.description}</p>
              </div>
              <div className="promo-ticket-right">
                <div className="promo-ticket-count">
                  <span>Đang áp dụng</span>
                  <strong>{promoToursForCampaign.length} tour</strong>
                </div>
                <div className="promo-countdown-wrap">
                  <span>Kết thúc sau</span>
                  <div className="promo-countdown-boxes">
                    <div>
                      <strong>{countdownParts.days}</strong>
                      <small>Ngày</small>
                    </div>
                    <span>:</span>
                    <div>
                      <strong>{countdownParts.hours}</strong>
                      <small>Giờ</small>
                    </div>
                    <span>:</span>
                    <div>
                      <strong>{countdownParts.minutes}</strong>
                      <small>Phút</small>
                    </div>
                    <span>:</span>
                    <div>
                      <strong>{countdownParts.seconds}</strong>
                      <small>Giây</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="promo-deals-header">
              <span>TOUR ĐANG ÁP DỤNG</span>
              {onSwitchViewMode && (
                <button
                  type="button"
                  className="back-link-btn"
                  style={{ margin: 0 }}
                  onClick={() => onSwitchViewMode('all-tours')}
                >
                  Xem tất cả {activeTours.length} tour
                </button>
              )}
            </div>

            <div className="promo-deals-grid">
              {promoToursForCampaign.map((tour) => {
                const tourRegion = inferTourRegion(tour.diemDen, tour.khuVuc)
                return (
                  <article key={tour.id} className="card promo-deal-card">
                    <TourThumbnail
                      theme={tour.thumbnailTheme}
                      title={tour.tenTour}
                      imageUrl={tour.anhBiaUrl}
                      tagLabel={`${tour.diemDen} · ${TOUR_REGION_LABELS[tourRegion]}`}
                      topBadge={`Giá sốc · Còn ${tour.suatUuDai ?? tour.soChoConLai} suất ưu đãi`}
                      onQuickView={() => setQuickViewTour(tour)}
                    />
                    <div className="promo-deal-body">
                      <h3 className="promo-deal-title">{tour.tenTour}</h3>
                      <div className="promo-deal-meta">
                        {tour.maTour && <span>Mã: {tour.maTour}</span>}
                        <span>
                          {tour.ngayKhoiHanh} · {tour.soNgay}N{Math.max(1, tour.soNgay - 1)}Đ
                        </span>
                        <span>
                          Khởi hành: {tour.diemKhoiHanh ?? 'TP. Hồ Chí Minh'} · Còn{' '}
                          <strong style={{ color: '#b91c1c' }}>{tour.soChoConLai} chỗ</strong>
                        </span>
                      </div>
                      <div className="promo-deal-footer">
                        <div>
                          {tour.giaGoc && (
                            <div className="tour-price-old">
                              Giá từ: {formatCurrencyVND(tour.giaGoc)}
                            </div>
                          )}
                          <div className="promo-deal-price">
                            {formatCurrencyVND(tour.gia)}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onSelectTour(tour.id)}
                        >
                          Đặt ngay
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

        <div
          id="tour-list-section"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <h2 className="section-title">
            {showAllTours || filteredTours.length <= INITIAL_VISIBLE_COUNT
              ? `Danh sách tất cả tour (${filteredTours.length} tour)`
              : `Danh sách tour nổi bật (${visibleTours.length}/${filteredTours.length} tour)`}
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              className="back-link-btn"
              style={{ margin: 0 }}
              onClick={handleReset}
            >
              Xóa bộ lọc ({filteredTours.length} kết quả)
            </button>
          )}
        </div>

        {visibleTours.length === 0 ? (
          <div className="card empty-state-box">
            <p style={{ marginBottom: 12 }}>
              Không tìm thấy tour phù hợp với điều kiện lọc hiện tại.
            </p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleReset}
            >
              Xem tất cả tour
            </button>
          </div>
        ) : (
          <div className="tours-grid">
            {visibleTours.map((tour) => {
              const pendingSeats = pendingSeatsByTour[tour.id] ?? 0
              const waitlistSeats = waitlistSeatsByTour[tour.id] ?? 0
              const tourRegion = inferTourRegion(tour.diemDen, tour.khuVuc)
              return (
                <article key={tour.id} className="card tour-card">
                  <TourThumbnail
                    theme={tour.thumbnailTheme}
                    title={tour.tenTour}
                    imageUrl={tour.anhBiaUrl}
                    tagLabel={`${tour.diemDen} · ${TOUR_REGION_LABELS[tourRegion]}`}
                    onQuickView={() => setQuickViewTour(tour)}
                  />
                  <div className="tour-card-body">
                    <h3 className="tour-card-title">{tour.tenTour}</h3>
                    <div className="tour-card-meta">
                      {tour.diemDen} ({TOUR_REGION_LABELS[tourRegion]}) ·{' '}
                      {tour.soNgay} ngày · Khởi hành {tour.ngayKhoiHanh}
                    </div>
                    <div className="tour-card-updated">
                      Cập nhật gần nhất: {tour.ngayCapNhatGanNhat}
                    </div>
                    <div className="tour-card-price-row">
                      {tour.giaGoc && tour.giaGoc > tour.gia && (
                        <span className="tour-price-old">
                          {formatCurrencyVND(tour.giaGoc)}
                        </span>
                      )}
                      <div className="tour-card-price">
                        {formatCurrencyVND(tour.gia)} / người
                      </div>
                    </div>
                    <div className="tour-card-footer">
                      <div className="tour-seats-col">
                        <span className="tour-seats">
                          {tour.soChoConLai > 0
                            ? `Còn ${tour.soChoConLai} chỗ`
                            : 'Hết chỗ'}
                        </span>
                        {pendingSeats > 0 && (
                          <span className="tour-seats-pending">
                            Chờ xác nhận: {pendingSeats} chỗ
                          </span>
                        )}
                        {waitlistSeats > 0 && (
                          <span
                            className="tour-seats-pending"
                            style={{ color: '#6d28d9' }}
                          >
                            Danh sách chờ: {waitlistSeats} chỗ
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost-border btn-sm"
                          onClick={() => setQuickViewTour(tour)}
                        >
                          Xem nhanh
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onSelectTour(tour.id)}
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {filteredTours.length > INITIAL_VISIBLE_COUNT && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginTop: 22,
            }}
          >
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                if (showAllTours) {
                  setExpandedAll(false)
                  if (isShowingAllTours) {
                    onSwitchViewMode?.('home')
                  }
                  document
                    .getElementById('tour-list-section')
                    ?.scrollIntoView({ behavior: 'smooth' })
                } else {
                  setExpandedAll(true)
                }
              }}
            >
              {showAllTours
                ? '▲ Thu gọn'
                : `Xem tất cả tour (${filteredTours.length})`}
            </button>
          </div>
        )}

        {/* Phần Về chúng tôi (Du lịch nội địa THALASSA) */}
        <section
          id="about-thalassa"
          className="card about-section-card"
          aria-label="Về chúng tôi — Công ty Du lịch Nội địa THALASSA"
        >
          <div className="about-section-grid">
            <div className="about-left">
              <div className="about-eyebrow">VỀ CHÚNG TÔI</div>
              <div className="about-company-sub">
                Công ty Du lịch Nội địa THALASSA
              </div>
              <h2 className="about-heading">
                NÂNG TẦM HÀNH TRÌNH KHÁM PHÁ VIỆT NAM
              </h2>
              <p className="about-desc">
                THALASSA chuyên tổ chức các tour du lịch trong nước trọn gói từ
                Bắc chí Nam, kiến tạo những hành trình an toàn, minh bạch và
                giàu bản sắc văn hóa địa phương cho từng gia đình, nhóm bạn và
                doanh nghiệp Việt.
              </p>
              <ul className="about-checklist">
                <li>✓ Tour trọn gói 3 miền Bắc – Trung – Nam & Miền Tây</li>
                <li>✓ Vé máy bay, khách sạn & du thuyền nội địa chuẩn sao</li>
                <li>✓ Du lịch nghỉ dưỡng, khám phá & team building</li>
                <li>✓ Hỗ trợ tư vấn lịch trình & chăm sóc 24/7</li>
              </ul>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setExpandedAll(true)
                  document
                    .getElementById('tour-list-section')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                Tìm hiểu & Khám phá Tour &gt;
              </button>
            </div>

            <div className="about-right">
              <div className="about-brand-wrap">
                <img
                  src={thalassaLogoNavy}
                  alt="THALASSA"
                  className="about-brand-logo"
                />
                <span className="about-brand-tagline">
                  HÀNH TRÌNH VIỆT · GIÁ TRỊ THẬT
                </span>
              </div>
              <div className="about-stats-grid">
                <div className="about-stat-card primary">
                  <strong>15+</strong>
                  <span>Năm kinh nghiệm nội địa</span>
                </div>
                <div className="about-stat-card">
                  <strong>250K+</strong>
                  <span>Lượt khách phục vụ</span>
                </div>
                <div className="about-stat-card">
                  <strong>34</strong>
                  <span>Tỉnh thành Việt Nam</span>
                </div>
                <div className="about-stat-card">
                  <strong>100%</strong>
                  <span>Tour trong nước chọn lọc</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {quickViewTour && (
        <TourQuickViewModal
          tour={quickViewTour}
          onClose={() => setQuickViewTour(null)}
          onSelectTour={onSelectTour}
        />
      )}
    </main>
  )
}
