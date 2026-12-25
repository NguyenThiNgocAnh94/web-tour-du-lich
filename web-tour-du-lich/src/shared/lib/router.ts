export type AdminRoutePage =
  | 'forbidden'
  | 'reports'
  | 'bookings'
  | 'tours'
  | 'customers'
  | 'profile'

export type ClientRoutePage =
  | 'home'
  | 'tours'
  | 'tour-detail'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'member'

export type AppRoute =
  | {
      area: 'client'
      page: Exclude<ClientRoutePage, 'tour-detail'>
    }
  | {
      area: 'client'
      page: 'tour-detail'
      tourId: string
    }
  | {
      area: 'admin'
      page: AdminRoutePage
    }

export function parsePathname(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/'

  // Phân hệ Quản trị: toàn bộ route bắt đầu bằng /admin/*
  if (clean === '/admin' || clean.startsWith('/admin/')) {
    if (clean === '/admin/login') {
      return { area: 'client', page: 'login' }
    }
    if (clean === '/admin/403') {
      return { area: 'admin', page: 'forbidden' }
    }
    if (clean === '/admin/bookings') {
      return { area: 'admin', page: 'bookings' }
    }
    if (clean === '/admin/tours') {
      return { area: 'admin', page: 'tours' }
    }
    if (clean === '/admin/customers') {
      return { area: 'admin', page: 'customers' }
    }
    if (clean === '/admin/profile') {
      return { area: 'admin', page: 'profile' }
    }
    return { area: 'admin', page: 'reports' }
  }

  // Phân hệ Khách hàng
  if (clean === '/tours') {
    return { area: 'client', page: 'tours' }
  }
  if (clean.startsWith('/tours/')) {
    const tourId = decodeURIComponent(clean.slice('/tours/'.length))
    if (tourId) {
      return { area: 'client', page: 'tour-detail', tourId }
    }
    return { area: 'client', page: 'tours' }
  }
  if (clean === '/login') {
    return { area: 'client', page: 'login' }
  }
  if (clean === '/register') {
    return { area: 'client', page: 'register' }
  }
  if (clean === '/forgot-password') {
    return { area: 'client', page: 'forgot-password' }
  }
  if (clean === '/member' || clean.startsWith('/member/')) {
    return { area: 'client', page: 'member' }
  }

  return { area: 'client', page: 'home' }
}

export function navigateTo(path: string, replace = false): void {
  const current = window.location.pathname || '/'
  if (current === path) return
  if (replace) {
    window.history.replaceState(null, '', path)
  } else {
    window.history.pushState(null, '', path)
  }
  window.dispatchEvent(new PopStateEvent('popstate'))
}
