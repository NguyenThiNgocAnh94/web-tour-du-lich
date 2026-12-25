import type { ReactNode } from 'react'
import '../styles/client.css'
import type { UserProfile } from '../../shared/types/tour'
import { ClientNavbar, type ClientNavKey } from '../components/ClientNavbar'

interface ClientLayoutProps {
  activeNav: ClientNavKey
  currentUser: UserProfile | null
  onNavigate: (path: string) => void
  onLogout: () => void
  children: ReactNode
}

export function ClientLayout({
  activeNav,
  currentUser,
  onNavigate,
  onLogout,
  children,
}: ClientLayoutProps) {
  return (
    <div className="client-shell">
      <ClientNavbar
        activeNav={activeNav}
        currentUser={currentUser}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
      {children}
    </div>
  )
}
