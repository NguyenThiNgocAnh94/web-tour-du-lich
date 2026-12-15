import { useState } from 'react'
import type { UserProfile } from '../types/tour'

export type PublicNavKey = 'home' | 'tours' | 'my-orders'

interface NavbarProps {
  activeNav: PublicNavKey
  currentUser: UserProfile | null
  onNavigate: (target: PublicNavKey) => void
  onOpenAuth: (mode: 'login' | 'register') => void
  onLogout: () => void
  onOpenAdmin: () => void
}

export function BrandLogoIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#0f766e" />
      <path
        d="M6 15.5L10.2 10.5L13.4 13.8L16.2 10L18.5 15.5H6Z"
        fill="#ffffff"
      />
      <circle cx="16" cy="7.5" r="1.5" fill="#56ebd3" />
    </svg>
  )
}

export function Navbar({
  activeNav,
  currentUser,
  onNavigate,
  onOpenAuth,
  onLogout,
  onOpenAdmin,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="top-navbar">
      <div className="container top-navbar-inner">
        <div className="navbar-left">
          <button
            type="button"
            className="brand-logo"
            onClick={() => onNavigate('home')}
          >
            <BrandLogoIcon />
            <span>Tour Du Lịch</span>
          </button>

          <nav className="nav-links" aria-label="Điều hướng chính">
            <button
              type="button"
              className={`nav-link ${activeNav === 'home' ? 'active' : ''}`}
              onClick={() => onNavigate('home')}
            >
              Trang chủ
            </button>
            <button
              type="button"
              className={`nav-link ${activeNav === 'tours' ? 'active' : ''}`}
              onClick={() => onNavigate('tours')}
            >
              Xem tour
            </button>
            <button
              type="button"
              className={`nav-link ${activeNav === 'my-orders' ? 'active' : ''}`}
              onClick={() => onNavigate('my-orders')}
            >
              Đơn của tôi
            </button>
          </nav>
        </div>

        <div className="navbar-right">
          {!currentUser ? (
            <>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onOpenAuth('login')}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAuth('register')}
              >
                Đăng ký
              </button>
            </>
          ) : (
            <>
              <div className="user-pill">
                <span className="user-avatar-dot">
                  {currentUser.hoTen.trim().charAt(0).toUpperCase()}
                </span>
                <span>{currentUser.hoTen}</span>
              </div>
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={onOpenAdmin}
                >
                  Quản trị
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
            borderTop: '1px solid var(--border-light)',
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className={`nav-link ${activeNav === 'home' ? 'active' : ''}`}
            onClick={() => {
              onNavigate('home')
              setMobileMenuOpen(false)
            }}
          >
            Trang chủ
          </button>
          <button
            type="button"
            className={`nav-link ${activeNav === 'tours' ? 'active' : ''}`}
            onClick={() => {
              onNavigate('tours')
              setMobileMenuOpen(false)
            }}
          >
            Xem tour
          </button>
          <button
            type="button"
            className={`nav-link ${activeNav === 'my-orders' ? 'active' : ''}`}
            onClick={() => {
              onNavigate('my-orders')
              setMobileMenuOpen(false)
            }}
          >
            Đơn của tôi
          </button>
        </div>
      )}
    </header>
  )
}
