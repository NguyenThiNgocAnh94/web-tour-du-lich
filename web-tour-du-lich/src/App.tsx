import { useEffect, useState } from 'react'
import { AdminGuard } from './admin/components/AdminGuard'
import type {
  AdminAddPaymentPayload,
  AdminOrderUpdatePayload,
} from './admin/components/AdminOrderDetailModal'
import type { AdminSectionKey } from './admin/layouts/AdminLayout'
import { AdminForbiddenPage } from './admin/pages/AdminForbiddenPage'
import { AdminPage } from './admin/pages/AdminPage'
import { ClientAuthGuard } from './client/components/ClientAuthGuard'
import type { ClientNavKey } from './client/components/ClientNavbar'
import { ClientLayout } from './client/layouts/ClientLayout'
import { ClientLoginPage } from './client/pages/ClientLoginPage'
import { MemberPage } from './client/pages/MemberPage'
import { TourDetailPage } from './client/pages/TourDetailPage'
import { TourListPage } from './client/pages/TourListPage'
import {
  apiAdminRequest,
  apiCreateAdminAccount,
  apiLogin,
  apiRegister,
} from './shared/lib/adminApiClient'
import {
  loadOrdersStore,
  loadToursStore,
  loadUsersStore,
  saveOrdersStore,
  saveToursStore,
  saveUsersStore,
} from './shared/lib/appStore'
import { navigateTo, parsePathname, type AppRoute } from './shared/lib/router'
import {
  ORDER_FLOW_STEPS,
  type BookingOrder,
  type OrderStatus,
  type Tour,
  type UserProfile,
} from './shared/types/tour'
import { getTodayDdmmyyyy } from './shared/utils/format'

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parsePathname(window.location.pathname),
  )
  const [selectedTourId, setSelectedTourId] = useState<string>(
    () => loadToursStore()[0]?.id ?? 'tour-1',
  )

  const [tours, setTours] = useState<Tour[]>(() => loadToursStore())
  const [orders, setOrders] = useState<BookingOrder[]>(() => loadOrdersStore())
  const [users, setUsers] = useState<UserProfile[]>(() => loadUsersStore())
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [authToken, setAuthToken] = useState<string | null>(null)
  const [switcherOpen, setSwitcherOpen] = useState(false)

  const [toast, setToast] = useState<{
    message: string
    isError?: boolean
  } | null>(null)

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathname(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = (message: string, isError = false) => {
    setToast({ message, isError })
  }

  const demoMember =
    users.find((u) => u.role === 'member' && !u.biKhoa) ?? users[0]
  const demoAdmin =
    users.find((u) => u.role === 'admin' && !u.biKhoa) ?? users[3]

  const activeTourId =
    route.area === 'client' && route.page === 'tour-detail'
      ? route.tourId
      : selectedTourId

  const selectedTour = tours.find((t) => t.id === activeTourId) ?? tours[0]

  const selectedTourPendingSeats = selectedTour
    ? orders
        .filter(
          (o) =>
            o.tourId === selectedTour.id && o.trangThai === 'cho_xac_nhan',
        )
        .reduce((sum, o) => sum + o.soKhach, 0)
    : 0

  // Đăng nhập chung (/login): kiểm tra email đã tồn tại trong dữ liệu; nếu chưa có -> "Gmail không tồn tại"
  const handleClientLoginSubmit = async (
    email: string,
    password: string,
  ): Promise<string | null> => {
    const res = await apiLogin({ email, password, portal: 'unified' })
    if (res.status !== 503) {
      if (!res.ok || !res.user) {
        const msg = res.message ?? 'Gmail không tồn tại'
        notify(msg, true)
        return msg
      }
      setCurrentUser(res.user)
      setAuthToken(res.token ?? null)
      notify(`Xin chào, ${res.user.hoTen}!`)
      if (res.user.role === 'admin') {
        navigateTo('/admin/reports')
      } else {
        navigateTo('/member')
      }
      return null
    }

    const matched = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase(),
    )
    if (!matched) {
      const msg = 'Gmail không tồn tại'
      notify(msg, true)
      return msg
    }
    if (matched.biKhoa) {
      const msg = 'Tài khoản này hiện đang bị khóa.'
      notify(msg, true)
      return msg
    }
    if (matched.role === 'admin') {
      if (password !== '12345@') {
        const msg = 'Mật khẩu quản trị không chính xác.'
        notify(msg, true)
        return msg
      }
      setCurrentUser(matched)
      setAuthToken(null)
      notify(`Đã vào Cổng Quản trị: ${matched.hoTen}`)
      navigateTo('/admin/reports')
      return null
    }
    setCurrentUser(matched)
    setAuthToken(null)
    notify(`Xin chào, ${matched.hoTen}!`)
    navigateTo('/member')
    return null
  }

  const handleClientRegisterSubmit = async (data: {
    hoTen: string
    email: string
    soDienThoai: string
    diaChi: string
    password: string
  }): Promise<string | null> => {
    const res = await apiRegister(data)
    if (res.status !== 503) {
      if (!res.ok || !res.user) {
        const msg = res.message ?? 'Đăng ký thất bại.'
        notify(msg, true)
        return msg
      }
      const nextUsers = [res.user, ...users]
      setUsers(nextUsers)
      saveUsersStore(nextUsers)
      setCurrentUser(res.user)
      setAuthToken(res.token ?? null)
      notify('Đăng ký tài khoản thành công! Bạn đã được đăng nhập.')
      navigateTo('/member')
      return null
    }

    const exists = users.some(
      (u) => u.email.toLowerCase() === data.email.toLowerCase(),
    )
    if (exists) {
      const msg = 'Email này đã được đăng ký trước đó.'
      notify(msg, true)
      return msg
    }
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      hoTen: data.hoTen,
      email: data.email,
      soDienThoai: data.soDienThoai,
      diaChi: data.diaChi,
      role: 'member',
      biKhoa: false,
      ngayTao: getTodayDdmmyyyy(),
    }
    const nextUsers = [newUser, ...users]
    setUsers(nextUsers)
    saveUsersStore(nextUsers)
    setCurrentUser(newUser)
    setAuthToken(null)
    notify('Đăng ký tài khoản thành công!')
    navigateTo('/member')
    return null
  }

  const handleQuickCustomerDemoLogin = async () => {
    await handleClientLoginSubmit(demoMember.email, 'demo1234')
  }

  const handleClientLogout = () => {
    setCurrentUser(null)
    setAuthToken(null)
    notify('Bạn đã đăng xuất.')
    navigateTo('/')
  }

  const handleAdminLogout = () => {
    setCurrentUser(null)
    setAuthToken(null)
    notify('Đã đăng xuất khỏi Cổng Quản trị.')
    navigateTo('/login')
  }

  const handleSubmitBooking = (payload: {
    tourId: string
    ngayKhoiHanh: string
    soKhach: number
    hoTen: string
    soDienThoai: string
    email: string
    diaChi: string
    ghiChu: string
  }) => {
    if (!currentUser) {
      navigateTo('/login')
      return
    }
    if (currentUser.role === 'admin') {
      notify(
        'Tài khoản Admin không đặt tour trực tiếp. Hãy chuyển sang tài khoản Khách hàng tại /login.',
        true,
      )
      return
    }

    const tour = tours.find((t) => t.id === payload.tourId)
    if (!tour || tour.soChoConLai < payload.soKhach) {
      notify('Số chỗ còn lại không đủ cho đơn đặt này.', true)
      return
    }

    const codeNum = String(orders.length + 261208)
    const today = getTodayDdmmyyyy()
    const newOrder: BookingOrder = {
      id: `ord-${Date.now()}`,
      maDon: `TDL-${codeNum}`,
      tourId: tour.id,
      tenTour: tour.tenTour,
      diemDen: tour.diemDen,
      ngayKhoiHanh: payload.ngayKhoiHanh,
      ngayDat: today,
      userId: currentUser.id,
      khachHang: payload.hoTen,
      soDienThoai: payload.soDienThoai,
      email: payload.email,
      diaChi: payload.diaChi,
      soKhach: payload.soKhach,
      donGiaLucDat: tour.gia,
      tongTien: tour.gia * payload.soKhach,
      trangThai: 'cho_xac_nhan',
      ngayCapNhatGanNhat: today,
      ghiChu: payload.ghiChu || undefined,
      thanhToanList: [],
      lichSuTrangThai: [
        {
          id: `hist-${Date.now()}`,
          tuTrangThai: null,
          denTrangThai: 'cho_xac_nhan',
          nguoiDoi: `${currentUser.hoTen} (Khách hàng)`,
          thoiGian: today,
          lyDo: 'Khách hàng tạo đơn đặt tour mới',
        },
      ],
    }

    const nextOrders = [newOrder, ...orders]
    const nextTours = tours.map((t) =>
      t.id === tour.id
        ? { ...t, soChoConLai: Math.max(0, t.soChoConLai - payload.soKhach) }
        : t,
    )
    setOrders(nextOrders)
    setTours(nextTours)
    saveOrdersStore(nextOrders)
    saveToursStore(nextTours)
    notify(`Đặt tour thành công! Mã đơn của bạn là ${newOrder.maDon}.`)
    navigateTo('/member')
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

    const actorName = currentUser?.hoTen ?? target.khachHang
    const today = getTodayDdmmyyyy()
    const nextOrders = orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            trangThai: 'da_huy' as const,
            ngayCapNhatGanNhat: today,
            lichSuTrangThai: [
              ...(o.lichSuTrangThai ?? []),
              {
                id: `hist-${Date.now()}`,
                tuTrangThai: o.trangThai,
                denTrangThai: 'da_huy' as const,
                nguoiDoi: `${actorName} (Khách hàng)`,
                thoiGian: today,
                lyDo: 'Khách hàng yêu cầu hủy đặt tour',
              },
            ],
          }
        : o,
    )
    const nextTours = tours.map((t) =>
      t.id === target.tourId
        ? {
            ...t,
            soChoConLai: Math.min(t.soChoToiDa, t.soChoConLai + target.soKhach),
          }
        : t,
    )
    setOrders(nextOrders)
    setTours(nextTours)
    saveOrdersStore(nextOrders)
    saveToursStore(nextTours)
    notify(`Đã hủy đơn ${target.maDon} và hoàn trả ${target.soKhach} chỗ.`)
  }

  const handleAdminTransitionOrder = async (
    orderId: string,
    nextStatus: OrderStatus,
    payment?: {
      loai: 'dat_coc' | 'thanh_toan'
      soTien: number
      ngayNhan: string
      ghiChu: string
    },
    lyDo?: string,
  ) => {
    const target = orders.find((o) => o.id === orderId)
    if (!target) return

    const apiRes = await apiAdminRequest(
      `/api/admin/orders/${encodeURIComponent(orderId)}/transition`,
      'POST',
      authToken,
      { fromStatus: target.trangThai, nextStatus },
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Không có quyền thực hiện thao tác Admin.', true)
      return
    }

    const isTerminal =
      target.trangThai === 'da_di_tour' || target.trangThai === 'da_huy'
    if (isTerminal) {
      notify('Đơn đã ở trạng thái cuối, không thể chuyển tiếp.', true)
      return
    }

    if (nextStatus !== 'da_huy') {
      const currIdx = ORDER_FLOW_STEPS.indexOf(target.trangThai)
      const nextIdx = ORDER_FLOW_STEPS.indexOf(nextStatus)
      if (nextIdx !== currIdx + 1) {
        notify('Chỉ được chuyển tiến từng bước theo đúng vòng đời đơn.', true)
        return
      }
    }

    const adminName = currentUser?.role === 'admin' ? currentUser.hoTen : demoAdmin.hoTen
    const today = getTodayDdmmyyyy()

    const nextOrders = orders.map((o) => {
      if (o.id !== orderId) return o
      return {
        ...o,
        trangThai: nextStatus,
        ngayCapNhatGanNhat: today,
        thanhToanList: payment
          ? [
              ...o.thanhToanList,
              {
                id: `pay-${Date.now()}`,
                ...payment,
                nguoiGhi: adminName,
              },
            ]
          : o.thanhToanList,
        lichSuTrangThai: [
          ...(o.lichSuTrangThai ?? []),
          {
            id: `hist-${Date.now()}`,
            tuTrangThai: o.trangThai,
            denTrangThai: nextStatus,
            nguoiDoi: `${adminName} (Admin)`,
            thoiGian: today,
            lyDo: lyDo || payment?.ghiChu,
          },
        ],
      }
    })
    setOrders(nextOrders)
    saveOrdersStore(nextOrders)

    if (nextStatus === 'da_huy' && target.trangThai !== 'da_huy') {
      const nextTours = tours.map((t) =>
        t.id === target.tourId
          ? {
              ...t,
              soChoConLai: Math.min(
                t.soChoToiDa,
                t.soChoConLai + target.soKhach,
              ),
            }
          : t,
      )
      setTours(nextTours)
      saveToursStore(nextTours)
    }

    notify(`Đã cập nhật trạng thái đơn ${target.maDon}.`)
  }

  const handleAdminUpdateOrder = async (
    payload: AdminOrderUpdatePayload,
  ): Promise<boolean> => {
    const target = orders.find((o) => o.id === payload.orderId)
    const nextTour = tours.find((t) => t.id === payload.tourId)
    if (!target || !nextTour) return false

    const apiRes = await apiAdminRequest(
      `/api/admin/orders/${encodeURIComponent(payload.orderId)}/adjust`,
      'PATCH',
      authToken,
      payload,
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Server từ chối cập nhật đơn.', true)
      return false
    }

    const isTerminal =
      target.trangThai === 'da_di_tour' || target.trangThai === 'da_huy'
    const finalTourId = isTerminal ? target.tourId : payload.tourId
    const finalPassengers = isTerminal ? target.soKhach : Math.max(1, payload.soKhach)
    const finalDeparture = isTerminal ? target.ngayKhoiHanh : payload.ngayKhoiHanh

    let nextTours = tours
    if (!isTerminal) {
      if (finalTourId === target.tourId) {
        const seatDiff = finalPassengers - target.soKhach
        if (seatDiff > nextTour.soChoConLai) {
          notify(
            `Không đủ chỗ trên tour ${nextTour.tenTour} (chỉ còn ${nextTour.soChoConLai} chỗ trống thêm).`,
            true,
          )
          return false
        }
        if (seatDiff !== 0) {
          nextTours = tours.map((t) =>
            t.id === finalTourId
              ? {
                  ...t,
                  soChoConLai: Math.max(0, t.soChoConLai - seatDiff),
                }
              : t,
          )
        }
      } else {
        if (finalPassengers > nextTour.soChoConLai) {
          notify(
            `Tour mới chỉ còn ${nextTour.soChoConLai} chỗ trống, không đủ cho ${finalPassengers} khách.`,
            true,
          )
          return false
        }
        nextTours = tours.map((t) => {
          if (t.id === target.tourId) {
            return {
              ...t,
              soChoConLai: Math.min(t.soChoToiDa, t.soChoConLai + target.soKhach),
            }
          }
          if (t.id === finalTourId) {
            return {
              ...t,
              soChoConLai: Math.max(0, t.soChoConLai - finalPassengers),
            }
          }
          return t
        })
      }
    }

    const appliedUnitPrice =
      finalTourId !== target.tourId ? nextTour.gia : target.donGiaLucDat
    const appliedTotal = appliedUnitPrice * finalPassengers
    const tourChanged = finalTourId !== target.tourId

    const nextOrders = orders.map((o) => {
      if (o.id !== target.id) return o
      return {
        ...o,
        tourId: finalTourId,
        tenTour: tourChanged ? nextTour.tenTour : o.tenTour,
        diemDen: tourChanged ? nextTour.diemDen : o.diemDen,
        ngayKhoiHanh: finalDeparture,
        soKhach: finalPassengers,
        donGiaLucDat: appliedUnitPrice,
        tongTien: appliedTotal,
        khachHang: payload.khachHang,
        soDienThoai: payload.soDienThoai,
        email: payload.email,
        diaChi: payload.diaChi,
        ghiChu: payload.ghiChu || undefined,
        ngayCapNhatGanNhat: getTodayDdmmyyyy(),
      }
    })

    if (nextTours !== tours) {
      setTours(nextTours)
      saveToursStore(nextTours)
    }
    setOrders(nextOrders)
    saveOrdersStore(nextOrders)

    notify(`Đã lưu điều chỉnh cho đơn ${target.maDon}.`)
    return true
  }

  const handleAdminAddPayment = async (payload: AdminAddPaymentPayload) => {
    const target = orders.find((o) => o.id === payload.orderId)
    if (!target) return

    const apiRes = await apiAdminRequest(
      `/api/admin/orders/${encodeURIComponent(payload.orderId)}/payments`,
      'POST',
      authToken,
      payload,
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Server từ chối ghi nhận thanh toán.', true)
      return
    }

    const adminName = currentUser?.role === 'admin' ? currentUser.hoTen : demoAdmin.hoTen
    const nextOrders = orders.map((o) => {
      if (o.id !== payload.orderId) return o
      return {
        ...o,
        ngayCapNhatGanNhat: getTodayDdmmyyyy(),
        thanhToanList: [
          ...o.thanhToanList,
          {
            id: `pay-${Date.now()}`,
            loai: payload.loai,
            soTien: payload.soTien,
            ngayNhan: payload.ngayNhan,
            ghiChu: payload.ghiChu,
            nguoiGhi: adminName,
          },
        ],
      }
    })
    setOrders(nextOrders)
    saveOrdersStore(nextOrders)
    notify(
      `Đã ghi nhận thêm ${payload.loai === 'dat_coc' ? 'tiền cọc' : 'thanh toán'} cho đơn ${target.maDon}.`,
    )
  }

  const handleUpdateProfile = (data: {
    hoTen: string
    soDienThoai: string
    diaChi: string
  }) => {
    if (!currentUser) return
    const updated: UserProfile = { ...currentUser, ...data }
    const nextUsers = users.map((u) => (u.id === updated.id ? updated : u))
    setCurrentUser(updated)
    setUsers(nextUsers)
    saveUsersStore(nextUsers)
    notify('Đã cập nhật thông tin hồ sơ.')
  }

  const handleToggleLockUser = async (userId: string) => {
    const apiRes = await apiAdminRequest(
      `/api/admin/customers/${encodeURIComponent(userId)}`,
      'PATCH',
      authToken,
      { action: 'toggle_lock' },
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Không thể cập nhật trạng thái tài khoản.', true)
      return
    }
    const nextUsers = users.map((u) =>
      u.id === userId ? { ...u, biKhoa: !u.biKhoa } : u,
    )
    setUsers(nextUsers)
    saveUsersStore(nextUsers)
    notify('Đã cập nhật trạng thái tài khoản.')
  }

  const handleToggleUserRole = async (userId: string) => {
    const apiRes = await apiAdminRequest(
      `/api/admin/customers/${encodeURIComponent(userId)}`,
      'PATCH',
      authToken,
      { action: 'toggle_role' },
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Không thể thay đổi vai trò người dùng.', true)
      return
    }
    const nextUsers = users.map((u) =>
      u.id === userId
        ? { ...u, role: (u.role === 'admin' ? 'member' : 'admin') as 'member' | 'admin' }
        : u,
    )
    setUsers(nextUsers)
    saveUsersStore(nextUsers)
    notify('Đã thay đổi vai trò người dùng.')
  }

  const handleCreateAdmin = async (data: {
    hoTen: string
    email: string
    password: string
    soDienThoai?: string
  }): Promise<boolean> => {
    const normalizedEmail = data.email.trim().toLowerCase()
    const apiRes = await apiCreateAdminAccount(authToken, {
      ...data,
      email: normalizedEmail,
    })

    if (apiRes.status !== 503) {
      if (!apiRes.ok || !apiRes.user) {
        notify(apiRes.message ?? 'Không thể thêm tài khoản Admin mới.', true)
        return false
      }
      const nextUsers = users.some(
        (u) => u.email.toLowerCase() === normalizedEmail,
      )
        ? users.map((u) =>
            u.email.toLowerCase() === normalizedEmail ? apiRes.user! : u,
          )
        : [apiRes.user, ...users]
      setUsers(nextUsers)
      saveUsersStore(nextUsers)
      notify(`Đã cấp quyền Admin cho Gmail: ${normalizedEmail}`)
      return true
    }

    // Fallback static
    const existing = users.find(
      (u) => u.email.toLowerCase() === normalizedEmail,
    )
    if (existing?.role === 'admin') {
      notify(`Email ${normalizedEmail} đã được cấp quyền Admin trước đó.`, true)
      return false
    }
    const newAdmin: UserProfile = existing
      ? { ...existing, role: 'admin', biKhoa: false, hoTen: data.hoTen || existing.hoTen }
      : {
          id: `user-admin-${Date.now()}`,
          hoTen: data.hoTen || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          soDienThoai: data.soDienThoai || 'Chưa cập nhật',
          diaChi: 'Quản trị viên hệ thống',
          role: 'admin',
          biKhoa: false,
          ngayTao: getTodayDdmmyyyy(),
        }
    const nextUsers = existing
      ? users.map((u) => (u.id === existing.id ? newAdmin : u))
      : [newAdmin, ...users]
    setUsers(nextUsers)
    saveUsersStore(nextUsers)
    notify(`Đã cấp quyền Admin cho Gmail: ${normalizedEmail}`)
    return true
  }

  const handleSaveTour = async (
    tourData: Omit<Tour, 'id'> & { id?: string },
  ) => {
    const apiRes = await apiAdminRequest(
      tourData.id
        ? `/api/admin/tours/${encodeURIComponent(tourData.id)}`
        : '/api/admin/tours',
      tourData.id ? 'PUT' : 'POST',
      authToken,
      tourData,
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Server từ chối lưu thông tin tour.', true)
      return
    }

    const today = getTodayDdmmyyyy()
    if (tourData.id) {
      const nextTours = tours.map((t) =>
        t.id === tourData.id
          ? { ...t, ...tourData, id: t.id, ngayCapNhatGanNhat: today }
          : t,
      )
      setTours(nextTours)
      saveToursStore(nextTours)
      notify('Đã cập nhật thông tin tour.')
    } else {
      const created: Tour = {
        ...tourData,
        id: `tour-${Date.now()}`,
        ngayCapNhatGanNhat: today,
      }
      const nextTours = [created, ...tours]
      setTours(nextTours)
      saveToursStore(nextTours)
      notify('Đã thêm tour mới thành công.')
    }
  }

  const handleDeleteTour = async (tourId: string) => {
    const apiRes = await apiAdminRequest(
      `/api/admin/tours/${encodeURIComponent(tourId)}`,
      'DELETE',
      authToken,
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Server từ chối xóa tour.', true)
      return
    }

    const today = getTodayDdmmyyyy()
    const nextTours = tours.map((t) =>
      t.id === tourId
        ? { ...t, daXoaMem: true, ngayCapNhatGanNhat: today }
        : t,
    )
    setTours(nextTours)
    saveToursStore(nextTours)
    notify('Đã xóa tour khỏi danh sách mở bán.')
  }

  const renderToastAndSwitcher = () => (
    <>
      {toast && (
        <div
          className={`toast-banner ${toast.isError ? 'error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}

      <div
        className={`route-tab-dock ${switcherOpen ? 'open' : ''}`}
        onMouseEnter={() => setSwitcherOpen(true)}
        onMouseLeave={() => setSwitcherOpen(false)}
        aria-label="Thanh tab chuyển nhanh route"
      >
        <button
          type="button"
          className="route-tab-trigger"
          aria-label="Mở thanh tab điều hướng nhanh"
          aria-expanded={switcherOpen}
          onClick={() => setSwitcherOpen((prev) => !prev)}
        >
          <span className="route-tab-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        {switcherOpen && (
          <div className="route-tab-menu" role="menu">
            <div className="route-tab-menu-title">Route nhanh</div>
            <button
              type="button"
              role="menuitem"
              className={`route-tab-item ${route.area === 'client' && route.page === 'home' ? 'active' : ''}`}
              onClick={() => {
                navigateTo('/')
                setSwitcherOpen(false)
              }}
            >
              / (Khách)
            </button>
            <button
              type="button"
              role="menuitem"
              className={`route-tab-item ${route.area === 'client' && route.page === 'tours' ? 'active' : ''}`}
              onClick={() => {
                navigateTo('/tours')
                setSwitcherOpen(false)
              }}
            >
              /tours
            </button>
            <button
              type="button"
              role="menuitem"
              className={`route-tab-item ${route.area === 'client' && route.page === 'member' ? 'active' : ''}`}
              onClick={() => {
                navigateTo('/member')
                setSwitcherOpen(false)
              }}
            >
              /member
            </button>
            <button
              type="button"
              role="menuitem"
              className={`route-tab-item ${route.area === 'client' && route.page === 'login' ? 'active' : ''}`}
              onClick={() => {
                navigateTo('/login')
                setSwitcherOpen(false)
              }}
            >
              /login
            </button>
            <button
              type="button"
              role="menuitem"
              className={`route-tab-item ${route.area === 'admin' ? 'active' : ''}`}
              onClick={() => {
                navigateTo('/admin/bookings')
                setSwitcherOpen(false)
              }}
            >
              /admin/*
            </button>
          </div>
        )}
      </div>
    </>
  )

  // =========================================================================
  // PHÂN HỆ QUẢN TRỊ (ADMIN AREA: /admin/*)
  // =========================================================================
  if (route.area === 'admin') {
    if (route.page === 'forbidden') {
      return (
        <>
          <AdminForbiddenPage
            currentUser={currentUser}
            onGoClientHome={() => navigateTo('/')}
            onGoLogin={() => navigateTo('/login')}
          />
          {renderToastAndSwitcher()}
        </>
      )
    }

    const adminSection: AdminSectionKey =
      route.page === 'bookings' ||
      route.page === 'tours' ||
      route.page === 'customers' ||
      route.page === 'profile'
        ? route.page
        : 'reports'

    return (
      <>
        <AdminGuard
          currentUser={currentUser}
          onRedirectToLogin={() => navigateTo('/login', true)}
          onGoClientHome={() => navigateTo('/')}
          onGoLogin={() => navigateTo('/login')}
        >
          {currentUser?.role === 'admin' && (
            <AdminPage
              activeSection={adminSection}
              currentUser={currentUser}
              tours={tours}
              orders={orders}
              users={users}
              onNavigateAdmin={(path) => navigateTo(path)}
              onTransitionOrder={handleAdminTransitionOrder}
              onUpdateOrder={handleAdminUpdateOrder}
              onAddPayment={handleAdminAddPayment}
              onToggleLockUser={handleToggleLockUser}
              onToggleUserRole={handleToggleUserRole}
              onCreateAdmin={handleCreateAdmin}
              onSaveTour={handleSaveTour}
              onDeleteTour={handleDeleteTour}
              onGoPublicSite={() => navigateTo('/')}
              onLogout={handleAdminLogout}
            />
          )}
        </AdminGuard>
        {renderToastAndSwitcher()}
      </>
    )
  }

  // =========================================================================
  // PHÂN HỆ KHÁCH HÀNG (CLIENT AREA: /, /tours, /tours/:id, /login, /member)
  // =========================================================================
  const activeNav: ClientNavKey =
    route.page === 'member'
      ? 'my-orders'
      : route.page === 'tours' || route.page === 'tour-detail'
        ? 'tours'
        : route.page === 'login' ||
            route.page === 'register' ||
            route.page === 'forgot-password'
          ? 'login'
          : 'home'

  return (
    <>
      <ClientLayout
        activeNav={activeNav}
        currentUser={currentUser}
        onNavigate={(path) => navigateTo(path)}
        onLogout={handleClientLogout}
      >
        {(route.page === 'home' || route.page === 'tours') && (
          <TourListPage
            tours={tours}
            orders={orders}
            viewMode={route.page === 'tours' ? 'all-tours' : 'home'}
            onSwitchViewMode={(mode) =>
              navigateTo(mode === 'all-tours' ? '/tours' : '/')
            }
            onSelectTour={(tourId) => {
              setSelectedTourId(tourId)
              navigateTo(`/tours/${encodeURIComponent(tourId)}`)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        )}

        {route.page === 'tour-detail' && selectedTour && (
          <TourDetailPage
            key={`${selectedTour.id}-${currentUser?.id ?? 'guest'}`}
            tour={selectedTour}
            pendingSeats={selectedTourPendingSeats}
            currentUser={currentUser}
            onBack={() => navigateTo('/tours')}
            onRequireLogin={() => {
              notify('Vui lòng đăng nhập tài khoản khách hàng tại /login để đặt tour.')
              navigateTo('/login')
            }}
            onSubmitBooking={handleSubmitBooking}
          />
        )}

        {(route.page === 'login' ||
          route.page === 'register' ||
          route.page === 'forgot-password') && (
          <ClientLoginPage
            mode={
              route.page === 'register'
                ? 'register'
                : route.page === 'forgot-password'
                  ? 'forgot'
                  : 'login'
            }
            onSwitchPath={(path) => navigateTo(path)}
            onLoginSubmit={handleClientLoginSubmit}
            onRegisterSubmit={handleClientRegisterSubmit}
            onQuickCustomerDemoLogin={handleQuickCustomerDemoLogin}
          />
        )}

        {route.page === 'member' && (
          <ClientAuthGuard
            currentUser={currentUser}
            onGoLogin={() => navigateTo('/login')}
            onGoHome={() => navigateTo('/')}
            onGoAdmin={() => navigateTo('/admin/reports')}
          >
            {currentUser && currentUser.role !== 'admin' && (
              <MemberPage
                currentUser={currentUser}
                orders={orders}
                onUpdateProfile={handleUpdateProfile}
                onChangePassword={() => notify('Đã đổi mật khẩu thành công.')}
                onCancelOrder={handleCancelOrder}
                onLogout={handleClientLogout}
              />
            )}
          </ClientAuthGuard>
        )}
      </ClientLayout>
      {renderToastAndSwitcher()}
    </>
  )
}

export default App
