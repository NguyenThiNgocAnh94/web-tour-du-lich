import {
  INITIAL_ORDERS,
  INITIAL_TOURS,
  INITIAL_USERS,
} from '../data/mockData'
import type { BookingOrder, Tour, UserProfile } from '../types/tour'

export interface PortalSession {
  user: UserProfile
  token: string | null
}

const TOURS_KEY = 'thalassa_tours_v1'
const ORDERS_KEY = 'thalassa_orders_v1'
const USERS_KEY = 'thalassa_users_v1'
const CLIENT_SESSION_KEY = 'thalassa_client_session_v1'
const ADMIN_SESSION_KEY = 'thalassa_admin_session_v1'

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
  return readJson<Tour[]>(TOURS_KEY, INITIAL_TOURS)
}

export function saveToursStore(tours: Tour[]): void {
  writeJson(TOURS_KEY, tours)
}

export function loadOrdersStore(): BookingOrder[] {
  return readJson<BookingOrder[]>(ORDERS_KEY, INITIAL_ORDERS)
}

export function saveOrdersStore(orders: BookingOrder[]): void {
  writeJson(ORDERS_KEY, orders)
}

export function loadUsersStore(): UserProfile[] {
  const loaded = readJson<UserProfile[]>(USERS_KEY, INITIAL_USERS)
  const hasDefaultAdmin = loaded.some(
    (u) => u.email.toLowerCase() === 'admin@gmail.com',
  )
  if (!hasDefaultAdmin) {
    const updated = loaded.map((u) =>
      u.id === 'user-admin-1' ? { ...u, email: 'admin@gmail.com', role: 'admin' as const } : u,
    )
    if (
      !updated.some((u) => u.email.toLowerCase() === 'admin@gmail.com')
    ) {
      updated.push(INITIAL_USERS[3])
    }
    saveUsersStore(updated)
    return updated
  }
  return loaded
}

export function saveUsersStore(users: UserProfile[]): void {
  writeJson(USERS_KEY, users)
}

export function loadClientSession(): PortalSession | null {
  return readJson<PortalSession | null>(CLIENT_SESSION_KEY, null)
}

export function saveClientSession(session: PortalSession | null): void {
  if (!session) {
    window.localStorage.removeItem(CLIENT_SESSION_KEY)
  } else {
    writeJson(CLIENT_SESSION_KEY, session)
  }
}

export function loadAdminSession(): PortalSession | null {
  return readJson<PortalSession | null>(ADMIN_SESSION_KEY, null)
}

export function saveAdminSession(session: PortalSession | null): void {
  if (!session) {
    window.localStorage.removeItem(ADMIN_SESSION_KEY)
  } else {
    writeJson(ADMIN_SESSION_KEY, session)
  }
}

export const STORE_KEYS = {
  TOURS_KEY,
  ORDERS_KEY,
  USERS_KEY,
  CLIENT_SESSION_KEY,
  ADMIN_SESSION_KEY,
}
