import type { ReactNode } from 'react'
import '../styles/admin.css'
import thalassaLogoWhite from '../../assets/thalassa-logo-white.png'
import type { UserProfile } from '../../shared/types/tour'

export type AdminSectionKey =
  | 'customers'
  | 'tours'
  | 'bookings'
  | 'reports'
  | 'profile'

const ADMIN_NAV_ITEMS: { key: AdminSectionKey; label: string; path: string }[] = [
  { key: 'customers', label: 'Quản lý khách hàng & Admin', path: '/admin/customers' },
  { key: 'tours', label: 'Quản lý thông tin tour', path: '/admin/tours' },
  { key: 'bookings', label: 'Quản lý danh sách đặt tour', path: '/admin/bookings' },
  { key: 'reports', label: 'Báo cáo thống kê', path: '/admin/reports' },
  { key: 'profile', label: 'Hồ sơ cá nhân', path: '/admin/profile' },
]

interface AdminLayoutProps {
  activeSection: AdminSectionKey
  currentUser: UserProfile
  onNavigateAdmin: (path: string) => void
  onGoPublicSite: () => void
  onLogout: () => void
  children: ReactNode
}

export function AdminLayout({
  activeSection,
  currentUser,
  onNavigateAdmin,
  onGoPublicSite,
  onLogout,
  children,
}: AdminLayoutProps) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Menu quản trị">
        <div className="admin-brand">
          <img
            src={thalassaLogoWhite}
            alt="THALASSA."
            className="brand-logo-img"
          />
          <span>Cổng Quản trị · /admin</span>
        </div>

        <div className="admin-operator-pill">
          <strong>{currentUser.hoTen}</strong>
          <span>Quản trị viên (Admin)</span>
        </div>

        {ADMIN_NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`admin-nav-item ${activeSection === item.key ? 'active' : ''}`}
            onClick={() => onNavigateAdmin(item.path)}
          >
            {item.label}
          </button>
        ))}

        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid rgba(135, 174, 206, 0.28)',
          }}
        >
          <button
            type="button"
            className="admin-nav-item"
            onClick={onGoPublicSite}
          >
            ← Giao diện Khách hàng (/)
          </button>
          <button
            type="button"
            className="admin-nav-item"
            onClick={onLogout}
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      <main className="admin-main">{children}</main>
    </div>
  )
}
