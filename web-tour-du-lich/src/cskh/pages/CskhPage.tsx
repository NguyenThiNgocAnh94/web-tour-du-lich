import { useEffect, useMemo, useState } from 'react'
import {
  INITIAL_ATTRACTION_TICKETS,
  INITIAL_FLEET_VEHICLES,
  INITIAL_PARTNER_HOTELS,
} from '../../shared/data/cskhData'
import {
  ORDER_STATUS_META,
  type BookingOrder,
  type OrderStatus,
  type SupportThread,
  type Tour,
  type UserProfile,
  type VehicleStatus,
} from '../../shared/types/tour'
import { formatCurrencyVND } from '../../shared/utils/format'
import { CskhLayout, type CskhSectionKey } from '../layouts/CskhLayout'

interface CskhPageProps {
  activeSection: CskhSectionKey
  currentUser: UserProfile
  tours: Tour[]
  orders: BookingOrder[]
  supportThreads: SupportThread[]
  onReplyThread: (threadId: string, content: string) => void
  onMarkThreadSeen: (threadId: string) => void
  onNavigateCskh: (path: string) => void
  onGoPublicSite: () => void
  onLogout: () => void
}

export function CskhPage({
  activeSection,
  currentUser,
  tours,
  orders,
  supportThreads,
  onReplyThread,
  onMarkThreadSeen,
  onNavigateCskh,
  onGoPublicSite,
  onLogout,
}: CskhPageProps) {
  // Bộ lọc Đội xe (15 xe)
  const [vehicleSearch, setVehicleSearch] = useState('')
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState<'all' | VehicleStatus>('all')

  // Bộ lọc Khách sạn liên kết
  const [hotelSearch, setHotelSearch] = useState('')
  const [hotelStatusFilter, setHotelStatusFilter] = useState<'all' | 'available' | 'low'>('all')

  // Bộ lọc Vé tham quan & địa điểm
  const [ticketSearch, setTicketSearch] = useState('')

  // Bộ lọc Tra cứu đặt vé & tour (chỉ xem)
  const [bookingSearch, setBookingSearch] = useState('')
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | OrderStatus>('all')
  const [bookingTourFilter, setBookingTourFilter] = useState('all')

  // Hộp thư hỗ trợ Chatbot
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    () => supportThreads[0]?.id ?? '',
  )
  const [replyText, setReplyText] = useState('')

  const unreadInboxCount = useMemo(
    () => supportThreads.filter((t) => Boolean(t.isNew)).length,
    [supportThreads],
  )

  const vehicleStats = useMemo(() => {
    const running = INITIAL_FLEET_VEHICLES.filter((v) => v.trangThai === 'dang_chay').length
    const idle = INITIAL_FLEET_VEHICLES.length - running
    return {
      total: INITIAL_FLEET_VEHICLES.length,
      running,
      idle,
    }
  }, [])

  const filteredVehicles = useMemo(() => {
    const kw = vehicleSearch.trim().toLowerCase()
    return INITIAL_FLEET_VEHICLES.filter((v) => {
      if (vehicleStatusFilter !== 'all' && v.trangThai !== vehicleStatusFilter) {
        return false
      }
      if (!kw) return true
      return (
        v.maXe.toLowerCase().includes(kw) ||
        v.bienSo.toLowerCase().includes(kw) ||
        v.loaiXe.toLowerCase().includes(kw) ||
        v.taiXe.toLowerCase().includes(kw) ||
        (v.chuyenHienTai?.toLowerCase().includes(kw) ?? false) ||
        (v.diemDen?.toLowerCase().includes(kw) ?? false)
      )
    })
  }, [vehicleSearch, vehicleStatusFilter])

  const hotelStats = useMemo(() => {
    const totalRooms = INITIAL_PARTNER_HOTELS.reduce((s, h) => s + h.tongPhong, 0)
    const bookedRooms = INITIAL_PARTNER_HOTELS.reduce((s, h) => s + h.phongDaDat, 0)
    return {
      totalHotels: INITIAL_PARTNER_HOTELS.length,
      totalRooms,
      bookedRooms,
      availableRooms: Math.max(0, totalRooms - bookedRooms),
    }
  }, [])

  const filteredHotels = useMemo(() => {
    const kw = hotelSearch.trim().toLowerCase()
    return INITIAL_PARTNER_HOTELS.filter((h) => {
      const freeRooms = Math.max(0, h.tongPhong - h.phongDaDat)
      if (hotelStatusFilter === 'available' && freeRooms <= 0) return false
      if (hotelStatusFilter === 'low' && freeRooms > 5) return false
      if (!kw) return true
      return (
        h.tenKhachSan.toLowerCase().includes(kw) ||
        h.tinhThanh.toLowerCase().includes(kw) ||
        h.tourLienKet.toLowerCase().includes(kw)
      )
    })
  }, [hotelSearch, hotelStatusFilter])

  const ticketStats = useMemo(() => {
    const totalQuota = INITIAL_ATTRACTION_TICKETS.reduce((s, t) => s + t.tongVeNgay, 0)
    const issued = INITIAL_ATTRACTION_TICKETS.reduce((s, t) => s + t.daXuat, 0)
    return {
      totalVenues: INITIAL_ATTRACTION_TICKETS.length,
      totalQuota,
      issued,
      remaining: Math.max(0, totalQuota - issued),
    }
  }, [])

  const filteredTickets = useMemo(() => {
    const kw = ticketSearch.trim().toLowerCase()
    return INITIAL_ATTRACTION_TICKETS.filter((tk) => {
      if (!kw) return true
      return (
        tk.tenDiaDiem.toLowerCase().includes(kw) ||
        tk.tinhThanh.toLowerCase().includes(kw) ||
        tk.loaiVe.toLowerCase().includes(kw) ||
        tk.tourLienKet.toLowerCase().includes(kw)
      )
    })
  }, [ticketSearch])

  const filteredBookings = useMemo(() => {
    const kw = bookingSearch.trim().toLowerCase()
    return orders.filter((ord) => {
      if (bookingStatusFilter !== 'all' && ord.trangThai !== bookingStatusFilter) {
        return false
      }
      if (bookingTourFilter !== 'all' && ord.tourId !== bookingTourFilter) {
        return false
      }
      if (!kw) return true
      return (
        ord.maDon.toLowerCase().includes(kw) ||
        ord.khachHang.toLowerCase().includes(kw) ||
        ord.soDienThoai.toLowerCase().includes(kw) ||
        ord.tenTour.toLowerCase().includes(kw)
      )
    })
  }, [orders, bookingSearch, bookingStatusFilter, bookingTourFilter])

  const sortedSupportThreads = useMemo(
    () =>
      [...supportThreads].sort(
        (a, b) => (b.lastActivityMs ?? 0) - (a.lastActivityMs ?? 0),
      ),
    [supportThreads],
  )

  const activeThread =
    sortedSupportThreads.find((t) => t.id === selectedThreadId) ??
    sortedSupportThreads[0] ??
    null

  useEffect(() => {
    if (activeSection !== 'inbox' || !activeThread?.isNew) return
    const timer = window.setTimeout(() => {
      onMarkThreadSeen(activeThread.id)
    }, 800)
    return () => window.clearTimeout(timer)
  }, [activeSection, activeThread?.id, activeThread?.isNew, onMarkThreadSeen])

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeThread || !replyText.trim()) return
    onReplyThread(activeThread.id, replyText.trim())
    setReplyText('')
  }

  return (
    <CskhLayout
      activeSection={activeSection}
      currentUser={currentUser}
      pendingInboxCount={unreadInboxCount}
      onNavigateCskh={onNavigateCskh}
      onGoPublicSite={onGoPublicSite}
      onLogout={onLogout}
    >
      {activeSection === 'vehicles' && (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <h1 className="page-title" style={{ margin: 0 }}>
              Theo dõi Đội xe du lịch ({vehicleStats.total} xe)
            </h1>
            <span className="status-badge badge-blue">
              Bộ phận Chăm sóc khách hàng
            </span>
          </div>

          <div className="kpi-grid">
            <div className="card kpi-card">
              <div className="kpi-label">Tổng số xe du lịch</div>
              <div className="kpi-value">{vehicleStats.total} xe</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Xe đang trong chuyến</div>
              <div className="kpi-value" style={{ color: 'var(--palette-delft)' }}>
                {vehicleStats.running} xe
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Xe đang trống sẵn sàng</div>
              <div className="kpi-value" style={{ color: 'var(--accent-green)' }}>
                {vehicleStats.idle} xe
              </div>
            </div>
          </div>

          <div
            className="admin-filter-row"
            style={{ gridTemplateColumns: 'minmax(0, 1fr) 220px', marginBottom: 14 }}
          >
            <input
              type="text"
              className="input-control"
              placeholder="Tìm mã xe, biển số, tài xế, tuyến hoặc điểm đến..."
              value={vehicleSearch}
              onChange={(e) => setVehicleSearch(e.target.value)}
            />
            <select
              className="select-control"
              value={vehicleStatusFilter}
              onChange={(e) =>
                setVehicleStatusFilter(e.target.value as 'all' | VehicleStatus)
              }
              aria-label="Lọc trạng thái xe"
            >
              <option value="all">Tất cả xe ({vehicleStats.total})</option>
              <option value="dang_chay">
                Đang trong chuyến ({vehicleStats.running})
              </option>
              <option value="dang_trong">Đang trống ({vehicleStats.idle})</option>
            </select>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã xe</th>
                  <th>Biển số &amp; Loại xe</th>
                  <th>Tài xế phụ trách</th>
                  <th>Trạng thái</th>
                  <th>Chuyến / Vị trí hiện tại</th>
                </tr>
              </thead>
              <tbody>
                {filteredVehicles.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>{v.maXe}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{v.bienSo}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {v.loaiXe} ({v.soCho} chỗ)
                      </div>
                    </td>
                    <td>
                      <div>{v.taiXe}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {v.soDienThoai}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          v.trangThai === 'dang_chay' ? 'badge-blue' : 'badge-emerald'
                        }`}
                      >
                        {v.trangThai === 'dang_chay'
                          ? 'Đang trong chuyến'
                          : 'Đang trống'}
                      </span>
                    </td>
                    <td>
                      {v.trangThai === 'dang_chay' ? (
                        <div>
                          <div style={{ fontWeight: 600 }}>{v.chuyenHienTai}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            Điểm đến: {v.diemDen} · Ngày đi: {v.ngayKhoiHanh}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--accent-green)', fontWeight: 600 }}>
                          Sẵn sàng điều phối · {v.diemDen}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeSection === 'hotels' && (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <h1 className="page-title" style={{ margin: 0 }}>
              Khách sạn liên kết ({hotelStats.totalHotels} cơ sở)
            </h1>
            <span className="status-badge badge-blue">Tra cứu phòng trống &amp; đã đặt</span>
          </div>

          <div className="kpi-grid">
            <div className="card kpi-card">
              <div className="kpi-label">Tổng phòng liên kết</div>
              <div className="kpi-value">{hotelStats.totalRooms} phòng</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Phòng đang có khách đặt</div>
              <div className="kpi-value" style={{ color: 'var(--palette-delft)' }}>
                {hotelStats.bookedRooms} phòng
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Phòng còn trống</div>
              <div className="kpi-value" style={{ color: 'var(--accent-green)' }}>
                {hotelStats.availableRooms} phòng
              </div>
            </div>
          </div>

          <div
            className="admin-filter-row"
            style={{ gridTemplateColumns: 'minmax(0, 1fr) 220px', marginBottom: 14 }}
          >
            <input
              type="text"
              className="input-control"
              placeholder="Tìm tên khách sạn, tỉnh/thành hoặc tour liên kết..."
              value={hotelSearch}
              onChange={(e) => setHotelSearch(e.target.value)}
            />
            <select
              className="select-control"
              value={hotelStatusFilter}
              onChange={(e) =>
                setHotelStatusFilter(e.target.value as 'all' | 'available' | 'low')
              }
              aria-label="Lọc tình trạng phòng"
            >
              <option value="all">Tất cả khách sạn</option>
              <option value="available">Còn phòng trống</option>
              <option value="low">Sắp hết phòng (≤ 5 phòng)</option>
            </select>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Khách sạn &amp; Địa chỉ</th>
                  <th>Tỉnh / Thành</th>
                  <th>Hạng sao</th>
                  <th>Phòng đã đặt / Còn trống</th>
                  <th>Tour liên kết</th>
                  <th>Giá tham khảo / đêm</th>
                </tr>
              </thead>
              <tbody>
                {filteredHotels.map((h) => {
                  const freeRooms = Math.max(0, h.tongPhong - h.phongDaDat)
                  return (
                    <tr key={h.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{h.tenKhachSan}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {h.maKhachSan} · {h.diaChi}
                        </div>
                      </td>
                      <td>{h.tinhThanh}</td>
                      <td>
                        <span className="status-badge badge-amber">{h.hangSao}★</span>
                      </td>
                      <td>
                        <div>
                          Đã đặt: <strong>{h.phongDaDat}</strong> / {h.tongPhong} phòng
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: freeRooms <= 5 ? '#b45309' : 'var(--accent-green)',
                          }}
                        >
                          Còn trống: {freeRooms} phòng
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{h.tourLienKet}</td>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>
                        {formatCurrencyVND(h.giaThamKhao)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeSection === 'tickets' && (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <h1 className="page-title" style={{ margin: 0 }}>
              Vé tham quan &amp; Địa điểm du lịch ({ticketStats.totalVenues} điểm)
            </h1>
            <span className="status-badge badge-blue">Tra cứu suất vé theo ngày</span>
          </div>

          <div className="kpi-grid">
            <div className="card kpi-card">
              <div className="kpi-label">Tổng hạn mức vé / ngày</div>
              <div className="kpi-value">{ticketStats.totalQuota} vé</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Số vé đã xuất cho khách</div>
              <div className="kpi-value" style={{ color: 'var(--palette-delft)' }}>
                {ticketStats.issued} vé
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Số vé còn trống</div>
              <div className="kpi-value" style={{ color: 'var(--accent-green)' }}>
                {ticketStats.remaining} vé
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <input
              type="text"
              className="input-control"
              placeholder="Tìm tên điểm tham quan, loại vé, tỉnh/thành hoặc tour liên kết..."
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
            />
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Địa điểm tham quan</th>
                  <th>Tỉnh / Thành</th>
                  <th>Loại vé &amp; Giờ mở cửa</th>
                  <th>Đã xuất / Còn trống</th>
                  <th>Tour áp dụng</th>
                  <th>Giá vé niêm yết</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((tk) => {
                  const remaining = Math.max(0, tk.tongVeNgay - tk.daXuat)
                  return (
                    <tr key={tk.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{tk.tenDiaDiem}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {tk.maVe}
                        </div>
                      </td>
                      <td>{tk.tinhThanh}</td>
                      <td>
                        <div>{tk.loaiVe}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Giờ mở cửa: {tk.gioMoCua}
                        </div>
                      </td>
                      <td>
                        <div>
                          Đã xuất: <strong>{tk.daXuat}</strong> / {tk.tongVeNgay} vé
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: remaining <= 10 ? '#b45309' : 'var(--accent-green)',
                          }}
                        >
                          Còn trống: {remaining} vé
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{tk.tourLienKet}</td>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>
                        {formatCurrencyVND(tk.giaVe)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeSection === 'bookings' && (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <h1 className="page-title" style={{ margin: 0 }}>
              Tra cứu đặt vé &amp; đơn đặt tour
            </h1>
            <span className="status-badge badge-blue">
              Tra cứu thông tin hỗ trợ khách hàng
            </span>
          </div>

          <div className="admin-filter-row-wide">
            <input
              type="text"
              className="input-control"
              placeholder="Tìm mã đơn, tên khách, SĐT, tên tour..."
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
            />
            <select
              className="select-control"
              value={bookingTourFilter}
              onChange={(e) => setBookingTourFilter(e.target.value)}
              aria-label="Lọc theo tour"
            >
              <option value="all">Mọi tour</option>
              {tours.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tenTour}
                </option>
              ))}
            </select>
            <select
              className="select-control"
              value={bookingStatusFilter}
              onChange={(e) =>
                setBookingStatusFilter(e.target.value as 'all' | OrderStatus)
              }
              aria-label="Lọc theo trạng thái"
            >
              <option value="all">Mọi trạng thái</option>
              {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((key) => (
                <option key={key} value={key}>
                  {ORDER_STATUS_META[key].label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setBookingSearch('')
                setBookingStatusFilter('all')
                setBookingTourFilter('all')
              }}
            >
              Đặt lại ({filteredBookings.length} đơn)
            </button>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Tour &amp; Khởi hành</th>
                  <th>Tổng tiền / Đã thu</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.trangThai]
                  const daThu = ord.thanhToanList.reduce((s, p) => s + p.soTien, 0)
                  return (
                    <tr key={ord.id}>
                      <td>
                        <strong>{ord.maDon}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Đặt: {ord.ngayDat}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{ord.khachHang}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {ord.soDienThoai} · {ord.email}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{ord.tenTour}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          KH: {ord.ngayKhoiHanh} · {ord.soKhach} khách
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                          {formatCurrencyVND(ord.tongTien)}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--accent-green)' }}>
                          Đã thu: {formatCurrencyVND(daThu)}
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeSection === 'inbox' && (
        <>
          <h1 className="page-title">
            Hộp thư hỗ trợ khách hàng từ Chatbot
            {unreadInboxCount > 0 ? ` (${unreadInboxCount} tin nhắn mới)` : ''}
          </h1>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '320px minmax(0, 1fr)',
              gap: 16,
              alignItems: 'start',
            }}
          >
            <div className="card" style={{ padding: 12 }}>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: 10,
                }}
              >
                Danh sách yêu cầu tư vấn ({supportThreads.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {sortedSupportThreads.map((th) => {
                  const isActive = activeThread?.id === th.id
                  const isNewMsg = th.isNew !== false && th.status === 'cho_phan_hoi'
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
                        setSelectedThreadId(th.id)
                        if (th.isNew) {
                          onMarkThreadSeen(th.id)
                        }
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: isActive
                          ? '1.5px solid var(--palette-delft)'
                          : isNewMsg
                            ? '1.5px solid #f59e0b'
                            : '1px solid var(--border-light)',
                        background: isActive
                          ? 'rgba(135, 174, 206, 0.24)'
                          : isNewMsg
                            ? 'rgba(254, 243, 199, 0.55)'
                            : '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 6,
                          marginBottom: 4,
                          flexWrap: 'wrap',
                        }}
                      >
                        <strong style={{ fontSize: 13.5, color: 'var(--palette-delft)' }}>
                          {isNewMsg && (
                            <span style={{ color: '#d97706', marginRight: 4 }}>★</span>
                          )}
                          {th.customerName}
                        </strong>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          {isNewMsg && (
                            <span
                              className="status-badge badge-amber"
                              style={{
                                fontSize: 10.5,
                                padding: '2px 7px',
                                background: '#fef3c7',
                                color: '#b45309',
                                borderColor: '#f59e0b',
                              }}
                            >
                              ★ Mới
                            </span>
                          )}
                          <span
                            className={`status-badge ${
                              th.status === 'cho_phan_hoi'
                                ? 'badge-red'
                                : 'badge-emerald'
                            }`}
                            style={{ fontSize: 10.5, padding: '2px 7px' }}
                          >
                            {th.status === 'cho_phan_hoi'
                              ? 'Chờ phản hồi'
                              : 'Đã phản hồi'}
                          </span>
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: 'var(--text-secondary)',
                          marginBottom: 2,
                        }}
                      >
                        {th.subject}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Cập nhật: {th.updatedAt}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div
              className="card"
              style={{ padding: 18 }}
              onClick={() => {
                if (activeThread?.isNew) {
                  onMarkThreadSeen(activeThread.id)
                }
              }}
            >
              {activeThread ? (
                <>
                  <div
                    style={{
                      paddingBottom: 12,
                      borderBottom: '1px solid var(--border-light)',
                      marginBottom: 14,
                    }}
                  >
                    <h2
                      style={{
                        margin: 0,
                        fontSize: 17,
                        color: 'var(--palette-delft)',
                      }}
                    >
                      {activeThread.subject}
                    </h2>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                      Khách hàng: <strong>{activeThread.customerName}</strong> ·{' '}
                      {activeThread.customerEmail}
                      {activeThread.customerPhone
                        ? ` · ${activeThread.customerPhone}`
                        : ''}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      maxHeight: 360,
                      overflowY: 'auto',
                      marginBottom: 14,
                      paddingRight: 4,
                    }}
                  >
                    {activeThread.messages.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          alignSelf:
                            m.sender === 'cskh'
                              ? 'flex-end'
                              : m.sender === 'bot'
                                ? 'flex-end'
                                : 'flex-start',
                          maxWidth: '82%',
                          padding: '10px 14px',
                          borderRadius: 12,
                          background:
                            m.sender === 'cskh'
                              ? 'var(--palette-delft)'
                              : m.sender === 'bot'
                                ? 'rgba(175, 208, 110, 0.35)'
                                : 'rgba(135, 174, 206, 0.22)',
                          color:
                            m.sender === 'cskh'
                              ? 'var(--palette-beige)'
                              : 'var(--text-primary)',
                        }}
                      >
                        <div style={{ fontSize: 11.5, opacity: 0.8, marginBottom: 4 }}>
                          {m.senderName} · {m.timestamp}
                        </div>
                        <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                          {m.content}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSendReply}
                    style={{ display: 'flex', gap: 10, alignItems: 'center' }}
                  >
                    <input
                      type="text"
                      className="input-control"
                      placeholder="Nhập nội dung phản hồi tới khách hàng..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      Gửi phản hồi
                    </button>
                  </form>
                </>
              ) : (
                <div className="empty-state-box">
                  Chưa có yêu cầu hỗ trợ nào từ Chatbot.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeSection === 'profile' && (
        <>
          <h1 className="page-title">Hồ sơ nhân viên Chăm sóc khách hàng</h1>
          <div className="card profile-card" style={{ maxWidth: 620 }}>
            <div className="profile-grid">
              <div>
                <div className="field-label">Họ và tên</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  {currentUser.hoTen}
                </div>
              </div>
              <div>
                <div className="field-label">Email</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  {currentUser.email}
                </div>
              </div>
              <div>
                <div className="field-label">Số điện thoại</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  {currentUser.soDienThoai}
                </div>
              </div>
              <div>
                <div className="field-label">Vai trò</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>
                  Chăm sóc khách hàng
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </CskhLayout>
  )
}
