import type { ReactNode } from 'react'
import '../styles/client.css'
import type {
  BookingOrder,
  SupportThread,
  Tour,
  UserProfile,
} from '../../shared/types/tour'
import { ClientChatbot } from '../components/ClientChatbot'
import { ClientNavbar, type ClientNavKey } from '../components/ClientNavbar'
import { ClientFooter } from '../components/ClientFooter'

interface ClientLayoutProps {
  activeNav: ClientNavKey
  currentUser: UserProfile | null
  tours: Tour[]
  orders: BookingOrder[]
  supportThreads: SupportThread[]
  onNavigate: (path: string) => void
  onSelectTour: (tourId: string) => void
  onRequireLogin: () => void
  onSendSupportMessage: (payload: {
    customerName: string
    customerEmail: string
    customerPhone: string
    subject: string
    content: string
    threadId?: string
    botReplyText?: string
    silent?: boolean
  }) => string
  onLogout: () => void
  children: ReactNode
}

export function ClientLayout({
  activeNav,
  currentUser,
  tours,
  orders,
  supportThreads,
  onNavigate,
  onSelectTour,
  onRequireLogin,
  onSendSupportMessage,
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
      <ClientFooter onNavigate={onNavigate} />
      <ClientChatbot
        key={currentUser?.id ?? 'guest'}
        tours={tours}
        orders={orders}
        currentUser={currentUser}
        supportThreads={supportThreads}
        onSelectTour={onSelectTour}
        onRequireLogin={onRequireLogin}
        onNavigate={onNavigate}
        onSendSupportMessage={onSendSupportMessage}
      />
    </div>
  )
}
