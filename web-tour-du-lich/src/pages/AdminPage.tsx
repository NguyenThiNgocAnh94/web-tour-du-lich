import { useMemo, useState } from 'react'
import { BrandLogoIcon } from '../components/Navbar'
import { MONTHLY_REVENUE_MOCK } from '../data/mockData'
import {
  ORDER_STATUS_META,
  type BookingOrder,
  type OrderStatus,
  type Tour,
  type UserProfile,
} from '../types/tour'
import { formatCurrencyVND, getTodayDdmmyyyy } from '../utils/format'

export type AdminSectionKey =
  | 'customers'
  | 'tours'
  | 'bookings'
  | 'reports'
  | 'profile'

interface AdminPageProps {
  currentUser: UserProfile
  tours: Tour[]
  orders: BookingOrder[]
  users: UserProfile[]
  onTransitionOrder: (
    orderId: string,
    nextStatus: OrderStatus,
    payment?: { loai: 'dat_coc' | 'thanh_toan'; soTien: number; ngayNhan: string; ghiChu: string },
  ) => void
  onToggleLockUser: (userId: string) => void
  onToggleUserRole: (userId: string) => void
  onSaveTour: (tour: Omit<Tour, 'id'> & { id?: string }) => void
  onDeleteTour: (tourId: string) => void
  onGoPublicSite: () => void
  onLogout: () => void
}

export function AdminPage({
  currentUser,
  tours,
  orders,
  users,
  onTransitionOrder,
  onToggleLockUser,
  onToggleUserRole,
  onSaveTour,
  onDeleteTour,
  onGoPublicSite,
  onLogout,
}: AdminPageProps) {
  const [activeSection, setActiveSection] = useState<AdminSectionKey>('reports')

  // Bộ lọc đơn đặt tour (dùng ở Báo cáo & Quản lý đơn)
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all')

  // Bộ lọc khách hàng & tour
  const [customerSearch, setCustomerSearch] = useState('')
  const [tourSearch, setTourSearch] = useState('')

  // Modal ghi nhận thanh toán
  const [paymentModal, setPaymentModal] = useState<{
    order: BookingOrder
    targetStatus: 'da_dat_coc' | 'da_thanh_toan'
  } | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payNote, setPayNote] = useState('')

  // Modal thêm/sửa tour
  const [tourModalOpen, setTourModalOpen] = useState(false)
  const [editingTour, setEditingTour] = useState<Tour | null>(null)
  const [tourForm, setTourForm] = useState({
    tenTour: '',
    diemDen: '',
    soNgay: 3,
    ngayKhoiHanh: '20/01/2027',
    gia: 3500000,
    soChoToiDa: 20,
    moTa: '',
    thumbnailTheme: 'halong' as Tour['thumbnailTheme'],
  })

  // Số liệu thống kê
  const metrics = useMemo(() => {
    const totalRevenue = orders.reduce(
      (sum, ord) =>
        sum + ord.thanhToanList.reduce((s, p) => s + p.soTien, 0),
      0,
    )
    const totalBooked = orders.filter((o) => o.trangThai !== 'da_huy').length
    const totalCancelled = orders.filter((o) => o.trangThai === 'da_huy').length
    return { totalRevenue, totalBooked, totalCancelled }
  }, [orders])

  const maxChartAmount = useMemo(
    () => Math.max(...MONTHLY_REVENUE_MOCK.map((m) => m.amount), 1),
    [],
  )

  const topTours = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>()
    for (const ord of orders) {
      if (ord.trangThai === 'da_huy') continue
      const existing = counts.get(ord.tourId)
      if (existing) {
        existing.count += 1
      } else {
        counts.set(ord.tourId, { name: ord.tenTour, count: 1 })
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
  }, [orders])

  const filteredOrders = useMemo(() => {
    const kw = orderSearch.trim().toLowerCase()
    return orders.filter((ord) => {
      if (
        orderStatusFilter !== 'all' &&
        ord.trangThai !== orderStatusFilter
      ) {
        return false
      }
      if (kw) {
        return (
          ord.maDon.toLowerCase().includes(kw) ||
          ord.khachHang.toLowerCase().includes(kw) ||
          ord.tenTour.toLowerCase().includes(kw)
        )
      }
      return true
    })
  }, [orders, orderSearch, orderStatusFilter])

  const filteredUsers = useMemo(() => {
    const kw = customerSearch.trim().toLowerCase()
    return users.filter((u) => {
      if (!kw) return true
      return (
        u.hoTen.toLowerCase().includes(kw) ||
        u.email.toLowerCase().includes(kw) ||
        u.soDienThoai.includes(kw)
      )
    })
  }, [users, customerSearch])

  const filteredTours = useMemo(() => {
    const kw = tourSearch.trim().toLowerCase()
    return tours.filter((t) => {
      if (t.daXoaMem) return false
      if (!kw) return true
      return (
        t.tenTour.toLowerCase().includes(kw) ||
        t.diemDen.toLowerCase().includes(kw)
      )
    })
  }, [tours, tourSearch])

  const openPaymentModal = (
    order: BookingOrder,
    targetStatus: 'da_dat_coc' | 'da_thanh_toan',
  ) => {
    const daThu = order.thanhToanList.reduce((s, p) => s + p.soTien, 0)
    const remaining = Math.max(0, order.tongTien - daThu)
    const suggested =
      targetStatus === 'da_dat_coc'
        ? Math.round(order.tongTien * 0.3)
        : remaining
    setPayAmount(String(suggested))
    setPayNote(
      targetStatus === 'da_dat_coc'
        ? 'Ghi nhận đặt cọc tour'
        : 'Thanh toán phần còn lại',
    )
    setPaymentModal({ order, targetStatus })
  }

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!paymentModal) return
    const amount = Number.parseInt(payAmount, 10)
    if (Number.isNaN(amount) || amount <= 0) return
    onTransitionOrder(paymentModal.order.id, paymentModal.targetStatus, {
      loai: paymentModal.targetStatus === 'da_dat_coc' ? 'dat_coc' : 'thanh_toan',
      soTien: amount,
      ngayNhan: getTodayDdmmyyyy(),
      ghiChu: payNote.trim() || 'Ghi nhận thủ công',
    })
    setPaymentModal(null)
  }

  const openCreateTourModal = () => {
    setEditingTour(null)
    setTourForm({
      tenTour: '',
      diemDen: '',
      soNgay: 3,
      ngayKhoiHanh: '25/01/2027',
      gia: 3500000,
      soChoToiDa: 20,
      moTa: '',
      thumbnailTheme: 'halong',
    })
    setTourModalOpen(true)
  }

  const openEditTourModal = (tour: Tour) => {
    setEditingTour(tour)
    setTourForm({
      tenTour: tour.tenTour,
      diemDen: tour.diemDen,
      soNgay: tour.soNgay,
      ngayKhoiHanh: tour.ngayKhoiHanh,
      gia: tour.gia,
      soChoToiDa: tour.soChoToiDa,
      moTa: tour.moTa,
      thumbnailTheme: tour.thumbnailTheme,
    })
    setTourModalOpen(true)
  }

  const handleSaveTourSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSaveTour({
      id: editingTour?.id,
      tenTour: tourForm.tenTour.trim(),
      diemDen: tourForm.diemDen.trim(),
      soNgay: Number(tourForm.soNgay) || 1,
      ngayKhoiHanh: tourForm.ngayKhoiHanh.trim(),
      ngayKhoiHanhList: editingTour?.ngayKhoiHanhList ?? [
        tourForm.ngayKhoiHanh.trim(),
      ],
      gia: Number(tourForm.gia) || 0,
      soChoToiDa: Number(tourForm.soChoToiDa) || 1,
      soChoConLai: editingTour
        ? Math.min(editingTour.soChoConLai, Number(tourForm.soChoToiDa) || 1)
        : Number(tourForm.soChoToiDa) || 1,
      moTa:
        tourForm.moTa.trim() ||
        'Hành trình khám phá điểm đến đặc sắc cùng hướng dẫn viên chuyên nghiệp.',
      thumbnailTheme: tourForm.thumbnailTheme,
      lichTrinh: editingTour?.lichTrinh ?? [
        {
          day: 1,
          title: 'Khởi hành — Tham quan điểm đến',
          description: 'Đón khách, nhận phòng và khám phá địa danh nổi bật.',
        },
        {
          day: 2,
          title: 'Trải nghiệm văn hóa — Ẩm thực địa phương',
          description: 'Tham quan các thắng cảnh chính và thưởng thức đặc sản.',
        },
      ],
    })
    setTourModalOpen(false)
  }

  const renderOrderRow = (order: BookingOrder) => {
    const statusMeta = ORDER_STATUS_META[order.trangThai]
    const isTerminal =
      order.trangThai === 'da_di_tour' || order.trangThai === 'da_huy'

    return (
      <div key={order.id} className="card admin-order-row">
        <div className="order-code">{order.maDon}</div>
        <div>{order.khachHang}</div>
        <div className="order-tour-name">{order.tenTour}</div>
        <div>
          <span className={`status-badge ${statusMeta.badgeClass}`}>
            {statusMeta.label}
          </span>
        </div>
        <div className="admin-row-actions">
          <button
            type="button"
            className="btn btn-outline btn-xs"
            disabled={order.trangThai !== 'cho_xac_nhan'}
            onClick={() => onTransitionOrder(order.id, 'da_xac_nhan')}
            title="Chuyển sang Đã xác nhận"
          >
            Xác nhận
          </button>
          {order.trangThai === 'da_xac_nhan' && (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => openPaymentModal(order, 'da_dat_coc')}
              title="Ghi nhận đặt cọc"
            >
              Đặt cọc
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline btn-xs"
            disabled={order.trangThai !== 'da_dat_coc'}
            onClick={() => openPaymentModal(order, 'da_thanh_toan')}
            title="Ghi nhận đã thanh toán"
          >
            Đã thanh toán
          </button>
          {order.trangThai === 'da_thanh_toan' && (
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => onTransitionOrder(order.id, 'da_di_tour')}
            >
              Đã đi tour
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost-border btn-xs"
            disabled={isTerminal}
            onClick={() => onTransitionOrder(order.id, 'da_huy')}
          >
            Hủy
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-shell">
      {/* Sidebar trái theo đúng mẫu trang 4 */}
      <aside className="admin-sidebar" aria-label="Menu quản trị">
        <div className="admin-brand">
          <BrandLogoIcon />
          <span>Quản trị</span>
        </div>

        <button
          type="button"
          className={`sidebar-nav-item ${activeSection === 'customers' ? 'active' : ''}`}
          onClick={() => setActiveSection('customers')}
        >
          Quản lý khách hàng
        </button>
        <button
          type="button"
          className={`sidebar-nav-item ${activeSection === 'tours' ? 'active' : ''}`}
          onClick={() => setActiveSection('tours')}
        >
          Quản lý thông tin tour
        </button>
        <button
          type="button"
          className={`sidebar-nav-item ${activeSection === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveSection('bookings')}
        >
          Quản lý danh sách đặt tour
        </button>
        <button
          type="button"
          className={`sidebar-nav-item ${activeSection === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveSection('reports')}
        >
          Báo cáo thống kê
        </button>
        <button
          type="button"
          className={`sidebar-nav-item ${activeSection === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveSection('profile')}
        >
          Hồ sơ cá nhân
        </button>

        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-light)' }}>
          <button
            type="button"
            className="sidebar-nav-item"
            onClick={onGoPublicSite}
          >
            ← Trang đặt tour
          </button>
          <button
            type="button"
            className="sidebar-nav-item"
            onClick={onLogout}
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Vùng nội dung chính bên phải */}
      <main className="admin-main">
        {activeSection === 'reports' && (
          <>
            <h1 className="page-title">Báo cáo thống kê</h1>

            {/* 3 Thẻ KPI */}
            <div className="kpi-grid">
              <div className="card kpi-card">
                <div className="kpi-label">Doanh thu</div>
                <div className="kpi-value">
                  {formatCurrencyVND(metrics.totalRevenue)}
                </div>
              </div>
              <div className="card kpi-card">
                <div className="kpi-label">Số lượng đã đặt</div>
                <div className="kpi-value">{metrics.totalBooked}</div>
              </div>
              <div className="card kpi-card">
                <div className="kpi-label">Số lượng đã hủy</div>
                <div className="kpi-value">{metrics.totalCancelled}</div>
              </div>
            </div>

            {/* Biểu đồ doanh thu + Top tour */}
            <div className="charts-grid">
              <div className="card chart-card">
                <h2 className="chart-card-title">Doanh thu theo tháng</h2>
                <div className="bar-chart" role="img" aria-label="Biểu đồ doanh thu theo tháng từ T1 đến T6">
                  {MONTHLY_REVENUE_MOCK.map((item) => {
                    const heightPct = Math.round(
                      (item.amount / maxChartAmount) * 100,
                    )
                    return (
                      <div key={item.month} className="bar-col">
                        <div className="bar-rect-wrap">
                          <div
                            className="bar-rect"
                            style={{ height: `${heightPct}%` }}
                            title={`${item.month}: ${formatCurrencyVND(item.amount)}`}
                          />
                        </div>
                        <span className="bar-label">{item.month}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="card chart-card">
                <h2 className="chart-card-title">
                  Top tour được đặt nhiều nhất
                </h2>
                <ol className="top-tours-list">
                  {topTours.map((t, index) => (
                    <li key={t.name} className="top-tour-item">
                      <span>
                        {index + 1}. {t.name}
                      </span>
                      <strong style={{ color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                        {t.count} đơn
                      </strong>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Danh sách đơn đặt tour ở cuối trang 4 */}
            <h2 className="section-title" style={{ marginTop: 8 }}>
              Danh sách đơn đặt tour
            </h2>

            <div className="admin-filter-row">
              <input
                type="text"
                className="input-control"
                placeholder="Mã đơn, tên khách hàng"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
              <select
                className="select-control"
                value={orderStatusFilter}
                onChange={(e) =>
                  setOrderStatusFilter(e.target.value as 'all' | OrderStatus)
                }
              >
                <option value="all">Mọi trạng thái</option>
                {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {ORDER_STATUS_META[key].label}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div className="orders-list">
              {filteredOrders.length === 0 ? (
                <div className="card empty-state-box">
                  Không có đơn đặt tour nào phù hợp.
                </div>
              ) : (
                filteredOrders.map(renderOrderRow)
              )}
            </div>
          </>
        )}

        {activeSection === 'bookings' && (
          <>
            <h1 className="page-title">Quản lý danh sách đặt tour</h1>
            <div className="admin-filter-row">
              <input
                type="text"
                className="input-control"
                placeholder="Tìm theo mã đơn, tên khách hàng, tên tour..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
              <select
                className="select-control"
                value={orderStatusFilter}
                onChange={(e) =>
                  setOrderStatusFilter(e.target.value as 'all' | OrderStatus)
                }
              >
                <option value="all">Mọi trạng thái</option>
                {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {ORDER_STATUS_META[key].label}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div className="status-legend">
              Quy tắc chuyển bước: Chờ xác nhận → Đã xác nhận → Đã đặt cọc → Đã
              thanh toán → Đã đi tour
            </div>

            <div className="orders-list">
              {filteredOrders.length === 0 ? (
                <div className="card empty-state-box">
                  Không có đơn đặt tour nào phù hợp.
                </div>
              ) : (
                filteredOrders.map(renderOrderRow)
              )}
            </div>
          </>
        )}

        {activeSection === 'tours' && (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <h1 className="page-title" style={{ margin: 0 }}>
                Quản lý thông tin tour
              </h1>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openCreateTourModal}
              >
                + Thêm tour mới
              </button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <input
                type="text"
                className="input-control"
                placeholder="Tìm theo tên tour hoặc điểm đến..."
                value={tourSearch}
                onChange={(e) => setTourSearch(e.target.value)}
              />
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tên tour</th>
                    <th>Điểm đến</th>
                    <th>Khởi hành</th>
                    <th>Giá / khách</th>
                    <th>Chỗ còn</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTours.map((tour) => (
                    <tr key={tour.id}>
                      <td style={{ fontWeight: 600 }}>{tour.tenTour}</td>
                      <td>{tour.diemDen}</td>
                      <td>
                        {tour.ngayKhoiHanh} ({tour.soNgay} ngày)
                      </td>
                      <td style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        {formatCurrencyVND(tour.gia)}
                      </td>
                      <td>
                        {tour.soChoConLai} / {tour.soChoToiDa}
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            onClick={() => openEditTourModal(tour)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-xs"
                            onClick={() => onDeleteTour(tour.id)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeSection === 'customers' && (
          <>
            <h1 className="page-title">Quản lý khách hàng</h1>
            <div style={{ marginBottom: 16 }}>
              <input
                type="text"
                className="input-control"
                placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
              />
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Họ và tên</th>
                    <th>Email</th>
                    <th>Số điện thoại</th>
                    <th>Vai trò</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td style={{ fontWeight: 600 }}>{user.hoTen}</td>
                      <td>{user.email}</td>
                      <td>{user.soDienThoai}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            user.role === 'admin' ? 'badge-indigo' : 'badge-teal'
                          }`}
                        >
                          {user.role === 'admin' ? 'Admin' : 'Thành viên'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            user.biKhoa ? 'badge-red' : 'badge-emerald'
                          }`}
                        >
                          {user.biKhoa ? 'Đã khóa' : 'Hoạt động'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            disabled={user.id === currentUser.id}
                            onClick={() => onToggleUserRole(user.id)}
                          >
                            Đổi vai trò
                          </button>
                          <button
                            type="button"
                            className={`btn btn-xs ${
                              user.biKhoa
                                ? 'btn-outline'
                                : 'btn-danger-outline'
                            }`}
                            disabled={user.id === currentUser.id}
                            onClick={() => onToggleLockUser(user.id)}
                          >
                            {user.biKhoa ? 'Mở khóa' : 'Khóa'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeSection === 'profile' && (
          <>
            <h1 className="page-title">Hồ sơ cá nhân</h1>
            <div className="card profile-card" style={{ maxWidth: 680 }}>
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
                    Quản trị viên hệ thống
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Modal ghi nhận thanh toán thủ công */}
      {paymentModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div className="modal-header">
              <h2 className="modal-title">
                {paymentModal.targetStatus === 'da_dat_coc'
                  ? 'Ghi nhận đặt cọc'
                  : 'Ghi nhận thanh toán'}
              </h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setPaymentModal(null)}
              >
                ×
              </button>
            </div>
            <form className="booking-form" onSubmit={handleConfirmPayment}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Đơn <strong>{paymentModal.order.maDon}</strong> —{' '}
                {paymentModal.order.khachHang} (Tổng:{' '}
                {formatCurrencyVND(paymentModal.order.tongTien)})
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="pay-amount">
                  Số tiền nhận (VND)
                </label>
                <input
                  id="pay-amount"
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
                <label className="field-label" htmlFor="pay-note">
                  Ghi chú
                </label>
                <input
                  id="pay-note"
                  type="text"
                  required
                  className="input-control"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  Xác nhận lưu
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setPaymentModal(null)}
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal thêm / sửa tour */}
      {tourModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel modal-panel-lg">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingTour ? 'Cập nhật thông tin tour' : 'Thêm tour mới'}
              </h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setTourModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form className="booking-form" onSubmit={handleSaveTourSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="tour-name">
                  Tên tour
                </label>
                <input
                  id="tour-name"
                  type="text"
                  required
                  className="input-control"
                  value={tourForm.tenTour}
                  onChange={(e) =>
                    setTourForm((f) => ({ ...f, tenTour: e.target.value }))
                  }
                />
              </div>
              <div className="profile-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="tour-dest">
                    Điểm đến
                  </label>
                  <input
                    id="tour-dest"
                    type="text"
                    required
                    className="input-control"
                    value={tourForm.diemDen}
                    onChange={(e) =>
                      setTourForm((f) => ({ ...f, diemDen: e.target.value }))
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="tour-date">
                    Ngày khởi hành (dd/MM/yyyy)
                  </label>
                  <input
                    id="tour-date"
                    type="text"
                    required
                    className="input-control"
                    value={tourForm.ngayKhoiHanh}
                    onChange={(e) =>
                      setTourForm((f) => ({
                        ...f,
                        ngayKhoiHanh: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="tour-days">
                    Số ngày
                  </label>
                  <input
                    id="tour-days"
                    type="number"
                    min={1}
                    required
                    className="input-control"
                    value={tourForm.soNgay}
                    onChange={(e) =>
                      setTourForm((f) => ({
                        ...f,
                        soNgay: Number(e.target.value) || 1,
                      }))
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="tour-seats">
                    Số chỗ tối đa
                  </label>
                  <input
                    id="tour-seats"
                    type="number"
                    min={1}
                    required
                    className="input-control"
                    value={tourForm.soChoToiDa}
                    onChange={(e) =>
                      setTourForm((f) => ({
                        ...f,
                        soChoToiDa: Number(e.target.value) || 1,
                      }))
                    }
                  />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="tour-price">
                  Giá mỗi khách (VND)
                </label>
                <input
                  id="tour-price"
                  type="number"
                  min={100000}
                  step={50000}
                  required
                  className="input-control"
                  value={tourForm.gia}
                  onChange={(e) =>
                    setTourForm((f) => ({
                      ...f,
                      gia: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="tour-desc">
                  Mô tả ngắn
                </label>
                <textarea
                  id="tour-desc"
                  className="textarea-control"
                  value={tourForm.moTa}
                  onChange={(e) =>
                    setTourForm((f) => ({ ...f, moTa: e.target.value }))
                  }
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  {editingTour ? 'Lưu cập nhật' : 'Tạo tour'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setTourModalOpen(false)}
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
