import { useState } from 'react'
import {
  ORDER_STATUS_META,
  type BookingOrder,
  type UserProfile,
} from '../../shared/types/tour'
import { formatCurrencyVND } from '../../shared/utils/format'

export type MemberSectionKey =
  | 'profile'
  | 'edit-profile'
  | 'change-password'
  | 'orders'

interface MemberPageProps {
  currentUser: UserProfile
  orders: BookingOrder[]
  initialSection?: MemberSectionKey
  onUpdateProfile: (data: {
    hoTen: string
    soDienThoai: string
    diaChi: string
  }) => void
  onChangePassword: () => void
  onCancelOrder: (orderId: string) => void
  onLogout: () => void
}

export function MemberPage({
  currentUser,
  orders,
  initialSection = 'orders',
  onUpdateProfile,
  onChangePassword,
  onCancelOrder,
  onLogout,
}: MemberPageProps) {
  const [activeSection, setActiveSection] =
    useState<MemberSectionKey>(initialSection)
  const [orderTab, setOrderTab] = useState<'history' | 'completed'>('history')
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null)

  // State cập nhật hồ sơ
  const [hoTen, setHoTen] = useState(currentUser.hoTen)
  const [soDienThoai, setSoDienThoai] = useState(currentUser.soDienThoai)
  const [diaChi, setDiaChi] = useState(currentUser.diaChi)

  // State đổi mật khẩu
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwdError, setPwdError] = useState('')

  const myOrders = orders.filter((o) => o.userId === currentUser.id)
  const visibleOrders =
    orderTab === 'completed'
      ? myOrders.filter((o) => o.trangThai === 'da_di_tour')
      : myOrders

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    onUpdateProfile({
      hoTen: hoTen.trim(),
      soDienThoai: soDienThoai.trim(),
      diaChi: diaChi.trim(),
    })
  }

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault()
    setPwdError('')
    if (newPassword.length < 6) {
      setPwdError('Mật khẩu mới phải có ít nhất 6 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Mật khẩu xác nhận không khớp.')
      return
    }
    setOldPassword('')
    setNewPassword('')
    setConfirmPassword('')
    onChangePassword()
  }

  return (
    <main className="page-main">
      <div className="container">
        <div className="member-layout">
          {/* Menu trái theo đúng mẫu trang 3 */}
          <aside className="card member-sidebar-card" aria-label="Menu tài khoản">
            <button
              type="button"
              className={`client-sidebar-item ${activeSection === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveSection('profile')}
            >
              Hồ sơ cá nhân
            </button>
            <button
              type="button"
              className={`client-sidebar-item ${activeSection === 'edit-profile' ? 'active' : ''}`}
              onClick={() => setActiveSection('edit-profile')}
            >
              Cập nhật hồ sơ
            </button>
            <button
              type="button"
              className={`client-sidebar-item ${activeSection === 'change-password' ? 'active' : ''}`}
              onClick={() => setActiveSection('change-password')}
            >
              Đổi mật khẩu
            </button>
            <button
              type="button"
              className={`client-sidebar-item ${activeSection === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveSection('orders')}
            >
              Đơn đặt tour
            </button>
            <button
              type="button"
              className="client-sidebar-item"
              onClick={onLogout}
            >
              Đăng xuất
            </button>
          </aside>

          {/* Nội dung chính bên phải */}
          <section>
            {activeSection === 'orders' && (
              <>
                <h1 className="page-title">Đơn đặt tour của tôi</h1>

                <div className="tabs-row">
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      orderTab === 'history' ? 'btn-primary' : 'btn-outline'
                    }`}
                    onClick={() => setOrderTab('history')}
                  >
                    Lịch sử đặt
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      orderTab === 'completed' ? 'btn-primary' : 'btn-outline'
                    }`}
                    onClick={() => setOrderTab('completed')}
                  >
                    Tour đã đi
                  </button>
                </div>

                <div className="status-legend">
                  Theo dõi trạng thái: Chờ xác nhận → Đã xác nhận → Đã đặt cọc →
                  Đã thanh toán → Đã đi tour
                </div>

                {visibleOrders.length === 0 ? (
                  <div className="card empty-state-box">
                    {orderTab === 'completed'
                      ? 'Bạn chưa có tour nào đã hoàn thành.'
                      : 'Bạn chưa có đơn đặt tour nào.'}
                  </div>
                ) : (
                  <div className="orders-list">
                    {visibleOrders.map((order) => {
                      const statusMeta = ORDER_STATUS_META[order.trangThai]
                      const canCancel =
                        order.trangThai === 'cho_xac_nhan' ||
                        order.trangThai === 'da_xac_nhan'
                      const daThu = order.thanhToanList.reduce(
                        (sum, item) => sum + item.soTien,
                        0,
                      )
                      const isExpanded = expandedOrderId === order.id

                      return (
                        <div key={order.id} className="card">
                          <div className="order-row-card">
                            <div
                              className="order-code"
                              style={{ cursor: 'pointer' }}
                              onClick={() =>
                                setExpandedOrderId(isExpanded ? null : order.id)
                              }
                              title="Nhấn để xem chi tiết thanh toán"
                            >
                              {order.maDon}
                            </div>
                            <div className="order-tour-name">
                              {order.tenTour}
                            </div>
                            <div className="order-date">{order.ngayDat}</div>
                            <div className="order-price-meta">
                              {order.soKhach} khách ·{' '}
                              {formatCurrencyVND(order.tongTien)}
                            </div>
                            <div>
                              <span
                                className={`status-badge ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                gap: 8,
                              }}
                            >
                              {canCancel ? (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => onCancelOrder(order.id)}
                                >
                                  Hủy đặt tour
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-ghost-border btn-sm"
                                  onClick={() =>
                                    setExpandedOrderId(
                                      isExpanded ? null : order.id,
                                    )
                                  }
                                >
                                  {isExpanded ? 'Thu gọn' : 'Chi tiết'}
                                </button>
                              )}
                            </div>
                          </div>

                          {isExpanded && (
                            <div
                              style={{
                                padding: '12px 20px 16px',
                                borderTop: '1px solid var(--border-light)',
                                background: 'var(--surface-subtle)',
                                borderRadius: '0 0 14px 14px',
                                fontSize: 13,
                                color: 'var(--text-secondary)',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: 20,
                                  marginBottom: 8,
                                }}
                              >
                                <span>
                                  <strong>Khởi hành:</strong>{' '}
                                  {order.ngayKhoiHanh}
                                </span>
                                <span>
                                  <strong>Cập nhật gần nhất:</strong>{' '}
                                  {order.ngayCapNhatGanNhat ?? order.ngayDat}
                                </span>
                                <span>
                                  <strong>Đã thu:</strong>{' '}
                                  {formatCurrencyVND(daThu)}
                                </span>
                                <span>
                                  <strong>Còn lại:</strong>{' '}
                                  {formatCurrencyVND(
                                    Math.max(0, order.tongTien - daThu),
                                  )}
                                </span>
                              </div>
                              {order.thanhToanList.length > 0 ? (
                                <div>
                                  <strong>Lịch sử thanh toán:</strong>{' '}
                                  {order.thanhToanList
                                    .map(
                                      (p) =>
                                        `${p.ngayNhan}: ${formatCurrencyVND(p.soTien)} (${p.loai === 'dat_coc' ? 'Đặt cọc' : 'Thanh toán'})`,
                                    )
                                    .join(' · ')}
                                </div>
                              ) : (
                                <div>Chưa ghi nhận khoản thanh toán nào.</div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}

            {activeSection === 'profile' && (
              <>
                <h1 className="page-title">Hồ sơ cá nhân</h1>
                <div className="card profile-card">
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
                        {currentUser.role === 'admin'
                          ? 'Quản trị viên'
                          : 'Khách thành viên'}
                      </div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div className="field-label">Địa chỉ liên hệ</div>
                      <div style={{ fontWeight: 600, marginTop: 4 }}>
                        {currentUser.diaChi}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: 20 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setActiveSection('edit-profile')}
                    >
                      Chỉnh sửa hồ sơ
                    </button>
                  </div>
                </div>
              </>
            )}

            {activeSection === 'edit-profile' && (
              <>
                <h1 className="page-title">Cập nhật hồ sơ</h1>
                <form
                  className="card profile-card booking-form"
                  style={{ maxWidth: 540 }}
                  onSubmit={handleSaveProfile}
                >
                  <div className="field-group">
                    <label className="field-label" htmlFor="prof-name">
                      Họ và tên
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      className="input-control"
                      value={hoTen}
                      onChange={(e) => setHoTen(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="prof-phone">
                      Số điện thoại
                    </label>
                    <input
                      id="prof-phone"
                      type="tel"
                      required
                      className="input-control"
                      value={soDienThoai}
                      onChange={(e) => setSoDienThoai(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="prof-address">
                      Địa chỉ liên hệ
                    </label>
                    <input
                      id="prof-address"
                      type="text"
                      required
                      className="input-control"
                      value={diaChi}
                      onChange={(e) => setDiaChi(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Lưu thay đổi
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setActiveSection('profile')}
                    >
                      Hủy
                    </button>
                  </div>
                </form>
              </>
            )}

            {activeSection === 'change-password' && (
              <>
                <h1 className="page-title">Đổi mật khẩu</h1>
                <form
                  className="card profile-card booking-form"
                  style={{ maxWidth: 460 }}
                  onSubmit={handleSavePassword}
                >
                  <div className="field-group">
                    <label className="field-label" htmlFor="pwd-old">
                      Mật khẩu hiện tại
                    </label>
                    <input
                      id="pwd-old"
                      type="password"
                      required
                      className="input-control"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="pwd-new">
                      Mật khẩu mới
                    </label>
                    <input
                      id="pwd-new"
                      type="password"
                      required
                      className="input-control"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="pwd-confirm">
                      Xác nhận mật khẩu mới
                    </label>
                    <input
                      id="pwd-confirm"
                      type="password"
                      required
                      className="input-control"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  {pwdError && (
                    <div style={{ color: '#b91c1c', fontSize: 13 }}>
                      {pwdError}
                    </div>
                  )}
                  <div>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Cập nhật mật khẩu
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
