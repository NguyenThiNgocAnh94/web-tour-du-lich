import { useState } from 'react'
import {
  isOrderReadyForForfeiture,
} from '../../shared/lib/waitlistEngine'
import {
  ORDER_FLOW_STEPS,
  ORDER_STATUS_META,
  isTerminalOrderStatus,
  type BookingOrder,
  type OrderStatus,
  type Tour,
} from '../../shared/types/tour'
import {
  ddmmyyyyToIso,
  formatCurrencyVND,
  getTodayDdmmyyyy,
  isoToDdmmyyyy,
} from '../../shared/utils/format'

export interface AdminOrderUpdatePayload {
  orderId: string
  tourId: string
  ngayKhoiHanh: string
  soKhach: number
  khachHang: string
  soDienThoai: string
  email: string
  diaChi: string
  ghiChu: string
}

export interface AdminAddPaymentPayload {
  orderId: string
  loai: 'dat_coc' | 'thanh_toan'
  soTien: number
  ngayNhan: string
  ghiChu: string
}

interface AdminOrderDetailModalProps {
  order: BookingOrder
  tours: Tour[]
  onClose: () => void
  onUpdateOrder: (payload: AdminOrderUpdatePayload) => boolean | Promise<boolean>
  onTransitionOrder: (
    orderId: string,
    nextStatus: OrderStatus,
    payment?: {
      loai: 'dat_coc' | 'thanh_toan'
      soTien: number
      ngayNhan: string
      ghiChu: string
    },
    lyDo?: string,
  ) => void
  onAddPayment: (payload: AdminAddPaymentPayload) => void
}

export function AdminOrderDetailModal({
  order,
  tours,
  onClose,
  onUpdateOrder,
  onTransitionOrder,
  onAddPayment,
}: AdminOrderDetailModalProps) {
  const isTerminal = isTerminalOrderStatus(order.trangThai)
  const isWaitlist = order.trangThai === 'danh_sach_cho'
  const needsForfeitCheck = isOrderReadyForForfeiture(order)

  // Form điều chỉnh thông tin đặt tour
  const [selectedTourId, setSelectedTourId] = useState(order.tourId)
  const [ngayKhoiHanh, setNgayKhoiHanh] = useState(order.ngayKhoiHanh)
  const [soKhach, setSoKhach] = useState(order.soKhach)
  const [khachHang, setKhachHang] = useState(order.khachHang)
  const [soDienThoai, setSoDienThoai] = useState(order.soDienThoai)
  const [email, setEmail] = useState(order.email)
  const [diaChi, setDiaChi] = useState(order.diaChi)
  const [ghiChu, setGhiChu] = useState(order.ghiChu ?? '')
  const [editError, setEditError] = useState('')

  // Form chuyển trạng thái
  const [statusReason, setStatusReason] = useState('')

  // Form ghi nhận thêm khoản thu thủ công
  const daThu = order.thanhToanList.reduce((sum, p) => sum + p.soTien, 0)
  const conLai = Math.max(0, order.tongTien - daThu)
  const paidPercent =
    order.tongTien > 0
      ? Math.min(100, Math.round((daThu / order.tongTien) * 100))
      : 0

  const [payType, setPayType] = useState<'dat_coc' | 'thanh_toan'>(
    order.trangThai === 'da_xac_nhan' ? 'dat_coc' : 'thanh_toan',
  )
  const [payAmount, setPayAmount] = useState(
    String(
      conLai > 0
        ? order.trangThai === 'da_xac_nhan'
          ? Math.round(order.tongTien * 0.3)
          : conLai
        : 0,
    ),
  )
  const [payDateIso, setPayDateIso] = useState(
    ddmmyyyyToIso(getTodayDdmmyyyy()),
  )
  const [payNote, setPayNote] = useState('')

  const availableTours = tours.filter(
    (t) => !t.daXoaMem || t.id === order.tourId,
  )
  const activeTour =
    availableTours.find((t) => t.id === selectedTourId) ?? availableTours[0]

  const maxAllowedPassengers = activeTour
    ? activeTour.id === order.tourId && !isTerminal && !isWaitlist
      ? activeTour.soChoConLai + order.soKhach
      : isWaitlist
        ? activeTour.soChoToiDa
        : activeTour.soChoConLai
    : order.soKhach

  const unitPricePreview =
    activeTour && activeTour.id !== order.tourId
      ? activeTour.gia
      : order.donGiaLucDat
  const previewTotal = unitPricePreview * Math.max(1, soKhach)

  const departureOptions = activeTour
    ? Array.from(new Set([order.ngayKhoiHanh, ...activeTour.ngayKhoiHanhList]))
    : [order.ngayKhoiHanh]

  const handleTourChange = (nextTourId: string) => {
    setSelectedTourId(nextTourId)
    const nextTour = availableTours.find((t) => t.id === nextTourId)
    if (nextTour) {
      setNgayKhoiHanh(nextTour.ngayKhoiHanhList[0] ?? nextTour.ngayKhoiHanh)
    }
    setEditError('')
  }

  const handleSaveAdjustments = async (e: React.FormEvent) => {
    e.preventDefault()
    setEditError('')

    const safePassengers = Math.max(1, soKhach)
    if (!isTerminal && safePassengers > maxAllowedPassengers) {
      setEditError(
        `Số hành khách (${safePassengers}) vượt quá số chỗ khả dụng (${maxAllowedPassengers} chỗ).`,
      )
      return
    }

    const ok = await onUpdateOrder({
      orderId: order.id,
      tourId: selectedTourId,
      ngayKhoiHanh: ngayKhoiHanh.trim(),
      soKhach: safePassengers,
      khachHang: khachHang.trim(),
      soDienThoai: soDienThoai.trim(),
      email: email.trim(),
      diaChi: diaChi.trim(),
      ghiChu: ghiChu.trim(),
    })

    if (ok) {
      setEditError('')
    }
  }

  const handleQuickPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = Number.parseInt(payAmount, 10)
    if (Number.isNaN(amount) || amount <= 0) return

    const ngayNhan = isoToDdmmyyyy(payDateIso) || getTodayDdmmyyyy()
    const noteText =
      payNote.trim() ||
      (payType === 'dat_coc'
        ? 'Ghi nhận đặt cọc bổ sung'
        : 'Ghi nhận thanh toán thủ công')

    // Nếu đang ở Đã xác nhận -> Đặt cọc, tự chuyển tiến bước cho đúng quy trình
    if (order.trangThai === 'da_xac_nhan' && payType === 'dat_coc') {
      onTransitionOrder(
        order.id,
        'da_dat_coc',
        {
          loai: 'dat_coc',
          soTien: amount,
          ngayNhan,
          ghiChu: noteText,
        },
        statusReason.trim() || `Ghi nhận đặt cọc ${formatCurrencyVND(amount)}`,
      )
      setStatusReason('')
      setPayNote('')
      return
    }

    if (order.trangThai === 'da_dat_coc' && payType === 'thanh_toan') {
      onTransitionOrder(
        order.id,
        'da_thanh_toan',
        {
          loai: 'thanh_toan',
          soTien: amount,
          ngayNhan,
          ghiChu: noteText,
        },
        statusReason.trim() || `Ghi nhận thanh toán ${formatCurrencyVND(amount)}`,
      )
      setStatusReason('')
      setPayNote('')
      return
    }

    onAddPayment({
      orderId: order.id,
      loai: payType,
      soTien: amount,
      ngayNhan,
      ghiChu: noteText,
    })
    setPayNote('')
  }

  const statusMeta = ORDER_STATUS_META[order.trangThai]
  const currentStepIdx = ORDER_FLOW_STEPS.indexOf(order.trangThai)
  const historyList = order.lichSuTrangThai ?? []

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Chi tiết và điều chỉnh đơn ${order.maDon}`}>
      <div className="modal-panel modal-panel-xl">
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="modal-title">Chi tiết & Điều chỉnh đơn {order.maDon}</h2>
              <span className={`status-badge ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
              Ngày tạo đơn: {order.ngayDat} · Cập nhật gần nhất:{' '}
              {order.ngayCapNhatGanNhat ?? order.ngayDat} · Đơn giá lưu lúc đặt:{' '}
              {formatCurrencyVND(order.donGiaLucDat)} / khách
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ×
          </button>
        </div>

        {/* Thanh tiến trình vòng đời đơn */}
        <div className="order-stepper" aria-label="Tiến trình trạng thái đơn">
          {ORDER_FLOW_STEPS.map((step, index) => {
            const isAborted =
              order.trangThai === 'da_huy' || order.trangThai === 'mat_coc'
            const isDone = !isAborted && !isWaitlist && currentStepIdx > index
            const isCurrent = !isAborted && !isWaitlist && currentStepIdx === index
            return (
              <div
                key={step}
                className={`order-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''} ${isAborted ? 'cancelled' : ''}`}
              >
                <span className="order-step-dot">{isDone ? '✓' : index + 1}</span>
                <span className="order-step-label">
                  {ORDER_STATUS_META[step].label}
                </span>
              </div>
            )
          })}
        </div>

        <div className="admin-order-modal-grid">
          {/* Cột trái: Điều chỉnh thông tin đặt tour & khách hàng */}
          <form className="admin-modal-section" onSubmit={handleSaveAdjustments}>
            <h3 className="admin-modal-subtitle">1. Điều chỉnh thông tin đặt tour</h3>

            {isTerminal && (
              <div className="admin-inline-note">
                Đơn đã ở trạng thái cuối ({statusMeta.label}), không thể đổi tour
                hoặc số lượng khách; chỉ cho phép cập nhật ghi chú và thông tin liên
                hệ.
              </div>
            )}

            <div className="booking-form">
              <div className="field-group">
                <label className="field-label" htmlFor="adj-tour">
                  Tour du lịch
                </label>
                <select
                  id="adj-tour"
                  className="select-control"
                  disabled={isTerminal}
                  value={selectedTourId}
                  onChange={(e) => handleTourChange(e.target.value)}
                >
                  {availableTours.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.tenTour} ({formatCurrencyVND(t.gia)} · Còn{' '}
                      {t.id === order.tourId && order.trangThai !== 'da_huy'
                        ? t.soChoConLai + order.soKhach
                        : t.soChoConLai}{' '}
                      chỗ)
                    </option>
                  ))}
                </select>
              </div>

              <div className="profile-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="adj-date">
                    Ngày khởi hành
                  </label>
                  <select
                    id="adj-date"
                    className="select-control"
                    disabled={isTerminal}
                    value={ngayKhoiHanh}
                    onChange={(e) => setNgayKhoiHanh(e.target.value)}
                  >
                    {departureOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="adj-passengers">
                    Số hành khách (Tối đa: {maxAllowedPassengers})
                  </label>
                  <input
                    id="adj-passengers"
                    type="number"
                    min={1}
                    max={Math.max(1, maxAllowedPassengers)}
                    required
                    disabled={isTerminal}
                    className="input-control"
                    value={soKhach}
                    onChange={(e) => {
                      const parsed = Number.parseInt(e.target.value, 10)
                      setSoKhach(Number.isNaN(parsed) ? 1 : Math.max(1, parsed))
                    }}
                  />
                </div>
              </div>

              <div className="profile-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="adj-customer">
                    Họ và tên khách
                  </label>
                  <input
                    id="adj-customer"
                    type="text"
                    required
                    className="input-control"
                    value={khachHang}
                    onChange={(e) => setKhachHang(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="adj-phone">
                    Số điện thoại
                  </label>
                  <input
                    id="adj-phone"
                    type="tel"
                    required
                    className="input-control"
                    value={soDienThoai}
                    onChange={(e) => setSoDienThoai(e.target.value)}
                  />
                </div>
              </div>

              <div className="profile-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="adj-email">
                    Email
                  </label>
                  <input
                    id="adj-email"
                    type="email"
                    required
                    className="input-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="adj-address">
                    Địa chỉ liên hệ
                  </label>
                  <input
                    id="adj-address"
                    type="text"
                    required
                    className="input-control"
                    value={diaChi}
                    onChange={(e) => setDiaChi(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="adj-note">
                  Ghi chú đơn đặt tour
                </label>
                <textarea
                  id="adj-note"
                  className="textarea-control"
                  style={{ minHeight: 68 }}
                  placeholder="Yêu cầu đặc biệt của khách hoặc ghi chú điều hành..."
                  value={ghiChu}
                  onChange={(e) => setGhiChu(e.target.value)}
                />
              </div>

              {editError && (
                <div className="admin-error-box">{editError}</div>
              )}

              <div className="admin-preview-total">
                <span>Tổng tiền sau điều chỉnh:</span>
                <strong>{formatCurrencyVND(previewTotal)}</strong>
              </div>

              <button type="submit" className="btn btn-primary btn-sm">
                Lưu điều chỉnh thông tin đơn
              </button>
            </div>
          </form>

          {/* Cột phải: Vòng đời trạng thái, thanh toán & lịch sử */}
          <div className="admin-modal-right-col">
            {/* Chuyển bước trạng thái */}
            <div className="admin-modal-section">
              <h3 className="admin-modal-subtitle">2. Điều chỉnh trạng thái đơn</h3>
              <div className="field-group" style={{ marginBottom: 10 }}>
                <label className="field-label" htmlFor="status-reason">
                  Lý do / ghi chú chuyển trạng thái
                </label>
                <input
                  id="status-reason"
                  type="text"
                  className="input-control"
                  placeholder="Ví dụ: Đã gọi xác nhận với khách, khách đổi lịch..."
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {isWaitlist && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={(activeTour?.soChoConLai ?? 0) < order.soKhach}
                    onClick={() => {
                      onTransitionOrder(
                        order.id,
                        'cho_xac_nhan',
                        undefined,
                        statusReason.trim() ||
                          'Admin chuyển từ danh sách chờ sang Chờ xác nhận',
                      )
                      setStatusReason('')
                    }}
                  >
                    → Chuyển vào đơn ({activeTour?.soChoConLai ?? 0} chỗ trống)
                  </button>
                )}

                {order.trangThai === 'cho_xac_nhan' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      onTransitionOrder(
                        order.id,
                        'da_xac_nhan',
                        undefined,
                        statusReason.trim() || 'Admin xác nhận đơn đặt tour',
                      )
                      setStatusReason('')
                    }}
                  >
                    → Xác nhận đơn
                  </button>
                )}

                {order.trangThai === 'da_thanh_toan' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      onTransitionOrder(
                        order.id,
                        'da_di_tour',
                        undefined,
                        statusReason.trim() || 'Đoàn đã hoàn thành tour',
                      )
                      setStatusReason('')
                    }}
                  >
                    → Đánh dấu Đã đi tour
                  </button>
                )}

                {!isTerminal && !isWaitlist && needsForfeitCheck && (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => {
                      onTransitionOrder(
                        order.id,
                        'mat_coc',
                        undefined,
                        statusReason.trim() ||
                          'Quá hạn xác nhận & thanh toán trước khởi hành 2 ngày — mất cọc, chuyển chỗ DS chờ',
                      )
                      setStatusReason('')
                    }}
                  >
                    Xử lý mất cọc &amp; chuyển DS chờ
                  </button>
                )}

                {!isTerminal && (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => {
                      onTransitionOrder(
                        order.id,
                        'da_huy',
                        undefined,
                        statusReason.trim() ||
                          (isWaitlist
                            ? 'Admin hủy đăng ký danh sách chờ'
                            : 'Admin hủy đơn và hoàn trả chỗ'),
                      )
                      setStatusReason('')
                    }}
                  >
                    {isWaitlist
                      ? 'Hủy đăng ký chờ'
                      : `Hủy đơn (hoàn ${order.soKhach} chỗ)`}
                  </button>
                )}

                {isTerminal && (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Đơn đã kết thúc vòng đời ({statusMeta.label}).
                  </span>
                )}
              </div>
            </div>

            {/* Thanh toán thủ công */}
            <div className="admin-modal-section">
              <h3 className="admin-modal-subtitle">3. Ghi nhận thanh toán thủ công</h3>

              <div className="finance-summary-grid">
                <div className="finance-box">
                  <span>Tổng tiền</span>
                  <strong>{formatCurrencyVND(order.tongTien)}</strong>
                </div>
                <div className="finance-box">
                  <span>Đã thu ({paidPercent}%)</span>
                  <strong style={{ color: 'var(--accent-green)' }}>
                    {formatCurrencyVND(daThu)}
                  </strong>
                </div>
                <div className="finance-box">
                  <span>Còn lại</span>
                  <strong style={{ color: conLai > 0 ? '#b45309' : 'var(--accent-green)' }}>
                    {formatCurrencyVND(conLai)}
                  </strong>
                </div>
              </div>

              {order.thanhToanList.length > 0 ? (
                <ul className="compact-records-list">
                  {order.thanhToanList.map((p) => (
                    <li key={p.id}>
                      <div>
                        <strong>
                          {p.loai === 'dat_coc' ? 'Đặt cọc' : 'Thanh toán'}
                        </strong>{' '}
                        · {p.ngayNhan}
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {p.ghiChu}
                          {p.nguoiGhi ? ` · Ghi bởi ${p.nguoiGhi}` : ''}
                        </div>
                      </div>
                      <strong style={{ color: 'var(--accent-green)', whiteSpace: 'nowrap' }}>
                        +{formatCurrencyVND(p.soTien)}
                      </strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 10 }}>
                  Chưa có khoản thu nào được ghi nhận.
                </div>
              )}

              {!isTerminal && !isWaitlist && (
                <form className="booking-form" onSubmit={handleQuickPaymentSubmit} style={{ marginTop: 10 }}>
                  <div className="profile-grid">
                    <div className="field-group">
                      <label className="field-label" htmlFor="modal-pay-type">
                        Loại khoản thu
                      </label>
                      <select
                        id="modal-pay-type"
                        className="select-control"
                        value={payType}
                        onChange={(e) =>
                          setPayType(e.target.value as 'dat_coc' | 'thanh_toan')
                        }
                      >
                        <option value="dat_coc">Đặt cọc</option>
                        <option value="thanh_toan">Thanh toán</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="modal-pay-date">
                        Ngày nhận
                      </label>
                      <input
                        id="modal-pay-date"
                        type="date"
                        required
                        className="input-control"
                        value={payDateIso}
                        onChange={(e) => setPayDateIso(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="profile-grid">
                    <div className="field-group">
                      <label className="field-label" htmlFor="modal-pay-amount">
                        Số tiền (VND)
                      </label>
                      <input
                        id="modal-pay-amount"
                        type="number"
                        min={1000}
                        step={1000}
                        required
                        className="input-control"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="modal-pay-note">
                        Ghi chú thu tiền
                      </label>
                      <input
                        id="modal-pay-note"
                        type="text"
                        className="input-control"
                        placeholder="CK ngân hàng / tiền mặt..."
                        value={payNote}
                        onChange={(e) => setPayNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-outline btn-sm">
                    + Ghi nhận khoản thu thủ công
                  </button>
                </form>
              )}
            </div>

            {/* Lịch sử trạng thái */}
            <div className="admin-modal-section">
              <h3 className="admin-modal-subtitle">4. Lịch sử thay đổi trạng thái</h3>
              {historyList.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  Chưa có nhật ký thay đổi.
                </div>
              ) : (
                <ul className="compact-records-list">
                  {historyList.map((item) => (
                    <li key={item.id}>
                      <div>
                        <strong>
                          {item.tuTrangThai
                            ? `${ORDER_STATUS_META[item.tuTrangThai].label} → `
                            : ''}
                          {ORDER_STATUS_META[item.denTrangThai].label}
                        </strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {item.nguoiDoi} · {item.thoiGian}
                          {item.lyDo ? ` · ${item.lyDo}` : ''}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
