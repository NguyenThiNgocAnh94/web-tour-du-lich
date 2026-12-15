import { useState } from 'react'
import { TourThumbnail } from '../components/TourThumbnail'
import type { Tour, UserProfile } from '../types/tour'
import { formatCurrencyVND } from '../utils/format'

interface TourDetailPageProps {
  tour: Tour
  currentUser: UserProfile | null
  onBack: () => void
  onRequireLogin: () => void
  onSubmitBooking: (payload: {
    tourId: string
    ngayKhoiHanh: string
    soKhach: number
    hoTen: string
    soDienThoai: string
    email: string
    diaChi: string
  }) => void
}

export function TourDetailPage({
  tour,
  currentUser,
  onBack,
  onRequireLogin,
  onSubmitBooking,
}: TourDetailPageProps) {
  const [selectedDate, setSelectedDate] = useState(
    tour.ngayKhoiHanhList[0] ?? tour.ngayKhoiHanh,
  )
  const [passengerCount, setPassengerCount] = useState(1)
  const [hoTen, setHoTen] = useState(currentUser?.hoTen ?? '')
  const [soDienThoai, setSoDienThoai] = useState(currentUser?.soDienThoai ?? '')
  const [email, setEmail] = useState(currentUser?.email ?? '')
  const [diaChi, setDiaChi] = useState(currentUser?.diaChi ?? '')
  const [errorMsg, setErrorMsg] = useState('')

  const safePassengers = Math.max(1, passengerCount)
  const totalAmount = tour.gia * safePassengers

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (!currentUser) {
      onRequireLogin()
      return
    }

    if (!selectedDate) {
      setErrorMsg('Vui lòng chọn ngày khởi hành.')
      return
    }

    if (safePassengers > tour.soChoConLai) {
      setErrorMsg(
        `Số hành khách (${safePassengers}) vượt quá số chỗ còn lại (${tour.soChoConLai} chỗ).`,
      )
      return
    }

    onSubmitBooking({
      tourId: tour.id,
      ngayKhoiHanh: selectedDate,
      soKhach: safePassengers,
      hoTen: hoTen.trim(),
      soDienThoai: soDienThoai.trim(),
      email: email.trim(),
      diaChi: diaChi.trim(),
    })
  }

  return (
    <main className="page-main">
      <div className="container">
        <button type="button" className="back-link-btn" onClick={onBack}>
          ← Quay lại danh sách tour
        </button>

        <div className="detail-layout">
          {/* Cột trái: Ảnh, thông tin chung và lịch trình */}
          <div>
            <TourThumbnail
              theme={tour.thumbnailTheme}
              title={tour.tenTour}
              large
            />

            <h1 className="detail-title">{tour.tenTour}</h1>
            <div className="detail-meta">
              {tour.diemDen} · {tour.soNgay} ngày ·{' '}
              {tour.soChoConLai > 0
                ? `Còn ${tour.soChoConLai} chỗ`
                : 'Hết chỗ'}
            </div>
            <p className="detail-desc">{tour.moTa}</p>

            <section className="card itinerary-card" aria-label="Lịch trình tour">
              <h3>Lịch trình</h3>
              <div className="itinerary-list">
                {tour.lichTrinh.map((item) => (
                  <div key={item.day} className="itinerary-item">
                    <div className="itinerary-day-title">
                      Ngày {item.day}: {item.title}
                    </div>
                    <div className="itinerary-day-desc">{item.description}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Cột phải: Form Đặt tour theo đúng mẫu trang 2 */}
          <aside className="card booking-card" aria-label="Biểu mẫu đặt tour">
            <h2>Đặt tour</h2>

            <form className="booking-form" onSubmit={handleSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="book-date">
                  Ngày khởi hành
                </label>
                <select
                  id="book-date"
                  className="select-control"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                >
                  <option value="">Chọn ngày</option>
                  {tour.ngayKhoiHanhList.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="book-passengers">
                  Số hành khách
                </label>
                <input
                  id="book-passengers"
                  type="number"
                  min={1}
                  max={Math.max(1, tour.soChoConLai)}
                  required
                  className="input-control"
                  value={passengerCount}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10)
                    setPassengerCount(Number.isNaN(parsed) ? 1 : Math.max(1, parsed))
                  }}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="book-name">
                  Họ và tên
                </label>
                <input
                  id="book-name"
                  type="text"
                  required
                  className="input-control"
                  placeholder="Nhập họ và tên"
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="book-phone">
                  Số điện thoại
                </label>
                <input
                  id="book-phone"
                  type="tel"
                  required
                  className="input-control"
                  placeholder="Nhập số điện thoại"
                  value={soDienThoai}
                  onChange={(e) => setSoDienThoai(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="book-email">
                  Email
                </label>
                <input
                  id="book-email"
                  type="email"
                  required
                  className="input-control"
                  placeholder="email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="book-address">
                  Địa chỉ liên hệ
                </label>
                <input
                  id="book-address"
                  type="text"
                  required
                  className="input-control"
                  placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
                  value={diaChi}
                  onChange={(e) => setDiaChi(e.target.value)}
                />
              </div>

              {errorMsg && (
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 8,
                    background: '#fee2e2',
                    color: '#b91c1c',
                    fontSize: 13,
                  }}
                >
                  {errorMsg}
                </div>
              )}

              <div className="booking-total-row">
                <span className="booking-total-label">Tổng tiền</span>
                <span className="booking-total-value">
                  {formatCurrencyVND(totalAmount)}
                </span>
              </div>

              <div className="booking-actions">
                <button
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={tour.soChoConLai <= 0}
                >
                  {tour.soChoConLai > 0 ? 'Gửi đơn đặt tour' : 'Tour đã hết chỗ'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-full"
                  onClick={onBack}
                >
                  Hủy
                </button>
              </div>
            </form>
          </aside>
        </div>
      </div>
    </main>
  )
}
