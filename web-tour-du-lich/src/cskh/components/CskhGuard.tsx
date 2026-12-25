import { useEffect, type ReactNode } from 'react'
import '../../admin/styles/admin.css'
import type { UserProfile } from '../../shared/types/tour'

interface CskhGuardProps {
  currentUser: UserProfile | null
  onRedirectToLogin: () => void
  onGoClientHome: () => void
  onGoLogin: () => void
  children: ReactNode
}

export function CskhGuard({
  currentUser,
  onRedirectToLogin,
  onGoClientHome,
  onGoLogin,
  children,
}: CskhGuardProps) {
  useEffect(() => {
    if (!currentUser) {
      onRedirectToLogin()
    }
  }, [currentUser, onRedirectToLogin])

  if (!currentUser) {
    return (
      <div className="admin-auth-shell">
        <div className="admin-login-card" style={{ textAlign: 'center' }}>
          <span className="status-badge badge-indigo">Yêu cầu đăng nhập</span>
          <p style={{ marginTop: 12, color: 'var(--text-secondary)' }}>
            Đang chuyển hướng tới trang đăng nhập <code>/login</code>...
          </p>
        </div>
      </div>
    )
  }

  if (currentUser.role !== 'cskh') {
    return (
      <div className="admin-auth-shell">
        <div className="admin-forbidden-card" role="alert">
          <div className="admin-forbidden-code">403</div>
          <span className="status-badge badge-red">Chỉ dành cho CSKH</span>
          <h1 className="page-title" style={{ marginTop: 14, marginBottom: 8 }}>
            Khu vực Chăm sóc khách hàng
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            Email &quot;{currentUser.email}&quot; không thuộc tài khoản Chăm sóc khách
            hàng. Vui lòng đăng nhập bằng tài khoản CSKH (<code>cskh@gmail.com</code>).
          </p>
          <div
            style={{
              display: 'flex',
              gap: 10,
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onGoClientHome}
            >
              Quay về trang chủ (/)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onGoLogin}
            >
              Đăng nhập tài khoản CSKH (/login)
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
