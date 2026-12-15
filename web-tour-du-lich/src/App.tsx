import { useEffect, useState } from 'react'
import { AuthModal } from './components/AuthModal'
import { Navbar, type PublicNavKey } from './components/Navbar'
import { INITIAL_ORDERS, INITIAL_TOURS, INITIAL_USERS } from './data/mockData'
import { AdminPage } from './pages/AdminPage'
import { MemberPage } from './pages/MemberPage'
import { TourDetailPage } from './pages/TourDetailPage'
import { TourListPage } from './pages/TourListPage'
import type { BookingOrder, OrderStatus, Tour, UserProfile } from './types/tour'
import { getTodayDdmmyyyy } from './utils/format'

type AppScreen = 'tour-list' | 'tour-detail' | 'member' | 'admin'

export function App() {
  const [screen, setScreen] = useState<AppScreen>('tour-list')
  const [selectedTourId, setSelectedTourId] = useState<string>(
    INITIAL_TOURS[0].id,
  )

  const [tours, setTours] = useState<Tour[]>(INITIAL_TOURS)
  const [orders, setOrders] = useState<BookingOrder[]>(INITIAL_ORDERS)
  const [users, setUsers] = useState<UserProfile[]>(INITIAL_USERS)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)

  const [authModalMode, setAuthModalMode] = useState<
    'login' | 'register' | 'forgot' | null
  >(null)

  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(
    null,
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = (message: string, isError = false) => {
    setToast({ message, isError })
  }

  const demoMember =
    users.find((u) => u.role === 'member' && !u.biKhoa) ?? INITIAL_USERS[0]
  const demoAdmin =
    users.find((u) => u.role === 'admin' && !u.biKhoa) ?? INITIAL_USERS[3]

  const selectedTour =
    tours.find((t) => t.id === selectedTourId) ?? tours[0]

  const handlePublicNavigate = (target: PublicNavKey) => {
    if (target === 'home' || target === 'tours') {
      setScreen('tour-list')
      return
    }
    if (target === 'my-orders') {
      if (!currentUser) {
        setAuthModalMode('login')
        notify('Vui lòng đăng nhập để xem đơn đặt tour của bạn.')
        return
      }
      setScreen('member')
    }
  }

  const handleLoginSubmit = (email: string, _password: string) => {
    const matched = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase(),
    )
    if (matched) {
      if (matched.biKhoa) {
        notify('Tài khoản này hiện đang bị khóa.', true)
        return
      }
      setCurrentUser(matched)
      setAuthModalMode(null)
      notify(`Xin chào, ${matched.hoTen}!`)
      if (matched.role === 'admin') {
        setScreen('admin')
      }
      return
    }
    // Cho phép đăng nhập thử với email bất kỳ dưới vai trò thành viên
    const fallbackUser: UserProfile = {
      ...demoMember,
      email,
    }
    setCurrentUser(fallbackUser)
    setAuthModalMode(null)
    notify(`Đăng nhập thành công (${email})`)
  }

  const handleRegisterSubmit = (data: {
    hoTen: string
    email: string
    soDienThoai: string
    password: string
  }) => {
    const exists = users.some(
      (u) => u.email.toLowerCase() === data.email.toLowerCase(),
    )
    if (exists) {
      notify('Email này đã được đăng ký trước đó.', true)
      return
    }
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      hoTen: data.hoTen,
      email: data.email,
      soDienThoai: data.soDienThoai,
      diaChi: 'Chưa cập nhật',
      role: 'member',
      biKhoa: false,
      ngayTao: getTodayDdmmyyyy(),
    }
    setUsers((prev) => [newUser, ...prev])
    setCurrentUser(newUser)
    setAuthModalMode(null)
    notify('Đăng ký tài khoản thành công!')
  }

  const handleQuickDemoLogin = (role: 'member' | 'admin') => {
    const targetUser = role === 'admin' ? demoAdmin : demoMember
    setCurrentUser(targetUser)
    setAuthModalMode(null)
    notify(`Đã đăng nhập tài khoản mẫu: ${targetUser.hoTen}`)
    if (role === 'admin') {
      setScreen('admin')
    }
  }

  const handleLogout = () => {
    setCurrentUser(null)
    setScreen('tour-list')
    notify('Bạn đã đăng xuất.')
  }

  const handleSubmitBooking = (payload: {
    tourId: string
    ngayKhoiHanh: string
    soKhach: number
    hoTen: string
    soDienThoai: string
    email: string
    diaChi: string
  }) => {
    if (!currentUser) {
      setAuthModalMode('login')
      return
    }

    const tour = tours.find((t) => t.id === payload.tourId)
    if (!tour || tour.soChoConLai < payload.soKhach) {
      notify('Số chỗ còn lại không đủ cho đơn đặt này.', true)
      return
    }

    const codeNum = String(orders.length + 261208)
    const newOrder: BookingOrder = {
      id: `ord-${Date.now()}`,
      maDon: `TDL-${codeNum}`,
      tourId: tour.id,
      tenTour: tour.tenTour,
      diemDen: tour.diemDen,
      ngayKhoiHanh: payload.ngayKhoiHanh,
      ngayDat: getTodayDdmmyyyy(),
      userId: currentUser.id,
      khachHang: payload.hoTen,
      soDienThoai: payload.soDienThoai,
      email: payload.email,
      diaChi: payload.diaChi,
      soKhach: payload.soKhach,
      donGiaLucDat: tour.gia,
      tongTien: tour.gia * payload.soKhach,
      trangThai: 'cho_xac_nhan',
      thanhToanList: [],
    }

    setOrders((prev) => [newOrder, ...prev])
    setTours((prev) =>
      prev.map((t) =>
        t.id === tour.id
          ? { ...t, soChoConLai: Math.max(0, t.soChoConLai - payload.soKhach) }
          : t,
      ),
    )
    notify(`Đặt tour thành công! Mã đơn của bạn là ${newOrder.maDon}.`)
    setScreen('member')
  }

  const handleCancelOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId)
    if (!target) return
    if (
      target.trangThai !== 'cho_xac_nhan' &&
      target.trangThai !== 'da_xac_nhan'
    ) {
      notify('Không thể hủy đơn ở trạng thái hiện tại.', true)
      return
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, trangThai: 'da_huy' } : o,
      ),
    )
    setTours((prev) =>
      prev.map((t) =>
        t.id === target.tourId
          ? {
              ...t,
              soChoConLai: Math.min(t.soChoToiDa, t.soChoConLai + target.soKhach),
            }
          : t,
      ),
    )
    notify(`Đã hủy đơn ${target.maDon} và hoàn trả ${target.soKhach} chỗ.`)
  }

  const handleAdminTransitionOrder = (
    orderId: string,
    nextStatus: OrderStatus,
    payment?: {
      loai: 'dat_coc' | 'thanh_toan'
      soTien: number
      ngayNhan: string
      ghiChu: string
    },
  ) => {
    const target = orders.find((o) => o.id === orderId)
    if (!target) return

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o
        return {
          ...o,
          trangThai: nextStatus,
          thanhToanList: payment
            ? [
                ...o.thanhToanList,
                {
                  id: `pay-${Date.now()}`,
                  ...payment,
                },
              ]
            : o.thanhToanList,
        }
      }),
    )

    if (nextStatus === 'da_huy' && target.trangThai !== 'da_huy') {
      setTours((prev) =>
        prev.map((t) =>
          t.id === target.tourId
            ? {
                ...t,
                soChoConLai: Math.min(
                  t.soChoToiDa,
                  t.soChoConLai + target.soKhach,
                ),
              }
            : t,
        ),
      )
    }

    notify(`Đã cập nhật trạng thái đơn ${target.maDon}.`)
  }

  const handleUpdateProfile = (data: {
    hoTen: string
    soDienThoai: string
    diaChi: string
  }) => {
    if (!currentUser) return
    const updated: UserProfile = { ...currentUser, ...data }
    setCurrentUser(updated)
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
    notify('Đã cập nhật thông tin hồ sơ.')
  }

  const handleToggleLockUser = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, biKhoa: !u.biKhoa } : u)),
    )
    notify('Đã cập nhật trạng thái tài khoản.')
  }

  const handleToggleUserRole = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, role: u.role === 'admin' ? 'member' : 'admin' }
          : u,
      ),
    )
    notify('Đã thay đổi vai trò người dùng.')
  }

  const handleSaveTour = (tourData: Omit<Tour, 'id'> & { id?: string }) => {
    if (tourData.id) {
      setTours((prev) =>
        prev.map((t) =>
          t.id === tourData.id ? { ...t, ...tourData, id: t.id } : t,
        ),
      )
      notify('Đã cập nhật thông tin tour.')
    } else {
      const created: Tour = {
        ...tourData,
        id: `tour-${Date.now()}`,
      }
      setTours((prev) => [created, ...prev])
      notify('Đã thêm tour mới thành công.')
    }
  }

  const handleDeleteTour = (tourId: string) => {
    setTours((prev) =>
      prev.map((t) => (t.id === tourId ? { ...t, daXoaMem: true } : t)),
    )
    notify('Đã xóa tour khỏi danh sách mở bán.')
  }

  const jumpToScreenPreview = (target: AppScreen) => {
    if (target === 'member' && !currentUser) {
      setCurrentUser(demoMember)
    }
    if (target === 'admin' && (!currentUser || currentUser.role !== 'admin')) {
      setCurrentUser(demoAdmin)
    }
    setScreen(target)
  }

  const activeNav: PublicNavKey =
    screen === 'member'
      ? 'my-orders'
      : screen === 'tour-detail'
        ? 'tours'
        : 'home'

  return (
    <div className="app-shell">
      {screen !== 'admin' && (
        <Navbar
          activeNav={activeNav}
          currentUser={currentUser}
          onNavigate={handlePublicNavigate}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onLogout={handleLogout}
          onOpenAdmin={() => setScreen('admin')}
        />
      )}

      {screen === 'tour-list' && (
        <TourListPage
          tours={tours}
          onSelectTour={(tourId) => {
            setSelectedTourId(tourId)
            setScreen('tour-detail')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}

      {screen === 'tour-detail' && selectedTour && (
        <TourDetailPage
          key={`${selectedTour.id}-${currentUser?.id ?? 'guest'}`}
          tour={selectedTour}
          currentUser={currentUser}
          onBack={() => setScreen('tour-list')}
          onRequireLogin={() => {
            notify('Vui lòng đăng nhập để gửi đơn đặt tour.')
            setAuthModalMode('login')
          }}
          onSubmitBooking={handleSubmitBooking}
        />
      )}

      {screen === 'member' && (
        <MemberPage
          currentUser={currentUser ?? demoMember}
          orders={orders}
          onUpdateProfile={handleUpdateProfile}
          onChangePassword={() => notify('Đã đổi mật khẩu thành công.')}
          onCancelOrder={handleCancelOrder}
          onLogout={handleLogout}
        />
      )}

      {screen === 'admin' && (
        <AdminPage
          currentUser={currentUser?.role === 'admin' ? currentUser : demoAdmin}
          tours={tours}
          orders={orders}
          users={users}
          onTransitionOrder={handleAdminTransitionOrder}
          onToggleLockUser={handleToggleLockUser}
          onToggleUserRole={handleToggleUserRole}
          onSaveTour={handleSaveTour}
          onDeleteTour={handleDeleteTour}
          onGoPublicSite={() => setScreen('tour-list')}
          onLogout={handleLogout}
        />
      )}

      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSwitchMode={(mode) => setAuthModalMode(mode)}
          onLoginSubmit={handleLoginSubmit}
          onRegisterSubmit={handleRegisterSubmit}
          onQuickDemoLogin={handleQuickDemoLogin}
        />
      )}

      {toast && (
        <div
          className={`toast-banner ${toast.isError ? 'error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}

      {/* Thanh chuyển nhanh 4 màn hình mẫu để kiểm tra giao diện */}
      <div className="preview-switcher" aria-label="Chuyển nhanh màn hình mẫu">
        <span className="preview-switcher-label">Màn hình:</span>
        <button
          type="button"
          className={`preview-chip ${screen === 'tour-list' ? 'active' : ''}`}
          onClick={() => jumpToScreenPreview('tour-list')}
        >
          1. Tìm tour
        </button>
        <button
          type="button"
          className={`preview-chip ${screen === 'tour-detail' ? 'active' : ''}`}
          onClick={() => jumpToScreenPreview('tour-detail')}
        >
          2. Chi tiết & Đặt
        </button>
        <button
          type="button"
          className={`preview-chip ${screen === 'member' ? 'active' : ''}`}
          onClick={() => jumpToScreenPreview('member')}
        >
          3. Đơn của tôi
        </button>
        <button
          type="button"
          className={`preview-chip ${screen === 'admin' ? 'active' : ''}`}
          onClick={() => jumpToScreenPreview('admin')}
        >
          4. Quản trị
        </button>
      </div>
    </div>
  )
}

export default App
