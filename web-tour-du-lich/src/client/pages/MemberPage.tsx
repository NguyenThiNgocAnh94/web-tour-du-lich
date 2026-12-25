import { useState } from 'react'
import {
  getDaysUntilDeparture,
  getWaitlistPosition,
  isOrderPendingConfirmationOrPayment,
} from '../../shared/lib/waitlistEngine'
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
  onConfirmAndPayOrder: (
    orderId: string,
    action: 'confirm_only' | 'deposit' | 'confirm_and_pay_full',
  ) => void
  onLogout: () => void
}

export function MemberPage({
  currentUser,
  orders,
  initialSection = 'orders',
  onUpdateProfile,
  onChangePassword,
  onCancelOrder,
  onConfirmAndPayOrder,
  onLogout,
}: MemberPageProps) {
  const [activeSection, setActiveSection] =
    useState<MemberSectionKey>(initialSection)
  const [orderTab, setOrderTab] = useState<'history' | 'waitlist' | 'completed'>(
    'history',
  )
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
  const myWaitlistOrders = myOrders.filter((o) => o.trangThai === 'danh_sach_cho')
  const visibleOrders =
    orderTab === 'completed'
      ? myOrders.filter((o) => o.trangThai === 'da_di_tour')
      : orderTab === 'waitlist'
        ? myWaitlistOrders
        : myOrders.filter((o) => o.trangThai !== 'danh_sach_cho')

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
                      orderTab === 'waitlist' ? 'btn-primary' : 'btn-outline'
                    }`}
                    onClick={() => setOrderTab('waitlist')}
                  >
                    Danh sách chờ ({myWaitlistOrders.length})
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
                  Quy định: Đặt cọc trước và xác nhận đi tour + thanh toán đủ trước
                  ngày khởi hành 2 ngày. Quá hạn sẽ mất cọc và tự động chuyển chỗ cho
                  Danh sách chờ.
                </div>

                {visibleOrders.length === 0 ? (
                  <div className="card empty-state-box">
                    {orderTab === 'completed'
                      ? 'Bạn chưa có tour nào đã hoàn thành.'
                      : orderTab === 'waitlist'
                        ? 'Bạn chưa có đăng ký nào trong danh sách chờ.'
                        : 'Bạn chưa có đơn đặt tour nào.'}
                  </div>
                ) : (
                  <div className="orders-list">
                    {visibleOrders.map((order) => {
                      const statusMeta = ORDER_STATUS_META[order.trangThai]
                      const isWaitlist = order.trangThai === 'danh_sach_cho'
                      const waitlistPos = isWaitlist
                        ? getWaitlistPosition(orders, order)
                        : 0
                      const canCancel =
                        isWaitlist ||
                        order.trangThai === 'cho_xac_nhan' ||
                        order.trangThai === 'da_xac_nhan'
                      const daThu = order.thanhToanList.reduce(
                        (sum, item) => sum + item.soTien,
                        0,
                      )
                      const conLai = Math.max(0, order.tongTien - daThu)
                      const needsConfirmOrPay =
                        isOrderPendingConfirmationOrPayment(order)
                      const daysUntil = getDaysUntilDeparture(order.ngayKhoiHanh)
                      const canDeposit =
                        order.trangThai === 'cho_xac_nhan' ||
                        order.trangThai === 'da_xac_nhan'
                      const canConfirmAndPay =
                        order.trangThai === 'cho_xac_nhan' ||
                        order.trangThai === 'da_xac_nhan' ||
                        order.trangThai === 'da_dat_coc' ||
                        (order.trangThai === 'da_thanh_toan' && !order.xacNhanDiTour)
                      const isExpanded =
                        expandedOrderId === order.id || needsConfirmOrPay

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
                              {isWaitlist && waitlistPos > 0 && (
                                <div style={{ fontSize: 12, color: '#6d28d9', fontWeight: 600 }}>
                                  Thứ tự chờ: #{waitlistPos} · Khởi hành {order.ngayKhoiHanh}
                                </div>
                              )}
                            </div>
                            <div className="order-date">{order.ngayDat}</div>
                            <div className="order-price-meta">
                              {order.soKhach} khách ·{' '}
                              {formatCurrencyVND(order.tongTien)}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <span
                                className={`status-badge ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                              {order.xacNhanDiTour &&
                                order.trangThai !== 'da_huy' &&
                                order.trangThai !== 'mat_coc' && (
                                  <span style={{ fontSize: 11, color: '#15803d', fontWeight: 600 }}>
                                    ✓ Đã xác nhận đi tour
                                  </span>
                                )}
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                gap: 8,
                                flexWrap: 'wrap',
                              }}
                            >
                              {canCancel ? (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => onCancelOrder(order.id)}
                                >
                                  {isWaitlist ? 'Hủy đăng ký chờ' : 'Hủy đặt tour'}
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

                          {needsConfirmOrPay && (
                            <div
                              style={{
                                padding: '12px 20px',
                                borderTop: '1px solid #fcd34d',
                                background: '#fef3c7',
                                color: '#92400e',
                                fontSize: 13,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 12,
                                flexWrap: 'wrap',
                              }}
                            >
                              <div>
                                <strong>
                                  Cảnh báo xác nhận trước khởi hành (
                                  {daysUntil !== null && daysUntil >= 0
                                    ? `còn ${daysUntil} ngày`
                                    : 'đã sát/quá ngày khởi hành'}
                                  ):
                                </strong>{' '}
                                Vui lòng xác nhận sẽ đi và thanh toán đủ{' '}
                                <strong>{formatCurrencyVND(conLai)}</strong>, nếu
                                không sẽ bị <strong>mất cọc</strong> và chuyển chỗ
                                cho danh sách chờ.
                              </div>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {canConfirmAndPay && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-xs"
                                    onClick={() =>
                                      onConfirmAndPayOrder(
                                        order.id,
                                        conLai > 0
                                          ? 'confirm_and_pay_full'
                                          : 'confirm_only',
                                      )
                                    }
                                  >
                                    {conLai > 0
                                      ? 'Xác nhận đi & Thanh toán đủ'
                                      : 'Xác nhận sẽ đi tour'}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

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
                                  {formatCurrencyVND(conLai)}
                                </span>
                              </div>
                              {order.thanhToanList.length > 0 ? (
                                <div style={{ marginBottom: 10 }}>
                                  <strong>Lịch sử thanh toán:</strong>{' '}
                                  {order.thanhToanList
                                    .map(
                                      (p) =>
                                        `${p.ngayNhan}: ${formatCurrencyVND(p.soTien)} (${p.loai === 'dat_coc' ? 'Đặt cọc' : 'Thanh toán'})`,
                                    )
                                    .join(' · ')}
                                </div>
                              ) : (
                                <div style={{ marginBottom: 10 }}>
                                  {isWaitlist
                                    ? 'Đơn đang nằm trong Danh sách chờ (chưa giữ chỗ chính thức và chưa thu tiền).'
                                    : 'Chưa ghi nhận khoản thanh toán nào.'}
                                </div>
                              )}

                              {!isWaitlist &&
                                order.trangThai !== 'da_huy' &&
                                order.trangThai !== 'mat_coc' &&
                                order.trangThai !== 'da_di_tour' && (
                                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                    {canDeposit && daThu === 0 && (
                                      <button
                                        type="button"
                                        className="btn btn-outline btn-xs"
                                        onClick={() =>
                                          onConfirmAndPayOrder(order.id, 'deposit')
                                        }
                                      >
                                        Đặt cọc trước 30% (
                                        {formatCurrencyVND(
                                          Math.round(order.tongTien * 0.3),
                                        )}
                                        )
                                      </button>
                                    )}
                                    {canConfirmAndPay && (
                                      <button
                                        type="button"
                                        className="btn btn-primary btn-xs"
                                        onClick={() =>
                                          onConfirmAndPayOrder(
                                            order.id,
                                            conLai > 0
                                              ? 'confirm_and_pay_full'
                                              : 'confirm_only',
                                          )
                                        }
                                      >
                                        {conLai > 0
                                          ? 'Xác nhận sẽ đi & Thanh toán đủ'
                                          : 'Xác nhận sẽ đi tour'}
                                      </button>
                                    )}
                                  </div>
                                )}

                              {order.trangThai === 'mat_coc' && (
                                <div style={{ color: '#b91c1c', fontWeight: 600 }}>
                                  Đơn đã bị mất cọc do không xác nhận và thanh toán
                                  đủ trước ngày khởi hành 2 ngày; chỗ trống đã được
                                  chuyển cho danh sách chờ.
                                </div>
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
