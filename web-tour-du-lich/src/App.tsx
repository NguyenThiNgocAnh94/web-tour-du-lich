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
import { CskhGuard } from './cskh/components/CskhGuard'
import type { CskhSectionKey } from './cskh/layouts/CskhLayout'
import { CskhPage } from './cskh/pages/CskhPage'
import {
  apiAdminRequest,
  apiCreateAdminAccount,
  apiLogin,
  apiRegister,
} from './shared/lib/adminApiClient'
import {
  STORE_KEYS,
  loadOrdersStore,
  loadSupportThreadsStore,
  loadToursStore,
  loadUsersStore,
  saveOrdersStore,
  saveSupportThreadsStore,
  saveToursStore,
  saveUsersStore,
} from './shared/lib/appStore'
import { navigateTo, parsePathname, type AppRoute } from './shared/lib/router'
import {
  forfeitAndPromoteOrders,
  getDaysUntilDeparture,
  isOrderReadyForForfeiture,
  promoteWaitlistForTour,
} from './shared/lib/waitlistEngine'
import {
  ORDER_FLOW_STEPS,
  isTerminalOrderStatus,
  type BookingOrder,
  type OrderStatus,
  type SupportThread,
  type Tour,
  type UserProfile,
} from './shared/types/tour'
import { getTodayDdmmyyyy } from './shared/utils/format'

function loadBootstrappedToursAndOrders(): {
  tours: Tour[]
  orders: BookingOrder[]
} {
  const initialTours = loadToursStore()
  const initialOrders = loadOrdersStore()
  const pastDepartureIds = initialOrders
    .filter((o) => {
      if (!isOrderReadyForForfeiture(o)) return false
      const days = getDaysUntilDeparture(o.ngayKhoiHanh)
      return days !== null && days < 0
    })
    .map((o) => o.id)
  if (pastDepartureIds.length === 0) {
    return { tours: initialTours, orders: initialOrders }
  }
  const res = forfeitAndPromoteOrders(
    initialOrders,
    initialTours,
    pastDepartureIds,
    'Hệ thống tự động',
    'Đã đến ngày khởi hành nhưng chưa xác nhận & thanh toán đủ — tự động mất cọc và chuyển danh sách chờ',
  )
  if (res.forfeitedCount > 0) {
    saveOrdersStore(res.nextOrders)
    saveToursStore(res.nextTours)
    return { tours: res.nextTours, orders: res.nextOrders }
  }
  return { tours: initialTours, orders: initialOrders }
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parsePathname(window.location.pathname),
  )
  const [initialBoot] = useState(() => loadBootstrappedToursAndOrders())
  const [selectedTourId, setSelectedTourId] = useState<string>(
    () => initialBoot.tours[0]?.id ?? 'tour-1',
  )

  const [tours, setTours] = useState<Tour[]>(() => initialBoot.tours)
  const [orders, setOrders] = useState<BookingOrder[]>(() => initialBoot.orders)
  const [users, setUsers] = useState<UserProfile[]>(() => loadUsersStore())
  const [supportThreads, setSupportThreads] = useState<SupportThread[]>(() =>
    loadSupportThreadsStore(),
  )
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
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORE_KEYS.SUPPORT_THREADS_KEY) {
        setSupportThreads(loadSupportThreadsStore())
      }
    }
    window.addEventListener('popstate', onPopState)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = (message: string, isError = false) => {
    setToast({ message, isError })
  }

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

  const selectedTourWaitlistSeats = selectedTour
    ? orders
        .filter(
          (o) =>
            o.tourId === selectedTour.id && o.trangThai === 'danh_sach_cho',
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
      } else if (res.user.role === 'cskh') {
        navigateTo('/cskh/vehicles')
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
      notify(`Xin chào Admin: ${matched.hoTen}`)
      navigateTo('/admin/reports')
      return null
    }
    if (matched.role === 'cskh') {
      if (password !== '12345@') {
        const msg = 'Mật khẩu Chăm sóc khách hàng không chính xác.'
        notify(msg, true)
        return msg
      }
      setCurrentUser(matched)
      setAuthToken(null)
      notify(`Xin chào CSKH: ${matched.hoTen}`)
      navigateTo('/cskh/vehicles')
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

  const handleClientLogout = () => {
    setCurrentUser(null)
    setAuthToken(null)
    notify('Bạn đã đăng xuất.')
    navigateTo('/')
  }

  const handleAdminLogout = () => {
    setCurrentUser(null)
    setAuthToken(null)
    notify('Đã đăng xuất tài khoản Admin.')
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
    isWaitlist?: boolean
  }) => {
    if (!currentUser) {
      navigateTo('/login')
      return
    }
    if (currentUser.role === 'admin' || currentUser.role === 'cskh') {
      notify(
        'Tài khoản nội bộ (Admin/CSKH) không đặt tour trực tiếp. Hãy chuyển sang tài khoản Khách hàng tại /login.',
        true,
      )
      return
    }

    const tour = tours.find((t) => t.id === payload.tourId)
    if (!tour) {
      notify('Không tìm thấy thông tin tour.', true)
      return
    }

    const shouldWaitlist =
      Boolean(payload.isWaitlist) || tour.soChoConLai < payload.soKhach

    const codeNum = String(orders.length + 261208)
    const today = getTodayDdmmyyyy()
    const initialStatus: OrderStatus = shouldWaitlist
      ? 'danh_sach_cho'
      : 'cho_xac_nhan'
    const newOrder: BookingOrder = {
      id: `ord-${Date.now()}`,
      maDon: `${shouldWaitlist ? 'WL' : 'TDL'}-${codeNum}`,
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
      trangThai: initialStatus,
      ngayCapNhatGanNhat: today,
      ghiChu: payload.ghiChu || undefined,
      thanhToanList: [],
      lichSuTrangThai: [
        {
          id: `hist-${Date.now()}`,
          tuTrangThai: null,
          denTrangThai: initialStatus,
          nguoiDoi: `${currentUser.hoTen} (Khách hàng)`,
          thoiGian: today,
          lyDo: shouldWaitlist
            ? `Đăng ký danh sách chờ (${payload.soKhach} khách, tour chỉ còn ${tour.soChoConLai} chỗ trống)`
            : 'Khách hàng tạo đơn đặt tour mới',
        },
      ],
    }

    const nextOrders = [newOrder, ...orders]
    const nextTours = shouldWaitlist
      ? tours
      : tours.map((t) =>
          t.id === tour.id
            ? { ...t, soChoConLai: Math.max(0, t.soChoConLai - payload.soKhach) }
            : t,
        )
    setOrders(nextOrders)
    setTours(nextTours)
    saveOrdersStore(nextOrders)
    saveToursStore(nextTours)
    notify(
      shouldWaitlist
        ? `Đã đăng ký danh sách chờ thành công! Mã đăng ký: ${newOrder.maDon}.`
        : `Đặt tour thành công! Mã đơn của bạn là ${newOrder.maDon}.`,
    )
    navigateTo('/member')
  }

  const handleCancelOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId)
    if (!target) return
    const isWaitlist = target.trangThai === 'danh_sach_cho'
    if (
      !isWaitlist &&
      target.trangThai !== 'cho_xac_nhan' &&
      target.trangThai !== 'da_xac_nhan'
    ) {
      notify('Không thể hủy đơn ở trạng thái hiện tại.', true)
      return
    }

    const actorName = currentUser?.hoTen ?? target.khachHang
    const today = getTodayDdmmyyyy()
    const cancelledOrders = orders.map((o) =>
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
                lyDo: isWaitlist
                  ? 'Khách hàng hủy đăng ký danh sách chờ'
                  : 'Khách hàng yêu cầu hủy đặt tour',
              },
            ],
          }
        : o,
    )

    if (isWaitlist) {
      setOrders(cancelledOrders)
      saveOrdersStore(cancelledOrders)
      notify(`Đã hủy đăng ký danh sách chờ ${target.maDon}.`)
      return
    }

    const restoredTours = tours.map((t) =>
      t.id === target.tourId
        ? {
            ...t,
            soChoConLai: Math.min(t.soChoToiDa, t.soChoConLai + target.soKhach),
          }
        : t,
    )
    const promoted = promoteWaitlistForTour(
      cancelledOrders,
      restoredTours,
      target.tourId,
      `${actorName} (Hệ thống tự động)`,
      `Tự động chuyển chỗ do đơn ${target.maDon} hủy`,
    )
    setOrders(promoted.nextOrders)
    setTours(promoted.nextTours)
    saveOrdersStore(promoted.nextOrders)
    saveToursStore(promoted.nextTours)
    notify(
      promoted.promotedOrders.length > 0
        ? `Đã hủy đơn ${target.maDon} và tự động chuyển chỗ cho ${promoted.promotedOrders.length} đơn trong danh sách chờ.`
        : `Đã hủy đơn ${target.maDon} và hoàn trả ${target.soKhach} chỗ.`,
    )
  }

  const handleMemberConfirmAndPay = (
    orderId: string,
    action: 'confirm_only' | 'deposit' | 'confirm_and_pay_full',
  ) => {
    const target = orders.find((o) => o.id === orderId)
    if (!target || !currentUser) return
    const today = getTodayDdmmyyyy()
    const daThu = target.thanhToanList.reduce((sum, p) => sum + p.soTien, 0)
    const conLai = Math.max(0, target.tongTien - daThu)

    const nextOrders = orders.map((o) => {
      if (o.id !== orderId) return o

      if (action === 'confirm_only') {
        return {
          ...o,
          xacNhanDiTour: true,
          thoiGianXacNhanDiTour: today,
          ngayCapNhatGanNhat: today,
          lichSuTrangThai: [
            ...(o.lichSuTrangThai ?? []),
            {
              id: `hist-cfm-${Date.now()}`,
              tuTrangThai: o.trangThai,
              denTrangThai: o.trangThai,
              nguoiDoi: `${currentUser.hoTen} (Khách hàng)`,
              thoiGian: today,
              lyDo: 'Khách hàng xác nhận sẽ đi tour trước khởi hành',
            },
          ],
        }
      }

      if (action === 'deposit') {
        const depositAmt = Math.round(o.tongTien * 0.3)
        return {
          ...o,
          trangThai: 'da_dat_coc' as const,
          ngayCapNhatGanNhat: today,
          thanhToanList: [
            ...o.thanhToanList,
            {
              id: `pay-${Date.now()}`,
              loai: 'dat_coc' as const,
              soTien: depositAmt,
              ngayNhan: today,
              ghiChu: 'Khách hàng đặt cọc trước 30%',
              nguoiGhi: currentUser.hoTen,
            },
          ],
          lichSuTrangThai: [
            ...(o.lichSuTrangThai ?? []),
            {
              id: `hist-dep-${Date.now()}`,
              tuTrangThai: o.trangThai,
              denTrangThai: 'da_dat_coc' as const,
              nguoiDoi: `${currentUser.hoTen} (Khách hàng)`,
              thoiGian: today,
              lyDo: 'Khách hàng thanh toán đặt cọc 30%',
            },
          ],
        }
      }

      return {
        ...o,
        trangThai: 'da_thanh_toan' as const,
        xacNhanDiTour: true,
        thoiGianXacNhanDiTour: today,
        ngayCapNhatGanNhat: today,
        thanhToanList:
          conLai > 0
            ? [
                ...o.thanhToanList,
                {
                  id: `pay-${Date.now()}`,
                  loai: 'thanh_toan' as const,
                  soTien: conLai,
                  ngayNhan: today,
                  ghiChu: 'Khách hàng xác nhận đi tour & thanh toán đủ phần còn lại',
                  nguoiGhi: currentUser.hoTen,
                },
              ]
            : o.thanhToanList,
        lichSuTrangThai: [
          ...(o.lichSuTrangThai ?? []),
          {
            id: `hist-full-${Date.now()}`,
            tuTrangThai: o.trangThai,
            denTrangThai: 'da_thanh_toan' as const,
            nguoiDoi: `${currentUser.hoTen} (Khách hàng)`,
            thoiGian: today,
            lyDo: 'Khách hàng xác nhận sẽ đi và thanh toán đầy đủ trước khởi hành',
          },
        ],
      }
    })

    setOrders(nextOrders)
    saveOrdersStore(nextOrders)
    notify(
      action === 'confirm_only'
        ? `Đã xác nhận sẽ đi tour cho đơn ${target.maDon}.`
        : action === 'deposit'
          ? `Đã ghi nhận đặt cọc cho đơn ${target.maDon}.`
          : `Đã xác nhận đi tour và thanh toán đủ cho đơn ${target.maDon}!`,
    )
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

    if (isTerminalOrderStatus(target.trangThai)) {
      notify('Đơn đã ở trạng thái cuối, không thể chuyển tiếp.', true)
      return
    }

    const adminName = currentUser?.role === 'admin' ? currentUser.hoTen : demoAdmin.hoTen
    const today = getTodayDdmmyyyy()

    // Xử lý mất cọc -> giải phóng chỗ & tự động chuyển sang danh sách chờ
    if (nextStatus === 'mat_coc') {
      const res = forfeitAndPromoteOrders(
        orders,
        tours,
        [orderId],
        `${adminName} (Admin)`,
        lyDo ||
          'Quá hạn xác nhận đi tour và thanh toán đủ trước ngày khởi hành 2 ngày — mất cọc, tự động chuyển chỗ cho danh sách chờ',
      )
      setOrders(res.nextOrders)
      setTours(res.nextTours)
      saveOrdersStore(res.nextOrders)
      saveToursStore(res.nextTours)
      notify(
        res.promotedOrders.length > 0
          ? `Đơn ${target.maDon} đã chuyển Mất cọc và tự động cấp chỗ cho ${res.promotedOrders.length} đơn trong danh sách chờ.`
          : `Đã đánh dấu Mất cọc cho đơn ${target.maDon} và hoàn trả ${target.soKhach} chỗ trống.`,
      )
      return
    }

    // Xử lý chuyển thủ công từ Danh sách chờ sang Chờ xác nhận hoặc Hủy chờ
    if (target.trangThai === 'danh_sach_cho') {
      if (nextStatus === 'cho_xac_nhan') {
        const linkedTour = tours.find((t) => t.id === target.tourId)
        if (!linkedTour || linkedTour.soChoConLai < target.soKhach) {
          notify(
            `Tour chưa đủ ${target.soKhach} chỗ trống để chuyển đơn danh sách chờ này.`,
            true,
          )
          return
        }
        const nextOrders = orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                trangThai: 'cho_xac_nhan' as const,
                ngayCapNhatGanNhat: today,
                lichSuTrangThai: [
                  ...(o.lichSuTrangThai ?? []),
                  {
                    id: `hist-${Date.now()}`,
                    tuTrangThai: 'danh_sach_cho' as const,
                    denTrangThai: 'cho_xac_nhan' as const,
                    nguoiDoi: `${adminName} (Admin)`,
                    thoiGian: today,
                    lyDo: lyDo || 'Chuyển từ danh sách chờ sang Chờ xác nhận',
                  },
                ],
              }
            : o,
        )
        const nextTours = tours.map((t) =>
          t.id === target.tourId
            ? { ...t, soChoConLai: Math.max(0, t.soChoConLai - target.soKhach) }
            : t,
        )
        setOrders(nextOrders)
        setTours(nextTours)
        saveOrdersStore(nextOrders)
        saveToursStore(nextTours)
        notify(`Đã chuyển đơn ${target.maDon} từ danh sách chờ vào danh sách chính thức.`)
        return
      }

      if (nextStatus === 'da_huy') {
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
                    tuTrangThai: 'danh_sach_cho' as const,
                    denTrangThai: 'da_huy' as const,
                    nguoiDoi: `${adminName} (Admin)`,
                    thoiGian: today,
                    lyDo: lyDo || 'Admin hủy đăng ký danh sách chờ',
                  },
                ],
              }
            : o,
        )
        setOrders(nextOrders)
        saveOrdersStore(nextOrders)
        notify(`Đã hủy đăng ký danh sách chờ ${target.maDon}.`)
        return
      }

      notify('Đơn danh sách chờ chỉ được chuyển sang Chờ xác nhận hoặc Đã hủy.', true)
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

    const updatedOrders = orders.map((o) => {
      if (o.id !== orderId) return o
      return {
        ...o,
        trangThai: nextStatus,
        xacNhanDiTour: nextStatus === 'da_thanh_toan' ? true : o.xacNhanDiTour,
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

    if (nextStatus === 'da_huy') {
      const restoredTours = tours.map((t) =>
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
      const promoted = promoteWaitlistForTour(
        updatedOrders,
        restoredTours,
        target.tourId,
        `${adminName} (Admin · Tự động)`,
        `Tự động chuyển chỗ do hủy đơn ${target.maDon}`,
      )
      setOrders(promoted.nextOrders)
      setTours(promoted.nextTours)
      saveOrdersStore(promoted.nextOrders)
      saveToursStore(promoted.nextTours)
      notify(
        promoted.promotedOrders.length > 0
          ? `Đã hủy đơn ${target.maDon} và tự động chuyển chỗ cho ${promoted.promotedOrders.length} đơn danh sách chờ.`
          : `Đã hủy đơn ${target.maDon} và hoàn trả ${target.soKhach} chỗ.`,
      )
      return
    }

    setOrders(updatedOrders)
    saveOrdersStore(updatedOrders)
    notify(`Đã cập nhật trạng thái đơn ${target.maDon}.`)
  }

  const handleAdminProcessOverdueWaitlist = async () => {
    const overdueIds = orders
      .filter((o) => isOrderReadyForForfeiture(o))
      .map((o) => o.id)
    if (overdueIds.length === 0) {
      notify('Không có đơn quá hạn xác nhận/thanh toán trong ngưỡng 2 ngày.')
      return
    }
    const apiRes = await apiAdminRequest(
      '/api/admin/orders/process-waitlist',
      'POST',
      authToken,
      { orderIds: overdueIds },
    )
    if (!apiRes.ok) {
      notify(apiRes.message ?? 'Không có quyền thực hiện thao tác Admin.', true)
      return
    }

    const adminName = currentUser?.role === 'admin' ? currentUser.hoTen : demoAdmin.hoTen
    const res = forfeitAndPromoteOrders(
      orders,
      tours,
      overdueIds,
      `${adminName} (Hệ thống Admin)`,
    )
    setOrders(res.nextOrders)
    setTours(res.nextTours)
    saveOrdersStore(res.nextOrders)
    saveToursStore(res.nextTours)
    notify(
      `Đã xử lý mất cọc ${res.forfeitedCount} đơn quá hạn và tự động chuyển chỗ cho ${res.promotedOrders.length} đơn từ danh sách chờ.`,
    )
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

    const isTerminal = isTerminalOrderStatus(target.trangThai)
    const isWaitlist = target.trangThai === 'danh_sach_cho'
    const finalTourId = isTerminal ? target.tourId : payload.tourId
    const finalPassengers = isTerminal ? target.soKhach : Math.max(1, payload.soKhach)
    const finalDeparture = isTerminal ? target.ngayKhoiHanh : payload.ngayKhoiHanh

    let nextTours = tours
    if (!isTerminal && !isWaitlist) {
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

  const handleSendSupportMessage = (payload: {
    customerName: string
    customerEmail: string
    customerPhone: string
    subject: string
    content: string
    threadId?: string
    botReplyText?: string
    silent?: boolean
  }): string => {
    if (!currentUser) {
      notify('Vui lòng đăng nhập tài khoản để hỏi Mini Thalassa và Chăm sóc khách hàng.')
      navigateTo('/login')
      return ''
    }
    const nowMs = Date.now()
    const nowTime = `${getTodayDdmmyyyy()} ${new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    })}`
    const existing = payload.threadId
      ? supportThreads.find((t) => t.id === payload.threadId)
      : undefined

    const appendedMessages = [
      {
        id: `msg-${nowMs}`,
        sender: 'customer' as const,
        senderName: payload.customerName,
        content: payload.content,
        timestamp: nowTime,
      },
      ...(payload.botReplyText
        ? [
            {
              id: `msg-bot-${nowMs + 1}`,
              sender: 'bot' as const,
              senderName: 'Mini Thalassa',
              content: payload.botReplyText,
              timestamp: nowTime,
            },
          ]
        : []),
    ]

    if (existing) {
      const updatedThread: SupportThread = {
        ...existing,
        subject: existing.subject || payload.subject,
        status: 'cho_phan_hoi',
        isNew: true,
        lastActivityMs: nowMs,
        updatedAt: nowTime,
        messages: [...existing.messages, ...appendedMessages],
      }
      const nextThreads = [
        updatedThread,
        ...supportThreads.filter((t) => t.id !== existing.id),
      ]
      setSupportThreads(nextThreads)
      saveSupportThreadsStore(nextThreads)
      if (!payload.silent) {
        notify('Đã gửi câu hỏi tới bộ phận Chăm sóc khách hàng.')
      }
      return existing.id
    }

    const newThread: SupportThread = {
      id: `sup-${nowMs}`,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      customerPhone: payload.customerPhone || undefined,
      subject: payload.subject,
      status: 'cho_phan_hoi',
      isNew: true,
      lastActivityMs: nowMs,
      createdAt: nowTime,
      updatedAt: nowTime,
      messages: appendedMessages,
    }
    const nextThreads = [newThread, ...supportThreads]
    setSupportThreads(nextThreads)
    saveSupportThreadsStore(nextThreads)
    if (!payload.silent) {
      notify('Đã kết nối và gửi yêu cầu tới Chăm sóc khách hàng.')
    }
    return newThread.id
  }

  const handleMarkThreadSeen = (threadId: string) => {
    setSupportThreads((prev) => {
      const nextThreads = prev.map((t) =>
        t.id === threadId ? { ...t, isNew: false } : t,
      )
      saveSupportThreadsStore(nextThreads)
      return nextThreads
    })
  }

  const handleCskhReplyThread = (threadId: string, content: string) => {
    const staffName =
      currentUser?.role === 'cskh' ? currentUser.hoTen : 'Nhân viên CSKH'
    const nowMs = Date.now()
    const nowTime = `${getTodayDdmmyyyy()} ${new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    })}`
    const nextThreads = supportThreads.map((t) =>
      t.id === threadId
        ? {
            ...t,
            status: 'da_phan_hoi' as const,
            isNew: false,
            lastActivityMs: nowMs,
            updatedAt: nowTime,
            messages: [
              ...t.messages,
              {
                id: `msg-${nowMs}`,
                sender: 'cskh' as const,
                senderName: `${staffName} (CSKH)`,
                content,
                timestamp: nowTime,
              },
            ],
          }
        : t,
    )
    setSupportThreads(nextThreads)
    saveSupportThreadsStore(nextThreads)
    notify('Đã gửi phản hồi tới khách hàng.')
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
            {route.area === 'admin' && currentUser?.role === 'admin' ? (
              <>
                <div className="route-tab-menu-title">Route nhanh · Admin</div>
                {(
                  [
                    { page: 'customers', label: 'Quản lý khách hàng & Admin', path: '/admin/customers' },
                    { page: 'tours', label: 'Quản lý thông tin tour', path: '/admin/tours' },
                    { page: 'bookings', label: 'Quản lý đặt tour', path: '/admin/bookings' },
                    { page: 'reports', label: 'Báo cáo thống kê', path: '/admin/reports' },
                    { page: 'profile', label: 'Hồ sơ cá nhân', path: '/admin/profile' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.page}
                    type="button"
                    role="menuitem"
                    className={`route-tab-item ${route.page === item.page ? 'active' : ''}`}
                    onClick={() => {
                      navigateTo(item.path)
                      setSwitcherOpen(false)
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </>
            ) : route.area === 'cskh' && currentUser?.role === 'cskh' ? (
              <>
                <div className="route-tab-menu-title">Route nhanh · CSKH</div>
                {(
                  [
                    { page: 'vehicles', label: 'Đội xe du lịch (15 xe)', path: '/cskh/vehicles' },
                    { page: 'hotels', label: 'Khách sạn liên kết', path: '/cskh/hotels' },
                    { page: 'tickets', label: 'Vé tham quan & Địa điểm', path: '/cskh/tickets' },
                    { page: 'bookings', label: 'Tra cứu đặt vé & tour', path: '/cskh/bookings' },
                    { page: 'inbox', label: 'Hộp thư Chatbot', path: '/cskh/inbox' },
                    { page: 'profile', label: 'Hồ sơ cá nhân', path: '/cskh/profile' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.page}
                    type="button"
                    role="menuitem"
                    className={`route-tab-item ${route.page === item.page ? 'active' : ''}`}
                    onClick={() => {
                      navigateTo(item.path)
                      setSwitcherOpen(false)
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </>
            ) : (
              <>
                <div className="route-tab-menu-title">Route nhanh · Khách hàng</div>
                {[
                  {
                    key: 'home',
                    label: 'Trang chủ',
                    path: '/',
                    active: route.area === 'client' && route.page === 'home',
                  },
                  {
                    key: 'tours',
                    label: 'Xem danh sách tour',
                    path: '/tours',
                    active:
                      route.area === 'client' &&
                      (route.page === 'tours' || route.page === 'tour-detail'),
                  },
                  ...(currentUser?.role !== 'admin' && currentUser?.role !== 'cskh'
                    ? [
                        {
                          key: 'member',
                          label: 'Đơn của tôi',
                          path: '/member',
                          active:
                            route.area === 'client' && route.page === 'member',
                        },
                      ]
                    : []),
                  ...(!currentUser
                    ? [
                        {
                          key: 'login',
                          label: 'Đăng nhập',
                          path: '/login',
                          active:
                            route.area === 'client' && route.page === 'login',
                        },
                        {
                          key: 'register',
                          label: 'Đăng ký',
                          path: '/register',
                          active:
                            route.area === 'client' && route.page === 'register',
                        },
                      ]
                    : []),
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="menuitem"
                    className={`route-tab-item ${item.active ? 'active' : ''}`}
                    onClick={() => {
                      navigateTo(item.path)
                      setSwitcherOpen(false)
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </>
            )}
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
              onProcessOverdueWaitlist={handleAdminProcessOverdueWaitlist}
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
  // PHÂN HỆ CHĂM SÓC KHÁCH HÀNG (CSKH AREA: /cskh/* — CHỈ XEM & TRẢ LỜI CHATBOT)
  // =========================================================================
  if (route.area === 'cskh') {
    const cskhSection: CskhSectionKey =
      route.page === 'hotels' ||
      route.page === 'tickets' ||
      route.page === 'bookings' ||
      route.page === 'inbox' ||
      route.page === 'profile'
        ? route.page
        : 'vehicles'

    return (
      <>
        <CskhGuard
          currentUser={currentUser}
          onRedirectToLogin={() => navigateTo('/login', true)}
          onGoClientHome={() => navigateTo('/')}
          onGoLogin={() => navigateTo('/login')}
        >
          {currentUser?.role === 'cskh' && (
            <CskhPage
              activeSection={cskhSection}
              currentUser={currentUser}
              tours={tours}
              orders={orders}
              supportThreads={supportThreads}
              onReplyThread={handleCskhReplyThread}
              onMarkThreadSeen={handleMarkThreadSeen}
              onNavigateCskh={(path) => navigateTo(path)}
              onGoPublicSite={() => navigateTo('/')}
              onLogout={handleAdminLogout}
            />
          )}
        </CskhGuard>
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
        tours={tours}
        orders={orders}
        supportThreads={supportThreads}
        onNavigate={(path) => navigateTo(path)}
        onSelectTour={(tourId) => {
          setSelectedTourId(tourId)
          navigateTo(`/tours/${encodeURIComponent(tourId)}`)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onRequireLogin={() => {
          notify('Vui lòng đăng nhập tài khoản để đặt câu hỏi cho Mini Thalassa và CSKH.')
          navigateTo('/login')
        }}
        onSendSupportMessage={handleSendSupportMessage}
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
            waitlistSeats={selectedTourWaitlistSeats}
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
          />
        )}

        {route.page === 'member' && (
          <ClientAuthGuard
            currentUser={currentUser}
            onGoLogin={() => navigateTo('/login')}
            onGoHome={() => navigateTo('/')}
            onGoAdmin={() => navigateTo('/admin/reports')}
            onGoCskh={() => navigateTo('/cskh/vehicles')}
          >
            {currentUser &&
              currentUser.role !== 'admin' &&
              currentUser.role !== 'cskh' && (
              <MemberPage
                currentUser={currentUser}
                orders={orders}
                onUpdateProfile={handleUpdateProfile}
                onChangePassword={() => notify('Đã đổi mật khẩu thành công.')}
                onCancelOrder={handleCancelOrder}
                onConfirmAndPayOrder={handleMemberConfirmAndPay}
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
