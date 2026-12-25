import { INITIAL_SUPPORT_THREADS } from '../data/cskhData'
import {
  INITIAL_ORDERS,
  INITIAL_TOURS,
  INITIAL_USERS,
} from '../data/mockData'
import type {
  BookingOrder,
  SupportThread,
  Tour,
  UserProfile,
} from '../types/tour'

export interface PortalSession {
  user: UserProfile
  token: string | null
}

const TOURS_KEY = 'thalassa_tours_v1'
const ORDERS_KEY = 'thalassa_orders_v1'
const USERS_KEY = 'thalassa_users_v1'
const CLIENT_SESSION_KEY = 'thalassa_client_session_v1'
const ADMIN_SESSION_KEY = 'thalassa_admin_session_v1'
const SUPPORT_THREADS_KEY = 'thalassa_support_threads_v1'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Bỏ qua nếu vượt dung lượng localStorage (ví dụ ảnh upload lớn)
  }
}

export function loadToursStore(): Tour[] {
  const loaded = readJson<Tour[]>(TOURS_KEY, INITIAL_TOURS)
  const defaultById = new Map(INITIAL_TOURS.map((t) => [t.id, t]))
  let changed = false

  // Hợp nhất tỉnh thành mới sau sáp nhập (34 tỉnh thành) cho các tour mặc định
  const legacyDestFix: Record<string, { old: string; next: string; region: Tour['khuVuc'] }> = {
    'tour-3': { old: 'Phú Quốc', next: 'An Giang', region: 'mien_tay' },
    'tour-7': { old: 'Bình Định', next: 'Gia Lai', region: 'mien_trung' },
    'tour-10': { old: 'Côn Đảo', next: 'TP. Hồ Chí Minh', region: 'mien_nam' },
  }

  const hydrated = loaded.map((tour) => {
    const def = defaultById.get(tour.id)
    if (!def) return tour
    const next: Tour = { ...tour }
    let tourChanged = false

    const fix = legacyDestFix[tour.id]
    if (fix && next.diemDen === fix.old) {
      next.diemDen = fix.next
      next.khuVuc = fix.region
      tourChanged = true
    }

    if (!next.anhBiaUrl && def.anhBiaUrl) {
      next.anhBiaUrl = def.anhBiaUrl
      tourChanged = true
    }
    if (!next.anhBoSuuTap && def.anhBoSuuTap) {
      next.anhBoSuuTap = def.anhBoSuuTap
      tourChanged = true
    }
    if (!next.maTour && def.maTour) {
      next.maTour = def.maTour
      tourChanged = true
    }
    if (!next.diemKhoiHanh && def.diemKhoiHanh) {
      next.diemKhoiHanh = def.diemKhoiHanh
      tourChanged = true
    }
    if (next.giaGoc === undefined && def.giaGoc !== undefined) {
      next.giaGoc = def.giaGoc
      tourChanged = true
    }
    if (next.suatUuDai === undefined && def.suatUuDai !== undefined) {
      next.suatUuDai = def.suatUuDai
      tourChanged = true
    }
    if (!next.chuongTrinhUuDai && def.chuongTrinhUuDai) {
      next.chuongTrinhUuDai = def.chuongTrinhUuDai
      tourChanged = true
    }
    if (tourChanged) {
      changed = true
      return next
    }
    return tour
  })

  // Bổ sung các tour mới trong 34 tỉnh thành nếu localStorage chỉ có danh sách cũ
  const existingIds = new Set(hydrated.map((t) => t.id))
  for (const defTour of INITIAL_TOURS) {
    if (!existingIds.has(defTour.id)) {
      hydrated.push(defTour)
      changed = true
    }
  }

  if (changed) {
    saveToursStore(hydrated)
  }
  return hydrated
}

export function saveToursStore(tours: Tour[]): void {
  writeJson(TOURS_KEY, tours)
}

export function loadOrdersStore(): BookingOrder[] {
  const loaded = readJson<BookingOrder[]>(ORDERS_KEY, INITIAL_ORDERS)
  const existingIds = new Set(loaded.map((o) => o.id))
  const next = [...loaded]
  let changed = false
  for (const defOrder of INITIAL_ORDERS) {
    if (!existingIds.has(defOrder.id)) {
      next.push(defOrder)
      changed = true
    }
  }
  if (changed) {
    saveOrdersStore(next)
  }
  return next
}

export function saveOrdersStore(orders: BookingOrder[]): void {
  writeJson(ORDERS_KEY, orders)
}

export function loadUsersStore(): UserProfile[] {
  const loaded = readJson<UserProfile[]>(USERS_KEY, INITIAL_USERS)
  let changed = false
  let updated = loaded.map((u) => {
    if (u.id === 'user-admin-1') {
      const nextEmail =
        u.email.toLowerCase() !== 'admin@gmail.com' ? 'admin@gmail.com' : u.email
      const nextName =
        u.hoTen === 'Phạm Hoàng Nam' ? 'Nguyễn Thị Ngọc Ánh' : u.hoTen
      if (nextEmail !== u.email || nextName !== u.hoTen || u.role !== 'admin') {
        changed = true
        return { ...u, email: nextEmail, hoTen: nextName, role: 'admin' as const }
      }
    }
    return u
  })

  if (!updated.some((u) => u.email.toLowerCase() === 'admin@gmail.com')) {
    updated = [...updated, INITIAL_USERS[3]]
    changed = true
  }

  const defaultCskh = INITIAL_USERS.find((u) => u.role === 'cskh')
  if (
    defaultCskh &&
    !updated.some((u) => u.email.toLowerCase() === defaultCskh.email.toLowerCase())
  ) {
    updated = [...updated, defaultCskh]
    changed = true
  }

  if (changed) {
    saveUsersStore(updated)
  }
  return updated
}

export function saveUsersStore(users: UserProfile[]): void {
  writeJson(USERS_KEY, users)
}

function hydrateSessionAdminName(
  session: PortalSession | null,
  storageKey: string,
): PortalSession | null {
  if (
    session?.user.id === 'user-admin-1' &&
    session.user.hoTen === 'Phạm Hoàng Nam'
  ) {
    const next: PortalSession = {
      ...session,
      user: { ...session.user, hoTen: 'Nguyễn Thị Ngọc Ánh' },
    }
    writeJson(storageKey, next)
    return next
  }
  return session
}

export function loadClientSession(): PortalSession | null {
  return hydrateSessionAdminName(
    readJson<PortalSession | null>(CLIENT_SESSION_KEY, null),
    CLIENT_SESSION_KEY,
  )
}

export function saveClientSession(session: PortalSession | null): void {
  if (!session) {
    window.localStorage.removeItem(CLIENT_SESSION_KEY)
  } else {
    writeJson(CLIENT_SESSION_KEY, session)
  }
}

export function loadAdminSession(): PortalSession | null {
  return hydrateSessionAdminName(
    readJson<PortalSession | null>(ADMIN_SESSION_KEY, null),
    ADMIN_SESSION_KEY,
  )
}

export function saveAdminSession(session: PortalSession | null): void {
  if (!session) {
    window.localStorage.removeItem(ADMIN_SESSION_KEY)
  } else {
    writeJson(ADMIN_SESSION_KEY, session)
  }
}

export function loadSupportThreadsStore(): SupportThread[] {
  return readJson<SupportThread[]>(SUPPORT_THREADS_KEY, INITIAL_SUPPORT_THREADS)
}

export function saveSupportThreadsStore(threads: SupportThread[]): void {
  writeJson(SUPPORT_THREADS_KEY, threads)
}

export const STORE_KEYS = {
  TOURS_KEY,
  ORDERS_KEY,
  USERS_KEY,
  CLIENT_SESSION_KEY,
  ADMIN_SESSION_KEY,
  SUPPORT_THREADS_KEY,
}
