export function formatCurrencyVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`
}

export function formatShortCurrency(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1).replace('.', ',')} tỷ`
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace('.', ',')} tr`
  }
  return formatCurrencyVND(amount)
}

/** Chuyển dd/MM/yyyy thành yyyy-MM-dd để so sánh hoặc gắn vào input date */
export function ddmmyyyyToIso(value: string): string {
  const parts = value.split('/')
  if (parts.length !== 3) return ''
  const [dd, mm, yyyy] = parts
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
}

/** Chuyển yyyy-MM-dd thành dd/MM/yyyy */
export function isoToDdmmyyyy(iso: string): string {
  if (!iso) return ''
  const parts = iso.split('-')
  if (parts.length !== 3) return iso
  const [yyyy, mm, dd] = parts
  return `${dd}/${mm}/${yyyy}`
}

export function getTodayDdmmyyyy(): string {
  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const yyyy = now.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}
