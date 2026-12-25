import { useState } from 'react'
import thalassaLogoWhite from '../../assets/thalassa-logo-white.png'
import type { UserProfile } from '../../shared/types/tour'

export type ClientNavKey = 'home' | 'tours' | 'my-orders' | 'login'

interface ClientNavbarProps {
  activeNav: ClientNavKey
  currentUser: UserProfile | null
  onNavigate: (path: string) => void
  onLogout: () => void
}

export function ClientNavbar({
  activeNav,
  currentUser,
  onNavigate,
  onLogout,
}: ClientNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleNav = (path: string) => {
    setMobileMenuOpen(false)
    onNavigate(path)
  }

  return (
    <header className="top-navbar">
      <div className="container top-navbar-inner">
        <div className="navbar-left">
          <button
            type="button"
            className="brand-logo"
            onClick={() => handleNav('/')}
            aria-label="THALASSA — Trang chủ"
          >
            <img
              src={thalassaLogoWhite}
              alt="THALASSA."
              className="brand-logo-img"
            />
          </button>

          <nav className="nav-links" aria-label="Điều hướng khách hàng">
            <button
              type="button"
              className={`nav-link ${activeNav === 'home' ? 'active' : ''}`}
              onClick={() => handleNav('/')}
            >
              Trang chủ
            </button>
            <button
              type="button"
              className={`nav-link ${activeNav === 'tours' ? 'active' : ''}`}
              onClick={() => handleNav('/tours')}
            >
              Xem tour
            </button>
            {currentUser?.role !== 'admin' && (
              <button
                type="button"
                className={`nav-link ${activeNav === 'my-orders' ? 'active' : ''}`}
                onClick={() => handleNav('/member')}
              >
                Đơn của tôi
              </button>
            )}
          </nav>
        </div>

        <div className="navbar-right">
          {!currentUser ? (
            <>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleNav('/login')}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleNav('/register')}
              >
                Đăng ký
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="user-pill"
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  handleNav(
                    currentUser.role === 'admin' ? '/admin/reports' : '/member',
                  )
                }
              >
                <span className="user-avatar-dot">
                  {currentUser.hoTen.trim().charAt(0).toUpperCase()}
                </span>
                <span>{currentUser.hoTen}</span>
                <span className="user-role-tag">
                  {currentUser.role === 'admin' ? 'Admin' : 'Khách hàng'}
                </span>
              </button>
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleNav('/admin/reports')}
                >
                  Cổng Quản trị
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost-border btn-sm"
                onClick={onLogout}
              >
                Đăng xuất
              </button>
            </>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Mở menu điều hướng"
          >
            ☰
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          className="container"
          style={{
            paddingTop: 8,
            paddingBottom: 12,
            borderTop: '1px solid rgba(135, 174, 206, 0.28)',
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className={`nav-link ${activeNav === 'home' ? 'active' : ''}`}
            onClick={() => handleNav('/')}
          >
            Trang chủ
          </button>
          <button
            type="button"
            className={`nav-link ${activeNav === 'tours' ? 'active' : ''}`}
            onClick={() => handleNav('/tours')}
          >
            Xem tour
          </button>
          {currentUser?.role !== 'admin' ? (
            <button
              type="button"
              className={`nav-link ${activeNav === 'my-orders' ? 'active' : ''}`}
              onClick={() => handleNav('/member')}
            >
              Đơn của tôi
            </button>
          ) : (
            <button
              type="button"
              className="nav-link"
              onClick={() => handleNav('/admin/reports')}
            >
              Cổng Quản trị
            </button>
          )}
        </div>
      )}
    </header>
  )
}
