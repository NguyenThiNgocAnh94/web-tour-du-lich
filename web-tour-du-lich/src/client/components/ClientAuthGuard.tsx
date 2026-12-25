import type { ReactNode } from 'react'
import type { UserProfile } from '../../shared/types/tour'

interface ClientAuthGuardProps {
  currentUser: UserProfile | null
  onGoLogin: () => void
  onGoHome: () => void
  onGoAdmin: () => void
  onGoCskh: () => void
  children: ReactNode
}

export function ClientAuthGuard({
  currentUser,
  onGoLogin,
  onGoHome,
  onGoAdmin,
  onGoCskh,
  children,
}: ClientAuthGuardProps) {
  if (!currentUser) {
    return (
      <main className="page-main">
        <div className="container">
          <div className="card client-guard-card">
            <span className="status-badge badge-blue">Khu vực Khách hàng</span>
            <h1 className="page-title" style={{ marginTop: 12, marginBottom: 8 }}>
              Yêu cầu đăng nhập Khách thành viên
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
              Vui lòng đăng nhập bằng tài khoản Khách hàng tại{' '}
              <code>/login</code> để xem hồ sơ cá nhân, theo dõi tiến trình
              thanh toán và quản lý đơn đặt tour của bạn.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onGoLogin}
              >
                Đến trang đăng nhập (/login)
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onGoHome}
              >
                Xem danh sách tour
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (currentUser.role === 'admin' || currentUser.role === 'cskh') {
    const isCskh = currentUser.role === 'cskh'
    return (
      <main className="page-main">
        <div className="container">
          <div className="card client-guard-card">
            <span className="status-badge badge-indigo">Tách biệt phân hệ</span>
            <h1 className="page-title" style={{ marginTop: 12, marginBottom: 8 }}>
              {isCskh ? 'Tài khoản Chăm sóc khách hàng' : 'Tài khoản Quản trị viên'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
              Trang <code>/member</code> chỉ dành cho Khách hàng thành viên. Bạn
              có thể quay lại{' '}
              {isCskh ? 'trang Chăm sóc khách hàng' : 'trang quản lý Admin'} hoặc
              về xem tour.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={isCskh ? onGoCskh : onGoAdmin}
              >
                {isCskh
                  ? 'Trang Chăm sóc khách hàng (/cskh)'
                  : 'Trang quản lý Admin (/admin)'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onGoHome}
              >
                Về trang chủ (/)
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return <>{children}</>
}
