import { useMemo, useState } from 'react'
import { TourThumbnail } from '../../shared/components/TourThumbnail'
import {
  DESTINATION_CITY_DIRECTORY,
  MONTHLY_REVENUE_MOCK,
  PROMO_CAMPAIGNS,
  inferTourRegion,
} from '../../shared/data/mockData'
import {
  getDaysUntilDeparture,
  getWaitlistPosition,
  isOrderReadyForForfeiture,
} from '../../shared/lib/waitlistEngine'
import {
  ORDER_STATUS_META,
  TOUR_REGION_LABELS,
  TOUR_REGION_OPTIONS,
  isTerminalOrderStatus,
  type BookingOrder,
  type OrderStatus,
  type Tour,
  type TourRegion,
  type TourScheduleDay,
  type UserProfile,
} from '../../shared/types/tour'
import {
  ddmmyyyyToIso,
  formatCurrencyVND,
  getTodayDdmmyyyy,
} from '../../shared/utils/format'
import {
  AdminOrderDetailModal,
  type AdminAddPaymentPayload,
  type AdminOrderUpdatePayload,
} from '../components/AdminOrderDetailModal'
import { AdminLayout, type AdminSectionKey } from '../layouts/AdminLayout'

interface AdminPageProps {
  activeSection: AdminSectionKey
  currentUser: UserProfile
  tours: Tour[]
  orders: BookingOrder[]
  users: UserProfile[]
  onNavigateAdmin: (path: string) => void
  onTransitionOrder: (
    orderId: string,
    nextStatus: OrderStatus,
    payment?: { loai: 'dat_coc' | 'thanh_toan'; soTien: number; ngayNhan: string; ghiChu: string },
    lyDo?: string,
  ) => void
  onUpdateOrder: (payload: AdminOrderUpdatePayload) => boolean | Promise<boolean>
  onAddPayment: (payload: AdminAddPaymentPayload) => void
  onToggleLockUser: (userId: string) => void
  onToggleUserRole: (userId: string) => void
  onCreateAdmin: (data: {
    hoTen: string
    email: string
    password: string
    soDienThoai?: string
  }) => Promise<boolean> | boolean
  onSaveTour: (tour: Omit<Tour, 'id'> & { id?: string }) => void
  onDeleteTour: (tourId: string) => void
  onProcessOverdueWaitlist: () => void
  onGoPublicSite: () => void
  onLogout: () => void
}

export function AdminPage({
  activeSection,
  currentUser,
  tours,
  orders,
  users,
  onNavigateAdmin,
  onTransitionOrder,
  onUpdateOrder,
  onAddPayment,
  onToggleLockUser,
  onToggleUserRole,
  onCreateAdmin,
  onSaveTour,
  onDeleteTour,
  onProcessOverdueWaitlist,
  onGoPublicSite,
  onLogout,
}: AdminPageProps) {

  // Bộ lọc đơn đặt tour (dùng ở Báo cáo & Quản lý đơn)
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all')
  const [orderTourFilter, setOrderTourFilter] = useState<string>('all')
  const [orderDateFilter, setOrderDateFilter] = useState<string>('')
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null)

  // Bộ lọc khách hàng & tour
  const [customerSearch, setCustomerSearch] = useState('')
  const [newAdminName, setNewAdminName] = useState('')
  const [newAdminEmail, setNewAdminEmail] = useState('')
  const [newAdminPassword, setNewAdminPassword] = useState('12345@')
  const [newAdminPhone, setNewAdminPhone] = useState('')
  const [creatingAdmin, setCreatingAdmin] = useState(false)
  const [tourSearch, setTourSearch] = useState('')
  const [tourRegionFilter, setTourRegionFilter] = useState<'all' | TourRegion>('all')
  const [tourCityFilter, setTourCityFilter] = useState('all')
  const [tourPromoFilter, setTourPromoFilter] = useState<'all' | 'promo_only' | 'regular_only'>('all')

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
  const [tourForm, setTourForm] = useState<{
    maTour: string
    tenTour: string
    diemDen: string
    diemKhoiHanh: string
    khuVuc: TourRegion
    soNgay: number
    ngayKhoiHanh: string
    gia: number
    isPromo: boolean
    chuongTrinhUuDai: string
    giaGoc: number
    suatUuDai: number
    soChoToiDa: number
    moTa: string
    thumbnailTheme: Tour['thumbnailTheme']
    anhBiaUrl: string
    lichTrinh: TourScheduleDay[]
  }>({
    maTour: '',
    tenTour: '',
    diemDen: '',
    diemKhoiHanh: 'TP. Hồ Chí Minh',
    khuVuc: 'mien_bac',
    soNgay: 3,
    ngayKhoiHanh: '20/01/2027',
    gia: 3500000,
    isPromo: false,
    chuongTrinhUuDai: PROMO_CAMPAIGNS[0].id,
    giaGoc: 0,
    suatUuDai: 5,
    soChoToiDa: 20,
    moTa: '',
    thumbnailTheme: 'halong',
    anhBiaUrl: '',
    lichTrinh: [],
  })

  // Số liệu thống kê
  const metrics = useMemo(() => {
    const totalRevenue = orders.reduce(
      (sum, ord) =>
        sum + ord.thanhToanList.reduce((s, p) => s + p.soTien, 0),
      0,
    )
    const totalBooked = orders.filter(
      (o) =>
        o.trangThai !== 'da_huy' &&
        o.trangThai !== 'mat_coc' &&
        o.trangThai !== 'danh_sach_cho',
    ).length
    const totalCancelled = orders.filter(
      (o) => o.trangThai === 'da_huy' || o.trangThai === 'mat_coc',
    ).length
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
      if (orderTourFilter !== 'all' && ord.tourId !== orderTourFilter) {
        return false
      }
      if (
        orderDateFilter &&
        ddmmyyyyToIso(ord.ngayKhoiHanh) !== orderDateFilter
      ) {
        return false
      }
      if (kw) {
        return (
          ord.maDon.toLowerCase().includes(kw) ||
          ord.khachHang.toLowerCase().includes(kw) ||
          ord.soDienThoai.toLowerCase().includes(kw) ||
          ord.tenTour.toLowerCase().includes(kw)
        )
      }
      return true
    })
  }, [orders, orderSearch, orderStatusFilter, orderTourFilter, orderDateFilter])

  const bookingFilterStats = useMemo(() => {
    const totalValue = filteredOrders
      .filter(
        (o) =>
          o.trangThai !== 'da_huy' &&
          o.trangThai !== 'mat_coc' &&
          o.trangThai !== 'danh_sach_cho',
      )
      .reduce((sum, o) => sum + o.tongTien, 0)
    const totalCollected = filteredOrders.reduce(
      (sum, o) => sum + o.thanhToanList.reduce((s, p) => s + p.soTien, 0),
      0,
    )
    const pendingCount = filteredOrders.filter(
      (o) => o.trangThai === 'cho_xac_nhan',
    ).length
    const waitlistCount = orders.filter(
      (o) => o.trangThai === 'danh_sach_cho',
    ).length
    const overdueCount = orders.filter((o) =>
      isOrderReadyForForfeiture(o),
    ).length
    return {
      count: filteredOrders.length,
      pendingCount,
      waitlistCount,
      overdueCount,
      totalValue,
      totalCollected,
    }
  }, [filteredOrders, orders])

  const detailOrder = detailOrderId
    ? orders.find((o) => o.id === detailOrderId) ?? null
    : null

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

  const pendingSeatsByTour = useMemo(() => {
    const map: Record<string, number> = {}
    for (const ord of orders) {
      if (ord.trangThai === 'cho_xac_nhan') {
        map[ord.tourId] = (map[ord.tourId] ?? 0) + ord.soKhach
      }
    }
    return map
  }, [orders])

  const cityDirectory = useMemo(() => {
    const unique = Array.from(
      new Set([
        ...tours.filter((t) => !t.daXoaMem).map((t) => t.diemDen),
        ...DESTINATION_CITY_DIRECTORY,
      ]),
    )
    return unique.sort((a, b) => a.localeCompare(b, 'vi'))
  }, [tours])

  const filteredTours = useMemo(() => {
    const kw = tourSearch.trim().toLowerCase()
    return tours.filter((t) => {
      if (t.daXoaMem) return false
      const hasPromo = Boolean(t.chuongTrinhUuDai || (t.giaGoc && t.giaGoc > t.gia))
      if (tourPromoFilter === 'promo_only' && !hasPromo) {
        return false
      }
      if (tourPromoFilter === 'regular_only' && hasPromo) {
        return false
      }
      if (
        tourRegionFilter !== 'all' &&
        inferTourRegion(t.diemDen, t.khuVuc) !== tourRegionFilter
      ) {
        return false
      }
      if (tourCityFilter !== 'all' && t.diemDen !== tourCityFilter) {
        return false
      }
      if (!kw) return true
      return (
        t.tenTour.toLowerCase().includes(kw) ||
        t.diemDen.toLowerCase().includes(kw) ||
        (t.maTour?.toLowerCase().includes(kw) ?? false)
      )
    })
  }, [tours, tourSearch, tourRegionFilter, tourCityFilter, tourPromoFilter])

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
      maTour: '',
      tenTour: '',
      diemDen: '',
      diemKhoiHanh: 'TP. Hồ Chí Minh',
      khuVuc: 'mien_bac',
      soNgay: 3,
      ngayKhoiHanh: '25/01/2027',
      gia: 3500000,
      isPromo: false,
      chuongTrinhUuDai: PROMO_CAMPAIGNS[0].id,
      giaGoc: 4200000,
      suatUuDai: 6,
      soChoToiDa: 20,
      moTa: '',
      thumbnailTheme: 'halong',
      anhBiaUrl: '',
      lichTrinh: [
        {
          day: 1,
          title: 'Khởi hành — Tham quan điểm đến',
          diemDen: '',
          description: 'Đón khách, nhận phòng và khám phá địa danh nổi bật.',
        },
        {
          day: 2,
          title: 'Trải nghiệm văn hóa — Ẩm thực địa phương',
          diemDen: '',
          description: 'Tham quan các thắng cảnh chính và thưởng thức đặc sản.',
        },
      ],
    })
    setTourModalOpen(true)
  }

  const openEditTourModal = (tour: Tour) => {
    setEditingTour(tour)
    const hasPromo = Boolean(
      tour.chuongTrinhUuDai || (tour.giaGoc && tour.giaGoc > tour.gia),
    )
    setTourForm({
      maTour: tour.maTour ?? '',
      tenTour: tour.tenTour,
      diemDen: tour.diemDen,
      diemKhoiHanh: tour.diemKhoiHanh ?? 'TP. Hồ Chí Minh',
      khuVuc: inferTourRegion(tour.diemDen, tour.khuVuc),
      soNgay: tour.soNgay,
      ngayKhoiHanh: tour.ngayKhoiHanh,
      gia: tour.gia,
      isPromo: hasPromo,
      chuongTrinhUuDai: tour.chuongTrinhUuDai ?? PROMO_CAMPAIGNS[0].id,
      giaGoc:
        tour.giaGoc && tour.giaGoc > tour.gia
          ? tour.giaGoc
          : Math.round(tour.gia * 1.15),
      suatUuDai: tour.suatUuDai ?? 5,
      soChoToiDa: tour.soChoToiDa,
      moTa: tour.moTa,
      thumbnailTheme: tour.thumbnailTheme,
      anhBiaUrl: tour.anhBiaUrl ?? '',
      lichTrinh: tour.lichTrinh.map((item) => ({ ...item })),
    })
    setTourModalOpen(true)
  }

  const handleTourImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setTourForm((f) => ({ ...f, anhBiaUrl: reader.result as string }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleScheduleChange = (
    index: number,
    field: 'title' | 'diemDen' | 'description',
    value: string,
  ) => {
    setTourForm((f) => ({
      ...f,
      lichTrinh: f.lichTrinh.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    }))
  }

  const handleAddScheduleDay = () => {
    setTourForm((f) => ({
      ...f,
      lichTrinh: [
        ...f.lichTrinh,
        {
          day: f.lichTrinh.length + 1,
          title: '',
          diemDen: f.diemDen,
          description: '',
        },
      ],
    }))
  }

  const handleRemoveScheduleDay = (index: number) => {
    setTourForm((f) => ({
      ...f,
      lichTrinh: f.lichTrinh
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({ ...item, day: idx + 1 })),
    }))
  }

  const handleSaveTourSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const normalizedSchedule = tourForm.lichTrinh
      .filter((item) => item.title.trim() || item.description.trim())
      .map((item, idx) => ({
        day: idx + 1,
        title: item.title.trim() || `Ngày ${idx + 1}`,
        diemDen: item.diemDen?.trim() || tourForm.diemDen.trim(),
        description:
          item.description.trim() || 'Tham quan và trải nghiệm địa phương.',
      }))

    const currentPrice = Number(tourForm.gia) || 0
    const promoEnabled = tourForm.isPromo
    const parsedOriginal = Number(tourForm.giaGoc) || 0

    onSaveTour({
      id: editingTour?.id,
      maTour: tourForm.maTour.trim() || undefined,
      tenTour: tourForm.tenTour.trim(),
      diemDen: tourForm.diemDen.trim(),
      diemKhoiHanh: tourForm.diemKhoiHanh.trim() || undefined,
      khuVuc: tourForm.khuVuc,
      soNgay: Number(tourForm.soNgay) || 1,
      ngayKhoiHanh: tourForm.ngayKhoiHanh.trim(),
      ngayKhoiHanhList: editingTour?.ngayKhoiHanhList ?? [
        tourForm.ngayKhoiHanh.trim(),
      ],
      gia: currentPrice,
      giaGoc:
        promoEnabled && parsedOriginal > currentPrice
          ? parsedOriginal
          : undefined,
      suatUuDai: promoEnabled ? Math.max(1, Number(tourForm.suatUuDai) || 1) : undefined,
      chuongTrinhUuDai: promoEnabled ? tourForm.chuongTrinhUuDai : undefined,
      soChoToiDa: Number(tourForm.soChoToiDa) || 1,
      soChoConLai: editingTour
        ? Math.min(editingTour.soChoConLai, Number(tourForm.soChoToiDa) || 1)
        : Number(tourForm.soChoToiDa) || 1,
      moTa:
        tourForm.moTa.trim() ||
        'Hành trình khám phá điểm đến đặc sắc cùng hướng dẫn viên chuyên nghiệp.',
      thumbnailTheme: tourForm.thumbnailTheme,
      anhBiaUrl: tourForm.anhBiaUrl.trim() || undefined,
      ngayCapNhatGanNhat: getTodayDdmmyyyy(),
      lichTrinh:
        normalizedSchedule.length > 0
          ? normalizedSchedule
          : [
              {
                day: 1,
                title: 'Khởi hành — Tham quan điểm đến',
                diemDen: tourForm.diemDen.trim(),
                description:
                  'Đón khách, nhận phòng và khám phá địa danh nổi bật.',
              },
            ],
    })
    setTourModalOpen(false)
  }

  const renderOrderRow = (order: BookingOrder) => {
    const statusMeta = ORDER_STATUS_META[order.trangThai]
    const isTerminal = isTerminalOrderStatus(order.trangThai)
    const isWaitlist = order.trangThai === 'danh_sach_cho'
    const waitlistPos = isWaitlist ? getWaitlistPosition(orders, order) : 0
    const linkedTour = tours.find((t) => t.id === order.tourId)
    const overdueWarning = isOrderReadyForForfeiture(order)
    const daysUntil = getDaysUntilDeparture(order.ngayKhoiHanh)
    const daThu = order.thanhToanList.reduce((sum, p) => sum + p.soTien, 0)

    return (
      <div key={order.id} className="card admin-order-row">
        <div>
          <div className="admin-order-code">{order.maDon}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Đặt: {order.ngayDat}
          </div>
          {isWaitlist && waitlistPos > 0 && (
            <div style={{ fontSize: 11.5, color: '#6d28d9', fontWeight: 700 }}>
              Hàng chờ #{waitlistPos}
            </div>
          )}
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>{order.khachHang}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {order.soDienThoai}
          </div>
        </div>
        <div>
          <div className="admin-order-tour-name">{order.tenTour}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            KH: {order.ngayKhoiHanh} · {order.soKhach} khách
            {isWaitlist && linkedTour
              ? ` (Tour còn ${linkedTour.soChoConLai} chỗ)`
              : ''}
          </div>
          {overdueWarning && (
            <div style={{ fontSize: 11.5, color: '#b45309', fontWeight: 600, marginTop: 2 }}>
              ⚠ Sắp khởi hành (
              {daysUntil !== null && daysUntil >= 0
                ? `còn ${daysUntil} ngày`
                : 'quá hạn'}
              ) — Chưa xác nhận/TT đủ
            </div>
          )}
        </div>
        <div>
          <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
            {formatCurrencyVND(order.tongTien)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--accent-green)' }}>
            Đã thu: {formatCurrencyVND(daThu)}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className={`status-badge ${statusMeta.badgeClass}`}>
            {statusMeta.label}
          </span>
          {order.xacNhanDiTour && !isTerminal && !isWaitlist && (
            <span style={{ fontSize: 11, color: '#15803d', fontWeight: 600 }}>
              ✓ Khách đã xác nhận đi
            </span>
          )}
        </div>
        <div className="admin-row-actions">
          <button
            type="button"
            className="btn btn-primary btn-xs"
            onClick={() => setDetailOrderId(order.id)}
            title="Xem chi tiết và điều chỉnh thông tin đặt tour"
          >
            Điều chỉnh
          </button>
          {isWaitlist ? (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              disabled={(linkedTour?.soChoConLai ?? 0) < order.soKhach}
              onClick={() =>
                onTransitionOrder(
                  order.id,
                  'cho_xac_nhan',
                  undefined,
                  'Admin chuyển từ danh sách chờ sang Chờ xác nhận',
                )
              }
              title="Chuyển từ Danh sách chờ sang đơn chính thức"
            >
              Chuyển vào đơn
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              disabled={order.trangThai !== 'cho_xac_nhan'}
              onClick={() =>
                onTransitionOrder(
                  order.id,
                  'da_xac_nhan',
                  undefined,
                  'Xác nhận nhanh từ danh sách',
                )
              }
              title="Chuyển sang Đã xác nhận"
            >
              Xác nhận
            </button>
          )}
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
          {!isWaitlist && (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              disabled={order.trangThai !== 'da_dat_coc'}
              onClick={() => openPaymentModal(order, 'da_thanh_toan')}
              title="Ghi nhận đã thanh toán"
            >
              Đã thanh toán
            </button>
          )}
          {order.trangThai === 'da_thanh_toan' && (
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() =>
                onTransitionOrder(
                  order.id,
                  'da_di_tour',
                  undefined,
                  'Đánh dấu hoàn thành tour',
                )
              }
            >
              Đã đi tour
            </button>
          )}
          {overdueWarning && (
            <button
              type="button"
              className="btn btn-danger-outline btn-xs"
              onClick={() =>
                onTransitionOrder(
                  order.id,
                  'mat_coc',
                  undefined,
                  'Quá hạn xác nhận & thanh toán trước 2 ngày — mất cọc, chuyển chỗ DS chờ',
                )
              }
              title="Đánh dấu mất cọc và tự động chuyển chỗ sang danh sách chờ"
            >
              Mất cọc &amp; Chuyển chờ
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost-border btn-xs"
            disabled={isTerminal}
            onClick={() =>
              onTransitionOrder(
                order.id,
                'da_huy',
                undefined,
                isWaitlist
                  ? 'Admin hủy đăng ký danh sách chờ'
                  : 'Hủy nhanh từ danh sách quản trị',
              )
            }
          >
            Hủy
          </button>
        </div>
      </div>
    )
  }

  return (
    <AdminLayout
      activeSection={activeSection}
      currentUser={currentUser}
      onNavigateAdmin={onNavigateAdmin}
      onGoPublicSite={onGoPublicSite}
      onLogout={onLogout}
    >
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

            <div className="admin-orders-list">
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
                Quản lý danh sách đặt tour
              </h1>
              {(orderSearch ||
                orderStatusFilter !== 'all' ||
                orderTourFilter !== 'all' ||
                orderDateFilter) && (
                <button
                  type="button"
                  className="back-link-btn"
                  style={{ margin: 0 }}
                  onClick={() => {
                    setOrderSearch('')
                    setOrderStatusFilter('all')
                    setOrderTourFilter('all')
                    setOrderDateFilter('')
                  }}
                >
                  Xóa bộ lọc ({filteredOrders.length} đơn)
                </button>
              )}
            </div>

            <div className="admin-booking-summary">
              <div className="card admin-summary-chip">
                <span>Tổng đơn đang lọc</span>
                <strong>{bookingFilterStats.count} đơn</strong>
              </div>
              <div className="card admin-summary-chip">
                <span>Chờ xác nhận / DS chờ</span>
                <strong>
                  {bookingFilterStats.pendingCount} / {bookingFilterStats.waitlistCount} đơn
                </strong>
              </div>
              <div className="card admin-summary-chip">
                <span>Tổng giá trị</span>
                <strong>{formatCurrencyVND(bookingFilterStats.totalValue)}</strong>
              </div>
              <div className="card admin-summary-chip">
                <span>Đã thu thực tế</span>
                <strong style={{ color: 'var(--accent-green)' }}>
                  {formatCurrencyVND(bookingFilterStats.totalCollected)}
                </strong>
              </div>
            </div>

            <div
              className="card admin-modal-section"
              style={{
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                background: 'rgba(245, 243, 216, 0.96)',
              }}
            >
              <div style={{ fontSize: 13 }}>
                <strong style={{ color: 'var(--palette-delft)' }}>
                  Quản lý Danh sách chờ &amp; Xác nhận trước 2 ngày:
                </strong>{' '}
                Hiện có{' '}
                <strong style={{ color: '#6d28d9' }}>
                  {bookingFilterStats.waitlistCount} đơn danh sách chờ
                </strong>{' '}
                và{' '}
                <strong style={{ color: '#b45309' }}>
                  {bookingFilterStats.overdueCount} đơn sắp khởi hành (≤ 2 ngày) chưa
                  xác nhận/thanh toán đủ
                </strong>
                .
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() =>
                    setOrderStatusFilter(
                      orderStatusFilter === 'danh_sach_cho'
                        ? 'all'
                        : 'danh_sach_cho',
                    )
                  }
                >
                  {orderStatusFilter === 'danh_sach_cho'
                    ? 'Hiện tất cả đơn'
                    : `Lọc Danh sách chờ (${bookingFilterStats.waitlistCount})`}
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-xs"
                  disabled={bookingFilterStats.overdueCount === 0}
                  onClick={onProcessOverdueWaitlist}
                >
                  Xử lý mất cọc quá hạn (≤ 2 ngày) &amp; Chuyển DS chờ
                </button>
              </div>
            </div>

            <div className="admin-filter-row-wide">
              <input
                type="text"
                className="input-control"
                placeholder="Tìm theo mã đơn, tên khách, SĐT, tên tour..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
              <select
                className="select-control"
                value={orderTourFilter}
                onChange={(e) => setOrderTourFilter(e.target.value)}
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
                value={orderStatusFilter}
                onChange={(e) =>
                  setOrderStatusFilter(e.target.value as 'all' | OrderStatus)
                }
                aria-label="Lọc theo trạng thái"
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
              <input
                type="date"
                className="input-control"
                value={orderDateFilter}
                onChange={(e) => setOrderDateFilter(e.target.value)}
                aria-label="Lọc theo ngày khởi hành"
                title="Lọc theo ngày khởi hành"
              />
            </div>

            <div className="status-legend">
              Quy tắc chuyển bước: Chờ xác nhận → Đã xác nhận → Đã đặt cọc → Đã
              thanh toán → Đã đi tour. Nhấn <strong>Điều chỉnh</strong> để đổi
              tour, ngày khởi hành, số khách, thông tin liên hệ hoặc ghi nhận
              thanh toán chi tiết.
            </div>

            <div className="admin-orders-list">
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

            <div
              className="admin-filter-row"
              style={{
                gridTemplateColumns: 'minmax(0, 1fr) 160px 185px 175px',
                marginBottom: 14,
              }}
            >
              <input
                type="text"
                className="input-control"
                placeholder="Tìm theo tên tour, mã tour hoặc điểm đến..."
                value={tourSearch}
                onChange={(e) => setTourSearch(e.target.value)}
              />
              <select
                className="select-control"
                value={tourRegionFilter}
                onChange={(e) =>
                  setTourRegionFilter(e.target.value as 'all' | TourRegion)
                }
                aria-label="Lọc theo khu vực miền"
              >
                <option value="all">Tất cả vùng miền</option>
                {TOUR_REGION_OPTIONS.map((reg) => (
                  <option key={reg.key} value={reg.key}>
                    {reg.label}
                  </option>
                ))}
              </select>
              <select
                className="select-control"
                value={tourCityFilter}
                onChange={(e) => setTourCityFilter(e.target.value)}
                aria-label="Lọc theo danh mục điểm đến thành phố"
              >
                <option value="all">Tất cả điểm đến</option>
                {cityDirectory.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              <select
                className="select-control"
                value={tourPromoFilter}
                onChange={(e) =>
                  setTourPromoFilter(
                    e.target.value as 'all' | 'promo_only' | 'regular_only',
                  )
                }
                aria-label="Lọc theo trạng thái ưu đãi"
              >
                <option value="all">Tất cả trạng thái giá</option>
                <option value="promo_only">Tour đang ưu đãi</option>
                <option value="regular_only">Tour giá thường</option>
              </select>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tên tour</th>
                    <th>Điểm đến · Thành phố</th>
                    <th>Khởi hành</th>
                    <th>Giá / khách</th>
                    <th>Chỗ trống / Chờ xác nhận</th>
                    <th>Cập nhật gần nhất</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTours.map((tour) => {
                    const pending = pendingSeatsByTour[tour.id] ?? 0
                    return (
                      <tr key={tour.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {tour.anhBiaUrl ? (
                              <img
                                src={tour.anhBiaUrl}
                                alt={tour.tenTour}
                                className="admin-tour-mini-thumb"
                              />
                            ) : (
                              <span className="admin-tour-mini-badge">SVG</span>
                            )}
                            <div>
                              <div style={{ fontWeight: 600 }}>{tour.tenTour}</div>
                              {(tour.chuongTrinhUuDai ||
                                (tour.giaGoc && tour.giaGoc > tour.gia)) && (
                                <span
                                  className="status-badge badge-red"
                                  style={{ marginTop: 4, fontSize: 10.5 }}
                                >
                                  Ưu đãi
                                  {tour.suatUuDai
                                    ? ` · ${tour.suatUuDai} suất`
                                    : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>{tour.diemDen}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {TOUR_REGION_LABELS[inferTourRegion(tour.diemDen, tour.khuVuc)]}
                          </div>
                        </td>
                        <td>
                          {tour.ngayKhoiHanh} ({tour.soNgay} ngày)
                        </td>
                        <td style={{ color: 'var(--primary)', fontWeight: 600 }}>
                          {tour.giaGoc && tour.giaGoc > tour.gia && (
                            <div
                              style={{
                                fontSize: 11.5,
                                color: 'var(--text-muted)',
                                textDecoration: 'line-through',
                                fontWeight: 400,
                              }}
                            >
                              {formatCurrencyVND(tour.giaGoc)}
                            </div>
                          )}
                          <div>{formatCurrencyVND(tour.gia)}</div>
                        </td>
                        <td>
                          <div>
                            <strong>{tour.soChoConLai}</strong> / {tour.soChoToiDa} chỗ
                          </div>
                          <div style={{ fontSize: 12, color: pending > 0 ? '#b45309' : 'var(--text-muted)' }}>
                            Chờ xác nhận: {pending} chỗ
                          </div>
                        </td>
                        <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          {tour.ngayCapNhatGanNhat}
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
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeSection === 'customers' && (
          <>
            <h1 className="page-title">Quản lý khách hàng & Phân quyền Admin</h1>

            {/* Phần thêm Admin mới: thêm Gmail mới để lần sau đăng nhập Admin */}
            <section className="card admin-modal-section" style={{ marginBottom: 18 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginBottom: 12,
                }}
              >
                <div>
                  <h2 className="admin-modal-subtitle" style={{ margin: 0 }}>
                    Thêm Admin mới (Cấp quyền Gmail đăng nhập Admin)
                  </h2>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    Thêm Gmail mới tại đây để lần sau tài khoản đó có thể đăng
                    nhập vào trang Admin. Email chưa được thêm sẽ bị chặn với
                    thông báo &ldquo;Bạn chưa được cấp quyền truy cập&rdquo;.
                  </div>
                </div>
                <span className="status-badge badge-indigo">
                  {users.filter((u) => u.role === 'admin' && !u.biKhoa).length}{' '}
                  Admin đang hoạt động
                </span>
              </div>

              <form
                className="booking-form"
                onSubmit={async (e) => {
                  e.preventDefault()
                  setCreatingAdmin(true)
                  try {
                    const ok = await onCreateAdmin({
                      hoTen: newAdminName.trim(),
                      email: newAdminEmail.trim(),
                      password: newAdminPassword.trim() || '12345@',
                      soDienThoai: newAdminPhone.trim(),
                    })
                    if (ok) {
                      setNewAdminName('')
                      setNewAdminEmail('')
                      setNewAdminPassword('12345@')
                      setNewAdminPhone('')
                    }
                  } finally {
                    setCreatingAdmin(false)
                  }
                }}
              >
                <div className="admin-filter-row-wide" style={{ marginBottom: 0 }}>
                  <div className="field-group">
                    <label className="field-label" htmlFor="new-admin-gmail">
                      Gmail / Email Admin mới
                    </label>
                    <input
                      id="new-admin-gmail"
                      type="email"
                      required
                      className="input-control"
                      placeholder="tenadmin@gmail.com"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="new-admin-name">
                      Họ và tên Admin
                    </label>
                    <input
                      id="new-admin-name"
                      type="text"
                      required
                      className="input-control"
                      placeholder="Nguyễn Văn Quản Trị"
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="new-admin-pwd">
                      Mật khẩu Admin
                    </label>
                    <input
                      id="new-admin-pwd"
                      type="text"
                      required
                      minLength={5}
                      className="input-control"
                      placeholder="12345@"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="new-admin-phone">
                      Số điện thoại (tùy chọn)
                    </label>
                    <input
                      id="new-admin-phone"
                      type="tel"
                      className="input-control"
                      placeholder="0909 123 456"
                      value={newAdminPhone}
                      onChange={(e) => setNewAdminPhone(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={creatingAdmin}
                  >
                    {creatingAdmin ? 'Đang cấp quyền...' : '+ Thêm Admin mới'}
                  </button>
                </div>
              </form>
            </section>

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
                            user.role === 'admin'
                              ? 'badge-indigo'
                              : user.role === 'cskh'
                                ? 'badge-purple'
                                : 'badge-teal'
                          }`}
                        >
                          {user.role === 'admin'
                            ? 'Admin'
                            : user.role === 'cskh'
                              ? 'CSKH'
                              : 'Thành viên'}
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
                            disabled={
                              user.id === currentUser.id || user.role === 'cskh'
                            }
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
            <div className="card admin-profile-card" style={{ maxWidth: 680 }}>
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
      {/* Modal chi tiết & điều chỉnh đặt tour */}
      {detailOrder && (
        <AdminOrderDetailModal
          key={detailOrder.id}
          order={detailOrder}
          tours={tours}
          onClose={() => setDetailOrderId(null)}
          onUpdateOrder={onUpdateOrder}
          onTransitionOrder={onTransitionOrder}
          onAddPayment={onAddPayment}
        />
      )}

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
          <div className="modal-panel modal-panel-lg modal-panel-scroll">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">
                  {editingTour ? 'Cập nhật thông tin tour' : 'Thêm tour mới'}
                </h2>
                {editingTour && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    Cập nhật gần nhất: {editingTour.ngayCapNhatGanNhat}
                  </div>
                )}
              </div>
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
                    Điểm đến / Thành phố
                  </label>
                  <input
                    id="tour-dest"
                    type="text"
                    list="admin-city-directory"
                    required
                    className="input-control"
                    placeholder="Chọn hoặc nhập thành phố..."
                    value={tourForm.diemDen}
                    onChange={(e) => {
                      const nextDest = e.target.value
                      setTourForm((f) => ({
                        ...f,
                        diemDen: nextDest,
                        khuVuc: inferTourRegion(nextDest),
                      }))
                    }}
                  />
                  <datalist id="admin-city-directory">
                    {cityDirectory.map((city) => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="tour-region">
                    Khu vực / Vùng miền
                  </label>
                  <select
                    id="tour-region"
                    className="select-control"
                    value={tourForm.khuVuc}
                    onChange={(e) =>
                      setTourForm((f) => ({
                        ...f,
                        khuVuc: e.target.value as TourRegion,
                      }))
                    }
                  >
                    {TOUR_REGION_OPTIONS.map((reg) => (
                      <option key={reg.key} value={reg.key}>
                        {reg.label}
                      </option>
                    ))}
                  </select>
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

              <div className="profile-grid">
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
                  <label className="field-label" htmlFor="tour-theme">
                    Chủ đề minh họa mặc định
                  </label>
                  <select
                    id="tour-theme"
                    className="select-control"
                    value={tourForm.thumbnailTheme}
                    onChange={(e) =>
                      setTourForm((f) => ({
                        ...f,
                        thumbnailTheme: e.target.value as Tour['thumbnailTheme'],
                      }))
                    }
                  >
                    <option value="halong">Vịnh Hạ Long</option>
                    <option value="danang">Đà Nẵng · Hội An</option>
                    <option value="phuquoc">Phú Quốc</option>
                    <option value="sapa">Sapa · Tây Bắc</option>
                    <option value="dalat">Đà Lạt</option>
                    <option value="nhatrang">Biển Miền Trung</option>
                  </select>
                </div>
              </div>

              {/* Mục riêng: Chỉnh sửa tour ưu đãi & khuyến mãi */}
              <div className="admin-modal-section">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                    marginBottom: 10,
                  }}
                >
                  <div className="admin-modal-subtitle" style={{ margin: 0 }}>
                    Chỉnh sửa tour ưu đãi &amp; khuyến mãi
                  </div>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--palette-delft)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={tourForm.isPromo}
                      onChange={(e) =>
                        setTourForm((f) => ({
                          ...f,
                          isPromo: e.target.checked,
                          giaGoc:
                            e.target.checked && f.giaGoc <= f.gia
                              ? Math.round(f.gia * 1.15)
                              : f.giaGoc,
                        }))
                      }
                    />
                    Áp dụng ưu đãi giảm giá cho tour này
                  </label>
                </div>

                <div className="profile-grid" style={{ marginBottom: tourForm.isPromo ? 10 : 0 }}>
                  <div className="field-group">
                    <label className="field-label" htmlFor="tour-code">
                      Mã tour
                    </label>
                    <input
                      id="tour-code"
                      type="text"
                      className="input-control"
                      placeholder="VD: THL-QN01"
                      value={tourForm.maTour}
                      onChange={(e) =>
                        setTourForm((f) => ({ ...f, maTour: e.target.value }))
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="tour-departure-city">
                      Điểm khởi hành
                    </label>
                    <input
                      id="tour-departure-city"
                      type="text"
                      className="input-control"
                      placeholder="VD: TP. Hồ Chí Minh / Hà Nội"
                      value={tourForm.diemKhoiHanh}
                      onChange={(e) =>
                        setTourForm((f) => ({
                          ...f,
                          diemKhoiHanh: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                {tourForm.isPromo && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      background: 'rgba(254, 226, 226, 0.35)',
                      border: '1px solid rgba(220, 38, 38, 0.25)',
                    }}
                  >
                    <div className="profile-grid" style={{ marginBottom: 8 }}>
                      <div className="field-group">
                        <label className="field-label" htmlFor="tour-promo-campaign">
                          Chương trình khuyến mãi
                        </label>
                        <select
                          id="tour-promo-campaign"
                          className="select-control"
                          value={tourForm.chuongTrinhUuDai}
                          onChange={(e) =>
                            setTourForm((f) => ({
                              ...f,
                              chuongTrinhUuDai: e.target.value,
                            }))
                          }
                        >
                          {PROMO_CAMPAIGNS.map((camp) => (
                            <option key={camp.id} value={camp.id}>
                              {camp.tag}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field-group">
                        <label className="field-label" htmlFor="tour-promo-slots">
                          Số suất ưu đãi còn lại
                        </label>
                        <input
                          id="tour-promo-slots"
                          type="number"
                          min={1}
                          className="input-control"
                          value={tourForm.suatUuDai}
                          onChange={(e) =>
                            setTourForm((f) => ({
                              ...f,
                              suatUuDai: Number(e.target.value) || 1,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="tour-original-price">
                        Giá gốc trước giảm (VND) — Giá đang bán:{' '}
                        {formatCurrencyVND(Number(tourForm.gia) || 0)}
                      </label>
                      <input
                        id="tour-original-price"
                        type="number"
                        min={0}
                        step={50000}
                        className="input-control"
                        value={tourForm.giaGoc}
                        onChange={(e) =>
                          setTourForm((f) => ({
                            ...f,
                            giaGoc: Number(e.target.value) || 0,
                          }))
                        }
                      />
                      {tourForm.giaGoc > tourForm.gia ? (
                        <div style={{ fontSize: 12, color: '#b91c1c', fontWeight: 600 }}>
                          Giảm {formatCurrencyVND(tourForm.giaGoc - tourForm.gia)} (-
                          {Math.round(
                            ((tourForm.giaGoc - tourForm.gia) / tourForm.giaGoc) *
                              100,
                          )}
                          %)
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: '#b45309' }}>
                          Nhập giá gốc lớn hơn giá bán hiện tại để hiển thị mức giảm giá.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Phần cập nhật hình ảnh tour */}
              <div className="admin-modal-section">
                <div className="admin-modal-subtitle" style={{ marginBottom: 8 }}>
                  Cập nhật hình ảnh bìa tour
                </div>
                <div className="tour-image-editor-grid">
                  <div className="tour-image-preview-box">
                    <TourThumbnail
                      theme={tourForm.thumbnailTheme}
                      title={tourForm.tenTour || 'Xem trước ảnh tour'}
                      imageUrl={tourForm.anhBiaUrl || undefined}
                      tagLabel={tourForm.diemDen || undefined}
                    />
                  </div>
                  <div className="booking-form" style={{ gap: 10 }}>
                    <div className="field-group">
                      <label className="field-label" htmlFor="tour-image-url">
                        Đường dẫn URL hình ảnh
                      </label>
                      <input
                        id="tour-image-url"
                        type="text"
                        className="input-control"
                        placeholder="https://... hoặc tải ảnh từ máy"
                        value={tourForm.anhBiaUrl}
                        onChange={(e) =>
                          setTourForm((f) => ({ ...f, anhBiaUrl: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="tour-image-file">
                        Tải ảnh từ thiết bị
                      </label>
                      <input
                        id="tour-image-file"
                        type="file"
                        accept="image/*"
                        className="input-control"
                        style={{ paddingTop: 7 }}
                        onChange={handleTourImageUpload}
                      />
                    </div>
                    {tourForm.anhBiaUrl && (
                      <button
                        type="button"
                        className="btn btn-ghost-border btn-xs"
                        onClick={() =>
                          setTourForm((f) => ({ ...f, anhBiaUrl: '' }))
                        }
                      >
                        Xóa ảnh tùy chỉnh (dùng ảnh mặc định)
                      </button>
                    )}
                  </div>
                </div>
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

              {/* Phần lịch trình & điểm đến từng ngày */}
              <div className="admin-modal-section">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <div className="admin-modal-subtitle" style={{ margin: 0 }}>
                    Lịch trình & Điểm đến theo ngày
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={handleAddScheduleDay}
                  >
                    + Thêm ngày
                  </button>
                </div>

                <div className="schedule-editor-list">
                  {tourForm.lichTrinh.map((item, idx) => (
                    <div key={idx} className="schedule-editor-item">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 6,
                        }}
                      >
                        <strong style={{ fontSize: 12.5 }}>
                          Ngày {idx + 1}
                        </strong>
                        {tourForm.lichTrinh.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-xs"
                            onClick={() => handleRemoveScheduleDay(idx)}
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                      <div className="profile-grid" style={{ marginBottom: 8 }}>
                        <input
                          type="text"
                          className="input-control"
                          placeholder="Tiêu đề lịch trình trong ngày"
                          value={item.title}
                          onChange={(e) =>
                            handleScheduleChange(idx, 'title', e.target.value)
                          }
                        />
                        <input
                          type="text"
                          className="input-control"
                          placeholder="Điểm đến trong ngày (VD: Đảo Ti Tốp · Hang Luồn)"
                          value={item.diemDen ?? ''}
                          onChange={(e) =>
                            handleScheduleChange(idx, 'diemDen', e.target.value)
                          }
                        />
                      </div>
                      <input
                        type="text"
                        className="input-control"
                        placeholder="Mô tả chi tiết hoạt động trong ngày..."
                        value={item.description}
                        onChange={(e) =>
                          handleScheduleChange(idx, 'description', e.target.value)
                        }
                      />
                    </div>
                  ))}
                </div>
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
    </AdminLayout>
  )
}
