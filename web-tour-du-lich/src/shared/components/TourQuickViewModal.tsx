import { useState } from 'react'
import { TOUR_REGION_LABELS, type Tour } from '../types/tour'
import { inferTourRegion } from '../data/mockData'
import { formatCurrencyVND } from '../utils/format'

interface TourQuickViewModalProps {
  tour: Tour
  onClose: () => void
  onSelectTour?: (tourId: string) => void
}

export function TourQuickViewModal({
  tour,
  onClose,
  onSelectTour,
}: TourQuickViewModalProps) {
  const images = Array.from(
    new Set(
      [tour.anhBiaUrl, ...(tour.anhBoSuuTap ?? [])].filter(
        (src): src is string => Boolean(src && src.trim()),
      ),
    ),
  )

  const [activeIdx, setActiveIdx] = useState(0)
  const safeIdx = images.length > 0 ? activeIdx % images.length : 0
  const currentImg = images[safeIdx]
  const regionLabel = TOUR_REGION_LABELS[inferTourRegion(tour.diemDen, tour.khuVuc)]

  const handlePrev = () => {
    if (images.length <= 1) return
    setActiveIdx((prev) => (prev - 1 + images.length) % images.length)
  }

  const handleNext = () => {
    if (images.length <= 1) return
    setActiveIdx((prev) => (prev + 1) % images.length)
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem nhanh hình ảnh tour ${tour.tenTour}`}
      onClick={onClose}
    >
      <div
        className="card quick-view-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="quick-view-header">
          <div>
            <span className="status-badge badge-blue">
              {tour.maTour ? `${tour.maTour} · ` : ''}
              {tour.diemDen} · {regionLabel}
            </span>
            <h2 className="quick-view-title">{tour.tenTour}</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost-border btn-xs"
            onClick={onClose}
            aria-label="Đóng xem nhanh"
          >
            ✕ Đóng
          </button>
        </div>

        <div className="quick-view-gallery">
          <div className="quick-view-stage">
            {currentImg ? (
              <img
                src={currentImg}
                alt={`${tour.tenTour} — Ảnh ${safeIdx + 1}`}
                className="quick-view-main-img"
              />
            ) : (
              <div className="quick-view-empty">Chưa có hình ảnh bổ sung</div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="quick-view-nav prev"
                  onClick={handlePrev}
                  aria-label="Ảnh trước"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="quick-view-nav next"
                  onClick={handleNext}
                  aria-label="Ảnh tiếp theo"
                >
                  ›
                </button>
                <span className="quick-view-counter">
                  {safeIdx + 1} / {images.length} ảnh
                </span>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="quick-view-thumbs" role="list" aria-label="Thư viện ảnh tour">
              {images.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  className={`quick-view-thumb-btn ${idx === safeIdx ? 'active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Xem ảnh ${idx + 1}`}
                >
                  <img src={src} alt={`${tour.tenTour} — Thumbnail ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="quick-view-info">
          <div className="quick-view-meta-row">
            <span>
              <strong>Khởi hành:</strong> {tour.diemKhoiHanh ?? 'TP. Hồ Chí Minh'} →{' '}
              {tour.diemDen}
            </span>
            <span>
              <strong>Ngày đi:</strong> {tour.ngayKhoiHanh} ({tour.soNgay} ngày)
            </span>
            <span>
              <strong>Chỗ còn lại:</strong> {tour.soChoConLai}/{tour.soChoToiDa} chỗ
            </span>
          </div>
          <p className="quick-view-desc">{tour.moTa}</p>

          <div className="quick-view-footer">
            <div className="quick-view-price-box">
              {tour.giaGoc && tour.giaGoc > tour.gia && (
                <span className="tour-price-old">
                  Giá gốc: {formatCurrencyVND(tour.giaGoc)}
                </span>
              )}
              <strong className="quick-view-price">
                {formatCurrencyVND(tour.gia)} / khách
              </strong>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onClose}
              >
                Đóng
              </button>
              {onSelectTour && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    onClose()
                    onSelectTour(tour.id)
                  }}
                >
                  Xem chi tiết & Đặt tour
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
