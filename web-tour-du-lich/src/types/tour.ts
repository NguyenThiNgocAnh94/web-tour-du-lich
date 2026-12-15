export type UserRole = 'guest' | 'member' | 'admin'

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
  description: string
}

export interface Tour {
  id: string
  tenTour: string
  diemDen: string
  soNgay: number
  ngayKhoiHanh: string // dd/MM/yyyy
  ngayKhoiHanhList: string[] // danh sách ngày khởi hành để chọn khi đặt
  gia: number
  soChoToiDa: number
  soChoConLai: number
  moTa: string
  lichTrinh: TourScheduleDay[]
  thumbnailTheme: 'halong' | 'danang' | 'phuquoc' | 'sapa' | 'dalat' | 'nhatrang'
  daXoaMem?: boolean
}

export interface PaymentRecord {
  id: string
  loai: 'dat_coc' | 'thanh_toan'
  soTien: number
  ngayNhan: string
  ghiChu: string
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
  thanhToanList: PaymentRecord[]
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
