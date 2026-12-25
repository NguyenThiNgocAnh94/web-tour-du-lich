import type { ReactNode } from 'react'
import '../../admin/styles/admin.css'
import thalassaLogoWhite from '../../assets/thalassa-logo-white.png'
import type { UserProfile } from '../../shared/types/tour'

export type CskhSectionKey =
  | 'vehicles'
  | 'hotels'
  | 'tickets'
  | 'bookings'
  | 'inbox'
  | 'profile'

const CSKH_NAV_ITEMS: { key: CskhSectionKey; label: string; path: string }[] = [
  { key: 'vehicles', label: 'Đội xe du lịch (15 xe)', path: '/cskh/vehicles' },
  { key: 'hotels', label: 'Khách sạn liên kết', path: '/cskh/hotels' },
  { key: 'tickets', label: 'Vé tham quan & Địa điểm', path: '/cskh/tickets' },
  { key: 'bookings', label: 'Tra cứu đặt vé & tour', path: '/cskh/bookings' },
  { key: 'inbox', label: 'Hộp thư Chatbot', path: '/cskh/inbox' },
  { key: 'profile', label: 'Hồ sơ cá nhân', path: '/cskh/profile' },
]

interface CskhLayoutProps {
  activeSection: CskhSectionKey
  currentUser: UserProfile
  pendingInboxCount: number
  onNavigateCskh: (path: string) => void
  onGoPublicSite: () => void
  onLogout: () => void
  children: ReactNode
}

export function CskhLayout({
  activeSection,
  currentUser,
  pendingInboxCount,
  onNavigateCskh,
  onGoPublicSite,
  onLogout,
  children,
}: CskhLayoutProps) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Menu Chăm sóc khách hàng">
        <div className="admin-brand">
          <img
            src={thalassaLogoWhite}
            alt="THALASSA"
            className="brand-logo-img"
          />
        </div>

        <div className="admin-operator-pill">
          <strong>{currentUser.hoTen}</strong>
          <span>Chăm sóc khách hàng</span>
        </div>

        {CSKH_NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`admin-nav-item ${activeSection === item.key ? 'active' : ''}`}
            onClick={() => onNavigateCskh(item.path)}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span>{item.label}</span>
              {item.key === 'inbox' && pendingInboxCount > 0 && (
                <span
                  className="status-badge badge-red"
                  style={{ padding: '2px 7px', fontSize: 11 }}
                >
                  {pendingInboxCount}
                </span>
              )}
            </span>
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
