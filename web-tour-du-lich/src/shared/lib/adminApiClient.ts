import type { UserProfile } from '../types/tour'

export interface ServerAuthResult {
  ok: boolean
  status: number
  token?: string
  user?: UserProfile
  message?: string
}

export interface ServerActionResult {
  ok: boolean
  status: number
  message?: string
}

export async function apiLogin(payload: {
  email: string
  password: string
  portal: 'unified' | 'client' | 'admin'
}): Promise<ServerAuthResult> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      return { ok: false, status: 503, message: 'Server API chưa khả dụng.' }
    }
    const data = (await res.json()) as {
      token?: string
      user?: UserProfile
      message?: string
    }
    return {
      ok: res.ok,
      status: res.status,
      token: data.token,
      user: data.user,
      message: data.message,
    }
  } catch {
    return { ok: false, status: 503, message: 'Không thể kết nối tới máy chủ xác thực.' }
  }
}

export async function apiRegister(payload: {
  hoTen: string
  email: string
  soDienThoai: string
  diaChi: string
  password: string
}): Promise<ServerAuthResult> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      return { ok: false, status: 503 }
    }
    const data = (await res.json()) as {
      token?: string
      user?: UserProfile
      message?: string
    }
    return {
      ok: res.ok,
      status: res.status,
      token: data.token,
      user: data.user,
      message: data.message,
    }
  } catch {
    return { ok: false, status: 503 }
  }
}

export async function apiCreateAdminAccount(
  token: string | null,
  payload: {
    hoTen: string
    email: string
    password: string
    soDienThoai?: string
  },
): Promise<ServerAuthResult> {
  try {
    const res = await fetch('/api/admin/admins', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    })
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      return { ok: false, status: 503 }
    }
    const data = (await res.json()) as {
      user?: UserProfile
      message?: string
    }
    return {
      ok: res.ok,
      status: res.status,
      user: data.user,
      message: data.message,
    }
  } catch {
    return { ok: false, status: 503, message: 'Không thể kết nối tới API quản trị.' }
  }
}

export async function apiAdminRequest(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  token: string | null,
  body?: unknown,
): Promise<ServerActionResult> {
  try {
    const res = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      // Static hosting fallback (không có Vite/Node middleware) — không báo lỗi giả
      return { ok: true, status: 200 }
    }
    const data = (await res.json()) as { message?: string }
    return {
      ok: res.ok,
      status: res.status,
      message: data.message,
    }
  } catch {
    return { ok: false, status: 503, message: 'Lỗi kết nối API quản trị.' }
  }
}
