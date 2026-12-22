import { useEffect, type ReactNode } from 'react'
import type { UserProfile } from '../../shared/types/tour'
import { AdminForbiddenPage } from '../pages/AdminForbiddenPage'

interface AdminGuardProps {
  currentUser: UserProfile | null
  onRedirectToLogin: () => void
  onGoClientHome: () => void
  onGoLogin: () => void
  children: ReactNode
}

export function AdminGuard({
  currentUser,
  onRedirectToLogin,
  onGoClientHome,
  onGoLogin,
  children,
}: AdminGuardProps) {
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

  if (currentUser.role !== 'admin') {
    return (
      <AdminForbiddenPage
        currentUser={currentUser}
        onGoClientHome={onGoClientHome}
        onGoLogin={onGoLogin}
      />
    )
  }

  return <>{children}</>
}
