import type { BookingOrder, OrderStatus, Tour } from '../types/tour'
import { ddmmyyyyToIso, getTodayDdmmyyyy } from '../utils/format'

const ACTIVE_PRE_DEPARTURE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'cho_xac_nhan',
  'da_xac_nhan',
  'da_dat_coc',
])

export function parseDdmmyyyy(ddmmyyyy: string): Date | null {
  const parts = ddmmyyyy.split('/')
  if (parts.length !== 3) return null
  const [dd, mm, yyyy] = parts.map((p) => Number.parseInt(p, 10))
  if (Number.isNaN(dd) || Number.isNaN(mm) || Number.isNaN(yyyy)) return null
  const d = new Date(yyyy, mm - 1, dd)
  if (
    d.getFullYear() !== yyyy ||
    d.getMonth() !== mm - 1 ||
    d.getDate() !== dd
  ) {
    return null
  }
  d.setHours(0, 0, 0, 0)
  return d
}

export function getDaysUntilDeparture(
  ngayKhoiHanh: string,
  now: Date = new Date(),
): number | null {
  const dep = parseDdmmyyyy(ngayKhoiHanh)
  if (!dep) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((dep.getTime() - today.getTime()) / 86400000)
}

export function isWithinPreDepartureWindow(
  order: BookingOrder,
  now: Date = new Date(),
): boolean {
  if (
    order.trangThai === 'danh_sach_cho' ||
    order.trangThai === 'da_huy' ||
    order.trangThai === 'mat_coc' ||
    order.trangThai === 'da_di_tour'
  ) {
    return false
  }
  const days = getDaysUntilDeparture(order.ngayKhoiHanh, now)
  return days !== null && days <= 2
}

export function isOrderPendingConfirmationOrPayment(
  order: BookingOrder,
  now: Date = new Date(),
): boolean {
  if (!isWithinPreDepartureWindow(order, now)) return false
  const daThu = order.thanhToanList.reduce((sum, p) => sum + p.soTien, 0)
  const isPaidFull = order.trangThai === 'da_thanh_toan' || daThu >= order.tongTien
  return !order.xacNhanDiTour || !isPaidFull
}

export function isOrderReadyForForfeiture(
  order: BookingOrder,
  now: Date = new Date(),
): boolean {
  if (!ACTIVE_PRE_DEPARTURE_STATUSES.has(order.trangThai)) return false
  return isOrderPendingConfirmationOrPayment(order, now)
}

export function getWaitlistPosition(
  orders: BookingOrder[],
  order: BookingOrder,
): number {
  if (order.trangThai !== 'danh_sach_cho') return 0
  const queue = orders
    .filter((o) => o.tourId === order.tourId && o.trangThai === 'danh_sach_cho')
    .sort((a, b) => ddmmyyyyToIso(a.ngayDat).localeCompare(ddmmyyyyToIso(b.ngayDat)))
  const idx = queue.findIndex((o) => o.id === order.id)
  return idx >= 0 ? idx + 1 : 0
}

export function promoteWaitlistForTour(
  orders: BookingOrder[],
  tours: Tour[],
  tourId: string,
  actorName: string,
  reasonPrefix = 'Tự động chuyển từ danh sách chờ do có chỗ trống',
): {
  nextOrders: BookingOrder[]
  nextTours: Tour[]
  promotedOrders: BookingOrder[]
} {
  const targetTour = tours.find((t) => t.id === tourId)
  if (!targetTour || targetTour.soChoConLai <= 0) {
    return { nextOrders: orders, nextTours: tours, promotedOrders: [] }
  }

  let availableSeats = targetTour.soChoConLai
  const today = getTodayDdmmyyyy()

  // Ưu tiên khách đăng ký danh sách chờ sớm nhất (FIFO)
  const waitlistQueue = orders
    .map((o, idx) => ({ order: o, idx }))
    .filter(
      (item) =>
        item.order.tourId === tourId &&
        item.order.trangThai === 'danh_sach_cho',
    )
    .sort((a, b) => {
      const dateCmp = ddmmyyyyToIso(a.order.ngayDat).localeCompare(
        ddmmyyyyToIso(b.order.ngayDat),
      )
      return dateCmp !== 0 ? dateCmp : b.idx - a.idx
    })

  const promotedIds = new Set<string>()
  const promotedOrders: BookingOrder[] = []

  for (const item of waitlistQueue) {
    if (item.order.soKhach <= availableSeats) {
      availableSeats -= item.order.soKhach
      promotedIds.add(item.order.id)
    }
  }

  if (promotedIds.size === 0) {
    return { nextOrders: orders, nextTours: tours, promotedOrders: [] }
  }

  const nextOrders = orders.map((o) => {
    if (!promotedIds.has(o.id)) return o
    const updated: BookingOrder = {
      ...o,
      trangThai: 'cho_xac_nhan',
      ngayCapNhatGanNhat: today,
      lichSuTrangThai: [
        ...(o.lichSuTrangThai ?? []),
        {
          id: `hist-wl-${Date.now()}-${o.id}`,
          tuTrangThai: 'danh_sach_cho',
          denTrangThai: 'cho_xac_nhan',
          nguoiDoi: actorName,
          thoiGian: today,
          lyDo: `${reasonPrefix} (đã giữ ${o.soKhach} chỗ — vui lòng đặt cọc/thanh toán trước khởi hành).`,
        },
      ],
    }
    promotedOrders.push(updated)
    return updated
  })

  const nextTours = tours.map((t) =>
    t.id === tourId ? { ...t, soChoConLai: availableSeats } : t,
  )

  return { nextOrders, nextTours, promotedOrders }
}

export function forfeitAndPromoteOrders(
  orders: BookingOrder[],
  tours: Tour[],
  orderIdsToForfeit: string[],
  actorName: string,
  reason = 'Không xác nhận đi tour và thanh toán đủ trước ngày khởi hành 2 ngày — mất cọc, tự động chuyển chỗ cho danh sách chờ',
): {
  nextOrders: BookingOrder[]
  nextTours: Tour[]
  forfeitedCount: number
  promotedOrders: BookingOrder[]
} {
  const targetIdSet = new Set(orderIdsToForfeit)
  if (targetIdSet.size === 0) {
    return {
      nextOrders: orders,
      nextTours: tours,
      forfeitedCount: 0,
      promotedOrders: [],
    }
  }

  const today = getTodayDdmmyyyy()
  const freedSeatsByTour = new Map<string, number>()
  let forfeitedCount = 0

  let workingOrders = orders.map((o) => {
    if (!targetIdSet.has(o.id)) return o
    if (!ACTIVE_PRE_DEPARTURE_STATUSES.has(o.trangThai)) return o
    forfeitedCount += 1
    freedSeatsByTour.set(
      o.tourId,
      (freedSeatsByTour.get(o.tourId) ?? 0) + o.soKhach,
    )
    return {
      ...o,
      trangThai: 'mat_coc' as const,
      daMatCoc: true,
      ngayCapNhatGanNhat: today,
      lichSuTrangThai: [
        ...(o.lichSuTrangThai ?? []),
        {
          id: `hist-forfeit-${Date.now()}-${o.id}`,
          tuTrangThai: o.trangThai,
          denTrangThai: 'mat_coc' as const,
          nguoiDoi: actorName,
          thoiGian: today,
          lyDo: reason,
        },
      ],
    }
  })

  if (forfeitedCount === 0) {
    return {
      nextOrders: orders,
      nextTours: tours,
      forfeitedCount: 0,
      promotedOrders: [],
    }
  }

  let workingTours = tours.map((t) => {
    const freed = freedSeatsByTour.get(t.id) ?? 0
    if (freed <= 0) return t
    return {
      ...t,
      soChoConLai: Math.min(t.soChoToiDa, t.soChoConLai + freed),
    }
  })

  const allPromoted: BookingOrder[] = []
  for (const tourId of freedSeatsByTour.keys()) {
    const res = promoteWaitlistForTour(
      workingOrders,
      workingTours,
      tourId,
      actorName,
      'Tự động chuyển suất từ đơn mất cọc/quá hạn xác nhận',
    )
    workingOrders = res.nextOrders
    workingTours = res.nextTours
    allPromoted.push(...res.promotedOrders)
  }

  return {
    nextOrders: workingOrders,
    nextTours: workingTours,
    forfeitedCount,
    promotedOrders: allPromoted,
  }
}
