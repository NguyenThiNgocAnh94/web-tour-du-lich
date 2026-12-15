import { useState } from 'react'

interface AuthModalProps {
  mode: 'login' | 'register' | 'forgot'
  onClose: () => void
  onSwitchMode: (mode: 'login' | 'register' | 'forgot') => void
  onLoginSubmit: (email: string, password: string) => void
  onRegisterSubmit: (data: {
    hoTen: string
    email: string
    soDienThoai: string
    password: string
  }) => void
  onQuickDemoLogin: (role: 'member' | 'admin') => void
}

export function AuthModal({
  mode,
  onClose,
  onSwitchMode,
  onLoginSubmit,
  onRegisterSubmit,
  onQuickDemoLogin,
}: AuthModalProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [hoTen, setHoTen] = useState('')
  const [soDienThoai, setSoDienThoai] = useState('')
  const [forgotSent, setForgotSent] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === 'login') {
      onLoginSubmit(email.trim(), password)
    } else if (mode === 'register') {
      onRegisterSubmit({
        hoTen: hoTen.trim(),
        email: email.trim(),
        soDienThoai: soDienThoai.trim(),
        password,
      })
    } else {
      setForgotSent(true)
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <h2 className="modal-title">
            {mode === 'login' && 'Đăng nhập tài khoản'}
            {mode === 'register' && 'Đăng ký thành viên'}
            {mode === 'forgot' && 'Quên mật khẩu'}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="booking-form">
          {mode === 'register' && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-fullname">
                  Họ và tên
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  className="input-control"
                  placeholder="Nguyễn Văn A"
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="auth-phone">
                  Số điện thoại
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  required
                  className="input-control"
                  placeholder="0912 345 678"
                  value={soDienThoai}
                  onChange={(e) => setSoDienThoai(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              className="input-control"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {mode !== 'forgot' && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-password">
                Mật khẩu
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                className="input-control"
                placeholder="Tối thiểu 6 ký tự"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          {mode === 'forgot' && forgotSent && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: '#ccfbf1',
                color: '#0f766e',
                fontSize: 13,
              }}
            >
              Đã gửi hướng dẫn đặt lại mật khẩu tới email của bạn (mô phỏng).
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-full">
            {mode === 'login' && 'Đăng nhập'}
            {mode === 'register' && 'Tạo tài khoản'}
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
              Truy cập nhanh bản xem trước:
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                style={{ flex: 1 }}
                onClick={() => onQuickDemoLogin('member')}
              >
                Khách thành viên
              </button>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                style={{ flex: 1 }}
                onClick={() => onQuickDemoLogin('admin')}
              >
                Quản trị viên
              </button>
            </div>
          </div>
        )}

        <div
          style={{
            marginTop: 16,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13,
            color: 'var(--text-secondary)',
          }}
        >
          {mode === 'login' ? (
            <>
              <button
                type="button"
                className="back-link-btn"
                style={{ margin: 0 }}
                onClick={() => onSwitchMode('forgot')}
              >
                Quên mật khẩu?
              </button>
              <button
                type="button"
                className="back-link-btn"
                style={{ margin: 0 }}
                onClick={() => onSwitchMode('register')}
              >
                Chưa có tài khoản? Đăng ký
              </button>
            </>
          ) : (
            <button
              type="button"
              className="back-link-btn"
              style={{ margin: 0 }}
              onClick={() => {
                setForgotSent(false)
                onSwitchMode('login')
              }}
            >
              ← Quay lại đăng nhập
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
