import crypto from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect } from 'vite'

interface TokenPayload {
  sub: string
  email: string
  hoTen: string
  role: 'member' | 'cskh' | 'admin'
  exp: number
}

interface ServerUserRecord {
  id: string
  hoTen: string
  email: string
  soDienThoai: string
  diaChi: string
  role: 'member' | 'cskh' | 'admin'
  biKhoa: boolean
  ngayTao: string
}

const SERVER_SIGNING_SECRET =
  process.env.ADMIN_TOKEN_SECRET || crypto.randomBytes(32).toString('hex')

// Danh sách mật khẩu lưu riêng phía server (không trả về client)
const SERVER_ADMIN_CREDENTIALS = new Map<string, string>([
  ['admin@gmail.com', '12345@'],
])
const SERVER_CSKH_CREDENTIALS = new Map<string, string>([
  ['cskh@gmail.com', '12345@'],
])
const SERVER_MEMBER_PASSWORDS = new Map<string, string>()

const SERVER_USERS: ServerUserRecord[] = [
  {
    id: 'user-member-1',
    hoTen: 'Nguyễn Minh Anh',
    email: 'minhanh@example.com',
    soDienThoai: '0912345678',
    diaChi: '124 Nguyễn Trãi, Thanh Xuân, Hà Nội',
    role: 'member',
    biKhoa: false,
    ngayTao: '10/10/2026',
  },
  {
    id: 'user-member-2',
    hoTen: 'Trần Quốc Bảo',
    email: 'quocbao@example.com',
    soDienThoai: '0987654321',
    diaChi: '45 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    role: 'member',
    biKhoa: false,
    ngayTao: '18/10/2026',
  },
  {
    id: 'user-member-3',
    hoTen: 'Lê Thu Hà',
    email: 'thuha@example.com',
    soDienThoai: '0903456123',
    diaChi: '88 Trần Phú, Hải Châu, Đà Nẵng',
    role: 'member',
    biKhoa: true,
    ngayTao: '02/11/2026',
  },
  {
    id: 'user-admin-1',
    hoTen: 'Nguyễn Thị Ngọc Ánh',
    email: 'admin@gmail.com',
    soDienThoai: '0909000111',
    diaChi: '01 Tràng Tiền, Hoàn Kiếm, Hà Nội',
    role: 'admin',
    biKhoa: false,
    ngayTao: '01/09/2026',
  },
  {
    id: 'user-cskh-1',
    hoTen: 'Nguyễn Bảo Trâm',
    email: 'cskh@gmail.com',
    soDienThoai: '0908111222',
    diaChi: '190 Pasteur, Quận 3, TP. Hồ Chí Minh',
    role: 'cskh',
    biKhoa: false,
    ngayTao: '05/09/2026',
  },
]

const ORDER_FLOW_STEPS = [
  'cho_xac_nhan',
  'da_xac_nhan',
  'da_dat_coc',
  'da_thanh_toan',
  'da_di_tour',
] as const

function signToken(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto
    .createHmac('sha256', SERVER_SIGNING_SECRET)
    .update(body)
    .digest('base64url')
  return `${body}.${sig}`
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, sig] = parts
  const expectedSig = crypto
    .createHmac('sha256', SERVER_SIGNING_SECRET)
    .update(body)
    .digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length) return null
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null

  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as TokenPayload
    if (!parsed.exp || Date.now() > parsed.exp) return null
    return parsed
  } catch {
    return null
  }
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, unknown>
  } catch {
    return {}
  }
}

function extractBearerToken(req: IncomingMessage): string | null {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) return null
  return auth.slice('Bearer '.length).trim()
}

export function createAdminApiMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const urlPath = (req.url ?? '').split('?')[0]

    // Xác thực đăng nhập chung (unified/client) và cổng Admin (/admin/login)
    if (urlPath === '/api/auth/login' && req.method === 'POST') {
      const body = await readJsonBody(req)
      const email = String(body.email ?? '').trim().toLowerCase()
      const password = String(body.password ?? '')
      const portal =
        body.portal === 'admin'
          ? 'admin'
          : body.portal === 'unified'
            ? 'unified'
            : 'client'

      if (!email) {
        sendJson(res, 400, { message: 'Email không được để trống.' })
        return
      }

      const matched = SERVER_USERS.find(
        (u) => u.email.toLowerCase() === email,
      )

      // Kiểm tra riêng khi vào trang Admin (/admin/login)
      if (portal === 'admin') {
        if (!matched || matched.role !== 'admin') {
          sendJson(res, 403, {
            error: 'Forbidden',
            message: 'Bạn chưa được cấp quyền truy cập',
          })
          return
        }
        if (matched.biKhoa) {
          sendJson(res, 403, {
            error: 'Forbidden',
            message: 'Tài khoản này hiện đang bị khóa.',
          })
          return
        }
        const expectedPwd = SERVER_ADMIN_CREDENTIALS.get(email) ?? '12345@'
        if (password !== expectedPwd) {
          sendJson(res, 401, {
            error: 'Unauthorized',
            message: 'Mật khẩu quản trị không chính xác.',
          })
          return
        }

        const token = signToken({
          sub: matched.id,
          email: matched.email,
          hoTen: matched.hoTen,
          role: 'admin',
          exp: Date.now() + 8 * 60 * 60 * 1000,
        })
        sendJson(res, 200, { token, user: matched })
        return
      }

      // Trang đăng nhập chung (/login): hỗ trợ cả Admin (đúng email & mật khẩu) và Khách hàng như cũ
      if (matched) {
        if (matched.biKhoa) {
          sendJson(res, 403, {
            error: 'Forbidden',
            message: 'Tài khoản này hiện đang bị khóa.',
          })
          return
        }

        if (matched.role === 'admin') {
          const expectedPwd = SERVER_ADMIN_CREDENTIALS.get(email) ?? '12345@'
          if (password !== expectedPwd) {
            sendJson(res, 401, {
              error: 'Unauthorized',
              message: 'Mật khẩu quản trị không chính xác.',
            })
            return
          }
        } else if (matched.role === 'cskh') {
          const expectedPwd = SERVER_CSKH_CREDENTIALS.get(email) ?? '12345@'
          if (password !== expectedPwd) {
            sendJson(res, 401, {
              error: 'Unauthorized',
              message: 'Mật khẩu Chăm sóc khách hàng không chính xác.',
            })
            return
          }
        } else if (SERVER_MEMBER_PASSWORDS.has(email)) {
          if (SERVER_MEMBER_PASSWORDS.get(email) !== password) {
            sendJson(res, 401, {
              error: 'Unauthorized',
              message: 'Mật khẩu không chính xác.',
            })
            return
          }
        }

        const token = signToken({
          sub: matched.id,
          email: matched.email,
          hoTen: matched.hoTen,
          role: matched.role,
          exp: Date.now() + 8 * 60 * 60 * 1000,
        })
        sendJson(res, 200, { token, user: matched })
        return
      }

      // Email chưa có trong dữ liệu -> yêu cầu đăng ký trước
      sendJson(res, 404, {
        error: 'Not Found',
        message: 'Gmail không tồn tại',
      })
      return
    }

    if (urlPath === '/api/auth/register' && req.method === 'POST') {
      const body = await readJsonBody(req)
      const email = String(body.email ?? '').trim().toLowerCase()
      const hoTen = String(body.hoTen ?? '').trim()
      const soDienThoai = String(body.soDienThoai ?? '').trim()
      const diaChi = String(body.diaChi ?? '').trim()
      const password = String(body.password ?? '')

      if (!email || !hoTen || !soDienThoai || !diaChi || password.length < 6) {
        sendJson(res, 400, {
          message:
            'Vui lòng điền đầy đủ họ tên, số điện thoại, địa chỉ, email và mật khẩu (tối thiểu 6 ký tự).',
        })
        return
      }

      if (SERVER_USERS.some((u) => u.email.toLowerCase() === email)) {
        sendJson(res, 409, { message: 'Email này đã được đăng ký trước đó.' })
        return
      }

      // Không cho phép tự đặt role = admin khi đăng ký
      const newMember: ServerUserRecord = {
        id: `user-${Date.now()}`,
        hoTen,
        email,
        soDienThoai,
        diaChi,
        role: 'member',
        biKhoa: false,
        ngayTao: new Date().toLocaleDateString('vi-VN'),
      }
      SERVER_USERS.unshift(newMember)
      SERVER_MEMBER_PASSWORDS.set(email, password)

      const token = signToken({
        sub: newMember.id,
        email: newMember.email,
        hoTen: newMember.hoTen,
        role: 'member',
        exp: Date.now() + 8 * 60 * 60 * 1000,
      })
      sendJson(res, 201, { token, user: newMember })
      return
    }

    if (urlPath === '/api/auth/me' && req.method === 'GET') {
      const token = extractBearerToken(req)
      const payload = token ? verifyToken(token) : null
      if (!payload) {
        sendJson(res, 401, {
          error: 'Unauthorized',
          message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
        })
        return
      }
      sendJson(res, 200, { user: payload })
      return
    }

    // Middleware bảo vệ toàn bộ endpoint /api/admin/* phía server
    if (urlPath.startsWith('/api/admin')) {
      const token = extractBearerToken(req)
      const payload = token ? verifyToken(token) : null
      if (!payload) {
        sendJson(res, 401, {
          error: 'Unauthorized',
          message: 'Yêu cầu xác thực Quản trị viên (401 Unauthorized).',
        })
        return
      }
      if (payload.role !== 'admin') {
        sendJson(res, 403, {
          error: 'Forbidden',
          message: 'Bạn chưa được cấp quyền truy cập',
        })
        return
      }

      if (urlPath === '/api/admin/session' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, admin: payload })
        return
      }

      // Thêm Admin mới (cấp quyền Gmail để đăng nhập trang Admin)
      if (urlPath === '/api/admin/admins' && req.method === 'POST') {
        const body = await readJsonBody(req)
        const email = String(body.email ?? '').trim().toLowerCase()
        const hoTen = String(body.hoTen ?? '').trim()
        const soDienThoai = String(body.soDienThoai ?? '').trim() || 'Chưa cập nhật'
        const password = String(body.password ?? '').trim() || '12345@'

        if (!email || !email.includes('@')) {
          sendJson(res, 400, { message: 'Vui lòng nhập địa chỉ Gmail/email hợp lệ.' })
          return
        }
        if (password.length < 5) {
          sendJson(res, 400, { message: 'Mật khẩu Admin phải có ít nhất 5 ký tự.' })
          return
        }

        const existing = SERVER_USERS.find(
          (u) => u.email.toLowerCase() === email,
        )
        if (existing) {
          if (existing.role === 'admin') {
            sendJson(res, 409, {
              message: `Email ${email} đã được cấp quyền Admin trước đó.`,
            })
            return
          }
          existing.role = 'admin'
          existing.biKhoa = false
          if (hoTen) existing.hoTen = hoTen
          SERVER_ADMIN_CREDENTIALS.set(email, password)
          sendJson(res, 200, { ok: true, user: existing })
          return
        }

        const newAdmin: ServerUserRecord = {
          id: `user-admin-${Date.now()}`,
          hoTen: hoTen || email.split('@')[0],
          email,
          soDienThoai,
          diaChi: 'Quản trị viên hệ thống',
          role: 'admin',
          biKhoa: false,
          ngayTao: new Date().toLocaleDateString('vi-VN'),
        }
        SERVER_USERS.unshift(newAdmin)
        SERVER_ADMIN_CREDENTIALS.set(email, password)
        sendJson(res, 201, { ok: true, user: newAdmin })
        return
      }

      if (
        urlPath.match(/^\/api\/admin\/orders\/[^/]+\/transition$/) &&
        req.method === 'POST'
      ) {
        const body = await readJsonBody(req)
        const fromStatus = String(body.fromStatus ?? '')
        const nextStatus = String(body.nextStatus ?? '')

        if (fromStatus === 'da_di_tour' || fromStatus === 'da_huy' || fromStatus === 'mat_coc') {
          sendJson(res, 400, {
            message: 'Đơn đã ở trạng thái cuối, không thể chuyển tiếp.',
          })
          return
        }

        if (nextStatus === 'mat_coc') {
          if (fromStatus === 'danh_sach_cho') {
            sendJson(res, 400, {
              message: 'Đơn ở danh sách chờ chưa đặt cọc nên không áp dụng mất cọc.',
            })
            return
          }
          sendJson(res, 200, { ok: true, actor: payload.hoTen })
          return
        }

        if (fromStatus === 'danh_sach_cho') {
          if (nextStatus !== 'cho_xac_nhan' && nextStatus !== 'da_huy') {
            sendJson(res, 400, {
              message: 'Đơn danh sách chờ chỉ được chuyển sang Chờ xác nhận hoặc Đã hủy.',
            })
            return
          }
          sendJson(res, 200, { ok: true, actor: payload.hoTen })
          return
        }

        if (nextStatus !== 'da_huy') {
          const currIdx = ORDER_FLOW_STEPS.indexOf(
            fromStatus as (typeof ORDER_FLOW_STEPS)[number],
          )
          const nextIdx = ORDER_FLOW_STEPS.indexOf(
            nextStatus as (typeof ORDER_FLOW_STEPS)[number],
          )
          if (currIdx === -1 || nextIdx !== currIdx + 1) {
            sendJson(res, 400, {
              message:
                'Server từ chối chuyển trạng thái: không được nhảy cóc hoặc lùi bước.',
            })
            return
          }
        }

        sendJson(res, 200, { ok: true, actor: payload.hoTen })
        return
      }

      if (
        urlPath.match(/^\/api\/admin\/orders\/[^/]+\/adjust$/) &&
        req.method === 'PATCH'
      ) {
        const body = await readJsonBody(req)
        const soKhach = Number(body.soKhach ?? 0)
        if (!Number.isInteger(soKhach) || soKhach < 1) {
          sendJson(res, 400, { message: 'Số hành khách phải là số nguyên ≥ 1.' })
          return
        }
        sendJson(res, 200, { ok: true, actor: payload.hoTen })
        return
      }

      if (
        urlPath.match(/^\/api\/admin\/orders\/[^/]+\/payments$/) &&
        req.method === 'POST'
      ) {
        const body = await readJsonBody(req)
        const soTien = Number(body.soTien ?? 0)
        const loai = String(body.loai ?? '')
        if (soTien <= 0 || (loai !== 'dat_coc' && loai !== 'thanh_toan')) {
          sendJson(res, 400, { message: 'Thông tin khoản thanh toán không hợp lệ.' })
          return
        }
        sendJson(res, 200, { ok: true, actor: payload.hoTen })
        return
      }

      if (
        urlPath.match(/^\/api\/admin\/customers\/[^/]+$/) &&
        req.method === 'PATCH'
      ) {
        const targetId = urlPath.split('/').pop()
        if (targetId === payload.sub) {
          sendJson(res, 400, {
            message: 'Không thể tự khóa hoặc đổi vai trò của chính mình.',
          })
          return
        }
        const body = await readJsonBody(req)
        const targetUser = SERVER_USERS.find((u) => u.id === targetId)
        if (targetUser && body.action === 'toggle_role') {
          targetUser.role = targetUser.role === 'admin' ? 'member' : 'admin'
          if (
            targetUser.role === 'admin' &&
            !SERVER_ADMIN_CREDENTIALS.has(targetUser.email.toLowerCase())
          ) {
            SERVER_ADMIN_CREDENTIALS.set(targetUser.email.toLowerCase(), '12345@')
          }
        }
        if (targetUser && body.action === 'toggle_lock') {
          targetUser.biKhoa = !targetUser.biKhoa
        }
        sendJson(res, 200, { ok: true, actor: payload.hoTen })
        return
      }

      if (urlPath.startsWith('/api/admin/tours')) {
        sendJson(res, 200, { ok: true, actor: payload.hoTen })
        return
      }

      sendJson(res, 200, { ok: true, actor: payload.hoTen })
      return
    }

    next()
  }
}
