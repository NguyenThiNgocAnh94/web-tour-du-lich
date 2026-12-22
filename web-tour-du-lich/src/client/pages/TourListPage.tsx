import { useMemo, useState } from 'react'
import { TourThumbnail } from '../../shared/components/TourThumbnail'
import {
  DESTINATION_CITY_DIRECTORY,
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

const PAGE_SIZE = 3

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

  const [currentPage, setCurrentPage] = useState(1)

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

  const cityDirectoryItems = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of activeTours) {
      counts.set(t.diemDen, (counts.get(t.diemDen) ?? 0) + 1)
    }
    return destinations.map((city) => ({
      city,
      count: counts.get(city) ?? 0,
    }))
  }, [activeTours, destinations])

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
  const totalPages = Math.max(1, Math.ceil(filteredTours.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)

  const visibleTours = useMemo(() => {
    if (isShowingAllTours) return filteredTours
    const start = (safePage - 1) * PAGE_SIZE
    return filteredTours.slice(start, start + PAGE_SIZE)
  }, [filteredTours, isShowingAllTours, safePage])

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
    setCurrentPage(1)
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
    setCurrentPage(1)
  }

  const handleQuickRegionSelect = (region: 'all' | TourRegion) => {
    setRegionInput(region)
    setDestinationInput('all')
    setAppliedFilters((prev) => ({
      ...prev,
      region,
      destination: 'all',
    }))
    setCurrentPage(1)
  }

  const handleQuickCitySelect = (city: string) => {
    setDestinationInput(city)
    setAppliedFilters((prev) => ({
      ...prev,
      destination: city,
    }))
    setCurrentPage(1)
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
    setCurrentPage(1)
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
          {onSwitchViewMode && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                onSwitchViewMode(isShowingAllTours ? 'home' : 'all-tours')
              }
            >
              {isShowingAllTours
                ? 'Xem dạng phân trang (3/trang)'
                : `Xem tất cả tour đang mở (${activeTours.length})`}
            </button>
          )}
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
                      setCurrentPage(1)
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
                      setCurrentPage(1)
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
                      setCurrentPage(1)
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
                      setCurrentPage(1)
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
                      setCurrentPage(1)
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

        {/* Danh mục danh sách điểm đến / thành phố */}
        <section className="card city-directory-card" aria-label="Danh mục điểm đến thành phố">
          <div className="city-directory-header">
            <strong>Danh mục điểm đến · Thành phố</strong>
            <span>{activeTours.length} tour đang mở bán</span>
          </div>
          <div className="city-chips-row">
            <button
              type="button"
              className={`city-chip ${appliedFilters.destination === 'all' ? 'active' : ''}`}
              onClick={() => handleQuickCitySelect('all')}
            >
              Tất cả ({activeTours.length})
            </button>
            {cityDirectoryItems.map((item) => (
              <button
                key={item.city}
                type="button"
                className={`city-chip ${appliedFilters.destination === item.city ? 'active' : ''}`}
                onClick={() => handleQuickCitySelect(item.city)}
              >
                {item.city} ({item.count})
              </button>
            ))}
          </div>
        </section>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <h2 className="section-title">
            {isShowingAllTours
              ? `Danh sách tất cả tour (${filteredTours.length} tour)`
              : 'Danh sách tour'}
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
              const tourRegion = inferTourRegion(tour.diemDen, tour.khuVuc)
              return (
                <article key={tour.id} className="card tour-card">
                  <TourThumbnail
                    theme={tour.thumbnailTheme}
                    title={tour.tenTour}
                    imageUrl={tour.anhBiaUrl}
                    tagLabel={`${tour.diemDen} · ${TOUR_REGION_LABELS[tourRegion]}`}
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
                    <div className="tour-card-price">
                      {formatCurrencyVND(tour.gia)} / người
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
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onSelectTour(tour.id)}
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {/* Phân trang: Trước · 1 · 2 · 3 · Sau (hiển thị khi ở chế độ Trang chủ phân trang) */}
        {!isShowingAllTours && (
          <nav className="pagination-bar" aria-label="Phân trang danh sách tour">
            <span>Phân trang:</span>
            <button
              type="button"
              className="page-btn"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Trước
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={`page-btn ${safePage === pageNum ? 'active' : ''}`}
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </button>
              ),
            )}
            <button
              type="button"
              className="page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Sau
            </button>
          </nav>
        )}
      </div>
    </main>
  )
}
