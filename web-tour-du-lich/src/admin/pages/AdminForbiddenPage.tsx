import '../styles/admin.css'
import type { UserProfile } from '../../shared/types/tour'

interface AdminForbiddenPageProps {
  currentUser: UserProfile | null
  onGoClientHome: () => void
  onGoLogin: () => void
}

export function AdminForbiddenPage({
  currentUser,
  onGoClientHome,
  onGoLogin,
}: AdminForbiddenPageProps) {
  return (
    <div className="admin-auth-shell">
      <div className="admin-forbidden-card" role="alert">
        <div className="admin-forbidden-code">403</div>
        <span className="status-badge badge-red">403 Forbidden</span>
        <h1 className="page-title" style={{ marginTop: 14, marginBottom: 8 }}>
          Bạn chưa được cấp quyền truy cập
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
          {currentUser
            ? `Email "${currentUser.email}" hiện chưa được cấp quyền Admin trong hệ thống. Vui lòng liên hệ Quản trị viên để thêm Gmail của bạn vào danh sách Admin.`
            : 'Vui lòng đăng nhập bằng Gmail đã được cấp quyền Quản trị viên.'}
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
            Đăng nhập tài khoản khác (/login)
          </button>
        </div>
      </div>
    </div>
  )
}
