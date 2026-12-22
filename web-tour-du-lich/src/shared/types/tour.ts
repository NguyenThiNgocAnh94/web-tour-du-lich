export type UserRole = 'guest' | 'member' | 'admin'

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
  | 'cho_xac_nhan'
  | 'da_xac_nhan'
  | 'da_dat_coc'
  | 'da_thanh_toan'
  | 'da_di_tour'
  | 'da_huy'

export interface TourScheduleDay {
  day: number
  title: string
  diemDen?: string
  description: string
}

export interface Tour {
  id: string
  tenTour: string
  diemDen: string
  khuVuc?: TourRegion
  soNgay: number
  ngayKhoiHanh: string // dd/MM/yyyy
  ngayKhoiHanhList: string[] // danh sách ngày khởi hành để chọn khi đặt
  gia: number
  soChoToiDa: number
  soChoConLai: number
  moTa: string
  lichTrinh: TourScheduleDay[]
  thumbnailTheme: 'halong' | 'danang' | 'phuquoc' | 'sapa' | 'dalat' | 'nhatrang'
  anhBiaUrl?: string
  ngayCapNhatGanNhat: string // dd/MM/yyyy
  daXoaMem?: boolean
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
  role: 'member' | 'admin'
  biKhoa: boolean
  ngayTao: string
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  cho_xac_nhan: { label: 'Chờ xác nhận', badgeClass: 'badge-amber' },
  da_xac_nhan: { label: 'Đã xác nhận', badgeClass: 'badge-blue' },
  da_dat_coc: { label: 'Đã đặt cọc', badgeClass: 'badge-indigo' },
  da_thanh_toan: { label: 'Đã thanh toán', badgeClass: 'badge-emerald' },
  da_di_tour: { label: 'Đã đi tour', badgeClass: 'badge-teal' },
  da_huy: { label: 'Đã hủy', badgeClass: 'badge-red' },
}

export const ORDER_FLOW_STEPS: OrderStatus[] = [
  'cho_xac_nhan',
  'da_xac_nhan',
  'da_dat_coc',
  'da_thanh_toan',
  'da_di_tour',
]
