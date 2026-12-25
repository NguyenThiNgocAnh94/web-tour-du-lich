import { useState } from 'react'

export type ClientAuthMode = 'login' | 'register' | 'forgot'

interface ClientLoginPageProps {
  mode: ClientAuthMode
  onSwitchPath: (path: string) => void
  onLoginSubmit: (
    email: string,
    password: string,
  ) => Promise<string | null> | string | null
  onRegisterSubmit: (data: {
    hoTen: string
    email: string
    soDienThoai: string
    diaChi: string
    password: string
  }) => Promise<string | null> | string | null
  onQuickCustomerDemoLogin: () => void
}

export function ClientLoginPage({
  mode,
  onSwitchPath,
  onLoginSubmit,
  onRegisterSubmit,
  onQuickCustomerDemoLogin,
}: ClientLoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [hoTen, setHoTen] = useState('')
  const [soDienThoai, setSoDienThoai] = useState('')
  const [diaChi, setDiaChi] = useState('')
  const [forgotSent, setForgotSent] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    if (mode === 'forgot') {
      setForgotSent(true)
      return
    }
    if (mode === 'register') {
      if (
        !hoTen.trim() ||
        !soDienThoai.trim() ||
        !diaChi.trim() ||
        !email.trim() ||
        password.length < 6
      ) {
        setAuthError(
          'Vui lòng điền đầy đủ họ tên, số điện thoại, địa chỉ, email và mật khẩu (tối thiểu 6 ký tự).',
        )
        return
      }
      if (password !== confirmPassword) {
        setAuthError('Mật khẩu xác nhận không khớp.')
        return
      }
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        const err = await onLoginSubmit(email.trim(), password)
        if (err) setAuthError(err)
      } else {
        const err = await onRegisterSubmit({
          hoTen: hoTen.trim(),
          email: email.trim(),
          soDienThoai: soDienThoai.trim(),
          diaChi: diaChi.trim(),
          password,
        })
        if (err) setAuthError(err)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="page-main">
      <div className="container">
        <div className="card client-auth-card">
          <div className="client-auth-header">
            <span className="status-badge badge-blue">
              Đăng nhập hệ thống ·{' '}
              {mode === 'login'
                ? '/login'
                : mode === 'register'
                  ? '/register'
                  : '/forgot-password'}
            </span>
            <h1>
              {mode === 'login' && 'Đăng nhập tài khoản'}
              {mode === 'register' && 'Đăng ký thành viên'}
              {mode === 'forgot' && 'Khôi phục mật khẩu'}
            </h1>
            <p>
              {mode === 'login'
                ? 'Khách hàng lần đầu vào trang vui lòng đăng ký đầy đủ thông tin trước khi đăng nhập.'
                : mode === 'register'
                  ? 'Điền đầy đủ thông tin cá nhân để tạo tài khoản thành viên và đăng nhập đặt tour.'
                  : 'Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="booking-form">
            {mode === 'register' && (
              <>
                <div className="field-group">
                  <label className="field-label" htmlFor="client-auth-fullname">
                    Họ và tên
                  </label>
                  <input
                    id="client-auth-fullname"
                    type="text"
                    required
                    className="input-control"
                    placeholder="Nguyễn Văn A"
                    value={hoTen}
                    onChange={(e) => {
                      setHoTen(e.target.value)
                      setAuthError(null)
                    }}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="client-auth-phone">
                    Số điện thoại
                  </label>
                  <input
                    id="client-auth-phone"
                    type="tel"
                    required
                    className="input-control"
                    placeholder="0912 345 678"
                    value={soDienThoai}
                    onChange={(e) => {
                      setSoDienThoai(e.target.value)
                      setAuthError(null)
                    }}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="client-auth-address">
                    Địa chỉ liên hệ
                  </label>
                  <input
                    id="client-auth-address"
                    type="text"
                    required
                    className="input-control"
                    placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
                    value={diaChi}
                    onChange={(e) => {
                      setDiaChi(e.target.value)
                      setAuthError(null)
                    }}
                  />
                </div>
              </>
            )}

            <div className="field-group">
              <label className="field-label" htmlFor="client-auth-email">
                Email / Gmail
              </label>
              <input
                id="client-auth-email"
                type="email"
                required
                className="input-control"
                placeholder="email@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setAuthError(null)
                }}
              />
            </div>

            {mode !== 'forgot' && (
              <div className="field-group">
                <label className="field-label" htmlFor="client-auth-password">
                  Mật khẩu
                </label>
                <input
                  id="client-auth-password"
                  type="password"
                  required
                  minLength={6}
                  className="input-control"
                  placeholder="Tối thiểu 6 ký tự"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setAuthError(null)
                  }}
                />
              </div>
            )}

            {mode === 'register' && (
              <div className="field-group">
                <label className="field-label" htmlFor="client-auth-confirm">
                  Xác nhận mật khẩu
                </label>
                <input
                  id="client-auth-confirm"
                  type="password"
                  required
                  minLength={6}
                  className="input-control"
                  placeholder="Nhập lại mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    setAuthError(null)
                  }}
                />
              </div>
            )}

            {authError && (
              <div className="client-error-box" role="alert">
                {authError}
              </div>
            )}

            {mode === 'forgot' && forgotSent && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'rgba(175, 208, 110, 0.35)',
                  color: '#437118',
                  fontSize: 13,
                }}
              >
                Đã gửi hướng dẫn đặt lại mật khẩu tới email của bạn (mô phỏng).
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting}
            >
              {mode === 'login' && (submitting ? 'Đang đăng nhập...' : 'Đăng nhập')}
              {mode === 'register' &&
                (submitting ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản')}
              {mode === 'forgot' && 'Gửi liên kết khôi phục'}
            </button>
          </form>

          {mode === 'login' && (
            <div
              style={{
                marginTop: 14,
                paddingTop: 14,
                borderTop: '1px solid var(--border-light)',
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  marginBottom: 8,
                }}
              >
                Truy cập nhanh tài khoản Khách hàng mẫu:
              </div>
              <button
                type="button"
                className="btn btn-outline btn-xs btn-full"
                onClick={onQuickCustomerDemoLogin}
              >
                Đăng nhập Khách thành viên mẫu (minhanh@example.com)
              </button>
            </div>
          )}

          <div
            style={{
              marginTop: 16,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
              fontSize: 13,
            }}
          >
            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  className="back-link-btn"
                  style={{ margin: 0 }}
                  onClick={() => {
                    setAuthError(null)
                    onSwitchPath('/forgot-password')
                  }}
                >
                  Quên mật khẩu?
                </button>
                <button
                  type="button"
                  className="back-link-btn"
                  style={{ margin: 0 }}
                  onClick={() => {
                    setAuthError(null)
                    onSwitchPath('/register')
                  }}
                >
                  Chưa có tài khoản? Đăng ký ngay
                </button>
              </>
            ) : (
              <button
                type="button"
                className="back-link-btn"
                style={{ margin: 0 }}
                onClick={() => {
                  setForgotSent(false)
                  setAuthError(null)
                  onSwitchPath('/login')
                }}
              >
                ← Quay lại đăng nhập (/login)
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
