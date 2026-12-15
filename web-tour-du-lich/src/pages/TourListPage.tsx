import { useMemo, useState } from 'react'
import type { Tour } from '../types/tour'
import { ddmmyyyyToIso, formatCurrencyVND } from '../utils/format'
import { TourThumbnail } from '../components/TourThumbnail'

interface TourListPageProps {
  tours: Tour[]
  onSelectTour: (tourId: string) => void
}

const PAGE_SIZE = 3

export function TourListPage({ tours, onSelectTour }: TourListPageProps) {
  const [keywordInput, setKeywordInput] = useState('')
  const [destinationInput, setDestinationInput] = useState('all')
  const [priceRangeInput, setPriceRangeInput] = useState('all')
  const [dateInput, setDateInput] = useState('')

  const [appliedFilters, setAppliedFilters] = useState({
    keyword: '',
    destination: 'all',
    priceRange: 'all',
    dateIso: '',
  })

  const [currentPage, setCurrentPage] = useState(1)

  const activeTours = useMemo(
    () => tours.filter((t) => !t.daXoaMem),
    [tours],
  )

  const destinations = useMemo(() => {
    const unique = Array.from(new Set(activeTours.map((t) => t.diemDen)))
    return unique.sort((a, b) => a.localeCompare(b, 'vi'))
  }, [activeTours])

  const filteredTours = useMemo(() => {
    const kw = appliedFilters.keyword.trim().toLowerCase()

    return activeTours.filter((tour) => {
      if (kw) {
        const matchText =
          tour.tenTour.toLowerCase().includes(kw) ||
          tour.diemDen.toLowerCase().includes(kw)
        if (!matchText) return false
      }

      if (
        appliedFilters.destination !== 'all' &&
        tour.diemDen !== appliedFilters.destination
      ) {
        return false
      }

      if (appliedFilters.priceRange === 'under_3m' && tour.gia >= 3000000) {
        return false
      }
      if (
        appliedFilters.priceRange === '3m_5m' &&
        (tour.gia < 3000000 || tour.gia > 5000000)
      ) {
        return false
      }
      if (appliedFilters.priceRange === 'over_5m' && tour.gia <= 5000000) {
        return false
      }

      if (appliedFilters.dateIso) {
        const matchDate = tour.ngayKhoiHanhList.some(
          (d) => ddmmyyyyToIso(d) === appliedFilters.dateIso,
        )
        if (!matchDate) return false
      }

      return true
    })
  }, [activeTours, appliedFilters])

  const totalPages = Math.max(1, Math.ceil(filteredTours.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)

  const pagedTours = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredTours.slice(start, start + PAGE_SIZE)
  }, [filteredTours, safePage])

  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault()
    setAppliedFilters({
      keyword: keywordInput,
      destination: destinationInput,
      priceRange: priceRangeInput,
      dateIso: dateInput,
    })
    setCurrentPage(1)
  }

  const handleReset = () => {
    setKeywordInput('')
    setDestinationInput('all')
    setPriceRangeInput('all')
    setDateInput('')
    setAppliedFilters({
      keyword: '',
      destination: 'all',
      priceRange: 'all',
      dateIso: '',
    })
    setCurrentPage(1)
  }

  return (
    <main className="page-main">
      <div className="container">
        <h1 className="page-title">Tìm tour du lịch</h1>

        {/* Thanh tìm kiếm & lọc theo đúng mẫu trang 1 */}
        <form
          className="card filter-bar-card"
          onSubmit={handleApplyFilter}
          aria-label="Bộ lọc tìm kiếm tour"
        >
          <div className="filter-bar-grid">
            <div className="field-group">
              <label className="field-label" htmlFor="filter-keyword">
                Từ khóa
              </label>
              <input
                id="filter-keyword"
                type="text"
                className="input-control"
                placeholder="Tên tour, điểm đến"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="filter-destination">
                Điểm đến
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
                Mức giá
              </label>
              <select
                id="filter-price"
                className="select-control"
                value={priceRangeInput}
                onChange={(e) => setPriceRangeInput(e.target.value)}
              >
                <option value="all">Tất cả</option>
                <option value="under_3m">Dưới 3.000.000 đ</option>
                <option value="3m_5m">3.000.000 đ – 5.000.000 đ</option>
                <option value="over_5m">Trên 5.000.000 đ</option>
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
        </form>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <h2 className="section-title">Danh sách tour</h2>
          {(appliedFilters.keyword ||
            appliedFilters.destination !== 'all' ||
            appliedFilters.priceRange !== 'all' ||
            appliedFilters.dateIso) && (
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

        {pagedTours.length === 0 ? (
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
            {pagedTours.map((tour) => (
              <article key={tour.id} className="card tour-card">
                <TourThumbnail theme={tour.thumbnailTheme} title={tour.tenTour} />
                <div className="tour-card-body">
                  <h3 className="tour-card-title">{tour.tenTour}</h3>
                  <div className="tour-card-meta">
                    {tour.diemDen} · {tour.soNgay} ngày · Khởi hành{' '}
                    {tour.ngayKhoiHanh}
                  </div>
                  <div className="tour-card-price">
                    {formatCurrencyVND(tour.gia)} / người
                  </div>
                  <div className="tour-card-footer">
                    <span className="tour-seats">
                      {tour.soChoConLai > 0
                        ? `Còn ${tour.soChoConLai} chỗ`
                        : 'Hết chỗ'}
                    </span>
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
            ))}
          </div>
        )}

        {/* Phân trang: Trước · 1 · 2 · 3 · Sau */}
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
      </div>
    </main>
  )
}
