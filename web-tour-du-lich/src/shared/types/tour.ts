export type UserRole = 'guest' | 'member' | 'cskh' | 'admin'

export type TourRegion = 'mien_bac' | 'mien_trung' | 'mien_nam' | 'mien_tay'

export const TOUR_REGION_OPTIONS: { key: TourRegion; label: string }[] = [
  { key: 'mien_bac', label: 'Miền Bắc' },
  { key: 'mien_trung', label: 'Miền Trung' },
  { key: 'mien_nam', label: 'Miền Nam' },
  { key: 'mien_tay', label: 'Miền Tây' },
]

export const TOUR_REGION_LABELS: Record<TourRegion, string> = {
  mien_bac: 'Miền Bắc',
  mien_trung: 'Miền Trung',
  mien_nam: 'Miền Nam',
  mien_tay: 'Miền Tây',
}

export type PriceSegmentKey =
  | 'all'
  | 'under_3m'
  | '3m_5m'
  | '5m_8m'
  | 'over_8m'

export const PRICE_SEGMENT_OPTIONS: {
  key: PriceSegmentKey
  label: string
  shortLabel: string
  min?: number
  max?: number
}[] = [
  { key: 'all', label: 'Tất cả phân khúc giá', shortLabel: 'Tất cả' },
  {
    key: 'under_3m',
    label: 'Tiết kiệm (Dưới 3.000.000 đ)',
    shortLabel: 'Dưới 3 triệu',
    max: 2999999,
  },
  {
    key: '3m_5m',
    label: 'Phổ thông (3.000.000 đ – 5.000.000 đ)',
    shortLabel: '3 – 5 triệu',
    min: 3000000,
    max: 5000000,
  },
  {
    key: '5m_8m',
    label: 'Trung cấp (5.000.000 đ – 8.000.000 đ)',
    shortLabel: '5 – 8 triệu',
    min: 5000001,
    max: 8000000,
  },
  {
    key: 'over_8m',
    label: 'Cao cấp (Trên 8.000.000 đ)',
    shortLabel: 'Trên 8 triệu',
    min: 8000001,
  },
]

export type OrderStatus =
  | 'danh_sach_cho'
  | 'cho_xac_nhan'
  | 'da_xac_nhan'
  | 'da_dat_coc'
  | 'da_thanh_toan'
  | 'da_di_tour'
  | 'mat_coc'
  | 'da_huy'

export interface TourScheduleDay {
  day: number
  title: string
  diemDen?: string
  description: string
}

export interface Tour {
  id: string
  maTour?: string
  tenTour: string
  diemDen: string
  diemKhoiHanh?: string
  khuVuc?: TourRegion
  soNgay: number
  ngayKhoiHanh: string // dd/MM/yyyy
  ngayKhoiHanhList: string[] // danh sách ngày khởi hành để chọn khi đặt
  gia: number
  giaGoc?: number
  suatUuDai?: number
  chuongTrinhUuDai?: string
  soChoToiDa: number
  soChoConLai: number
  moTa: string
  lichTrinh: TourScheduleDay[]
  thumbnailTheme: 'halong' | 'danang' | 'phuquoc' | 'sapa' | 'dalat' | 'nhatrang'
  anhBiaUrl?: string
  anhBoSuuTap?: string[]
  ngayCapNhatGanNhat: string // dd/MM/yyyy
  daXoaMem?: boolean
}

export interface PromoCampaign {
  id: string
  tag: string
  title: string
  description: string
  bannerTitle: string
  bannerHighlight: string
  bannerSub: string
  bannerCta: string
  discountBadge: string
  giftNote: string
  bannerImageUrl: string
  bannerInsetImageUrl: string
  accentTone: 'sunrise' | 'ocean' | 'forest' | 'sunset' | 'royal'
  countdownSeconds: number
}

export interface PaymentRecord {
  id: string
  loai: 'dat_coc' | 'thanh_toan'
  soTien: number
  ngayNhan: string
  ghiChu: string
  nguoiGhi?: string
}

export interface OrderStatusHistory {
  id: string
  tuTrangThai: OrderStatus | null
  denTrangThai: OrderStatus
  nguoiDoi: string
  thoiGian: string
  lyDo?: string
}

export interface BookingOrder {
  id: string
  maDon: string
  tourId: string
  tenTour: string
  diemDen: string
  ngayKhoiHanh: string
  ngayDat: string
  userId: string
  khachHang: string
  soDienThoai: string
  email: string
  diaChi: string
  soKhach: number
  donGiaLucDat: number
  tongTien: number
  trangThai: OrderStatus
  xacNhanDiTour?: boolean
  thoiGianXacNhanDiTour?: string
  daMatCoc?: boolean
  ghiChu?: string
  ngayCapNhatGanNhat?: string
  thanhToanList: PaymentRecord[]
  lichSuTrangThai?: OrderStatusHistory[]
}

export interface UserProfile {
  id: string
  hoTen: string
  email: string
  soDienThoai: string
  diaChi: string
  role: 'member' | 'cskh' | 'admin'
  biKhoa: boolean
  ngayTao: string
}

export type VehicleStatus = 'dang_chay' | 'dang_trong'

export interface FleetVehicle {
  id: string
  maXe: string
  bienSo: string
  loaiXe: string
  soCho: number
  taiXe: string
  soDienThoai: string
  trangThai: VehicleStatus
  chuyenHienTai?: string
  diemDen?: string
  ngayKhoiHanh?: string
}

export interface PartnerHotel {
  id: string
  maKhachSan: string
  tenKhachSan: string
  tinhThanh: string
  hangSao: number
  tongPhong: number
  phongDaDat: number
  diaChi: string
  tourLienKet: string
  giaThamKhao: number
}

export interface AttractionTicket {
  id: string
  maVe: string
  tenDiaDiem: string
  tinhThanh: string
  loaiVe: string
  tongVeNgay: number
  daXuat: number
  giaVe: number
  gioMoCua: string
  tourLienKet: string
}

export interface SupportMessage {
  id: string
  sender: 'customer' | 'cskh' | 'bot'
  senderName: string
  content: string
  timestamp: string
}

export interface SupportThread {
  id: string
  customerName: string
  customerEmail: string
  customerPhone?: string
  subject: string
  status: 'cho_phan_hoi' | 'da_phan_hoi'
  isNew?: boolean
  lastActivityMs?: number
  createdAt: string
  updatedAt: string
  messages: SupportMessage[]
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  danh_sach_cho: { label: 'Danh sách chờ', badgeClass: 'badge-purple' },
  cho_xac_nhan: { label: 'Chờ xác nhận', badgeClass: 'badge-amber' },
  da_xac_nhan: { label: 'Đã xác nhận', badgeClass: 'badge-blue' },
  da_dat_coc: { label: 'Đã đặt cọc', badgeClass: 'badge-indigo' },
  da_thanh_toan: { label: 'Đã thanh toán', badgeClass: 'badge-emerald' },
  da_di_tour: { label: 'Đã đi tour', badgeClass: 'badge-teal' },
  mat_coc: { label: 'Mất cọc / Quá hạn', badgeClass: 'badge-red' },
  da_huy: { label: 'Đã hủy', badgeClass: 'badge-red' },
}

export const ORDER_FLOW_STEPS: OrderStatus[] = [
  'cho_xac_nhan',
  'da_xac_nhan',
  'da_dat_coc',
  'da_thanh_toan',
  'da_di_tour',
]

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return status === 'da_di_tour' || status === 'da_huy' || status === 'mat_coc'
}
