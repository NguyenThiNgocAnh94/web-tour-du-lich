# Spec.md — Đặc tả hệ thống Web đặt tour du lịch

> Phiên bản: 0.1 (nháp)
> Stack: React + Vite · Supabase (PostgreSQL, Auth, RLS) · GitHub · Antigravity

---

## 1. Mục tiêu

Xây dựng ứng dụng web giúp đơn vị lữ hành **thay thế quy trình vận hành thủ công**: giới thiệu tour, nhận đặt tour, theo dõi đơn, ghi nhận thanh toán và thống kê doanh thu.

**Ngoài phạm vi:** cổng thanh toán trực tuyến. Mọi khoản đặt cọc/thanh toán do Admin **ghi nhận thủ công**.

---

## 2. Tổng quan vai trò

| Vai trò | Đăng nhập | Mô tả ngắn |
|---|---|---|
| Khách vãng lai | Không | Xem, tìm kiếm, lọc tour; đăng ký/đăng nhập |
| Khách thành viên (`member`) | Có | Quản lý tài khoản, đặt tour, theo dõi và hủy đơn của chính mình |
| Quản trị viên (`admin`) | Có | Quản lý người dùng, tour, đơn đặt, xem báo cáo |

---

## 3. Chức năng theo vai trò

### 3.1. Khách vãng lai

| Mã | Chức năng | Ghi chú |
|---|---|---|
| G-01 | Xem danh sách tour | Chỉ hiển thị tour đang mở bán (chưa xóa mềm) |
| G-02 | Xem chi tiết tour | Tên, ảnh, mô tả, lịch trình, giá, ngày khởi hành, số chỗ còn lại |
| G-03 | Tìm kiếm tour | Theo từ khóa trong tên/điểm đến |
| G-04 | Lọc tour | Theo điểm đến, khoảng giá, ngày khởi hành, thời lượng |
| G-05 | Đăng ký tài khoản | Email + mật khẩu + họ tên + số điện thoại |
| G-06 | Đăng nhập / quên mật khẩu | Qua Supabase Auth |

**Quyền:** chỉ **đọc** dữ liệu tour công khai. Không xem được bất kỳ đơn đặt hay thông tin người dùng nào.

### 3.2. Khách thành viên

Kế thừa toàn bộ chức năng của khách vãng lai, cộng thêm:

| Mã | Chức năng | Ghi chú |
|---|---|---|
| M-01 | Quản lý tài khoản cá nhân | Xem/sửa họ tên, SĐT, đổi mật khẩu. **Không** được sửa `role` |
| M-02 | Đặt tour | Chọn tour, nhập số lượng khách, thông tin liên hệ, ghi chú |
| M-03 | Tự động kiểm tra chỗ trống | Từ chối nếu số khách đặt vượt số chỗ còn lại (xem mục 4) |
| M-04 | Tự động tính tổng chi phí | Hiển thị trước khi xác nhận; server tính lại khi lưu |
| M-05 | Xem lịch sử đặt tour | Chỉ đơn của chính mình |
| M-06 | Theo dõi trạng thái đơn | Xem trạng thái hiện tại và các khoản đã ghi nhận |
| M-07 | Hủy tour khi đủ điều kiện | **Điều kiện chưa chốt** (xem mục 9, câu hỏi Q1) |

**Quyền:** đọc/sửa hồ sơ của chính mình; tạo đơn cho chính mình; đọc đơn của chính mình; chỉ được hủy đơn của chính mình khi đủ điều kiện. **Không** được tự sửa trạng thái sang bất kỳ giá trị nào ngoài "Đã hủy" (và chỉ khi hợp lệ).

### 3.3. Quản trị viên (Admin)

Kế thừa quyền xem tour công khai, cộng thêm:

| Mã | Chức năng | Ghi chú |
|---|---|---|
| A-01 | Quản lý người dùng | Xem danh sách, tìm kiếm, xem chi tiết, khóa/mở khóa tài khoản, đổi vai trò |
| A-02 | Quản lý tour | Thêm, sửa, xóa (xóa mềm nếu đã có đơn), tìm kiếm |
| A-03 | Xem toàn bộ đơn đặt | Lọc theo trạng thái, tour, ngày, khách |
| A-04 | Cập nhật vòng đời đơn | Chuyển trạng thái theo mục 5 |
| A-05 | Ghi nhận thanh toán thủ công | Ghi số tiền đặt cọc/thanh toán, ngày, ghi chú (mục 5.3) |
| A-06 | Báo cáo thống kê | Doanh thu, số lượt đặt/hủy, top tour (mục 7) |

**Quyền:** đọc/ghi toàn bộ dữ liệu nghiệp vụ, **nhưng** vẫn bị ràng buộc bởi quy tắc chuyển trạng thái hợp lệ (không nhảy cóc, không lùi trạng thái tùy ý).

---

## 4. Quy tắc đặt tour

1. **Chỗ còn lại** = `so_cho_toi_da` − tổng số khách của các đơn **chưa ở trạng thái "Đã hủy"** của tour đó.
2. Đặt tour chỉ thành công nếu `so_khach_dat ≤ cho_con_lai`.
3. Số khách đặt phải là số nguyên ≥ 1.
4. Không cho đặt tour đã qua ngày khởi hành hoặc tour đã bị xóa mềm.
5. **Tổng chi phí** = `don_gia_luc_dat × so_khach`. Đơn giá được chụp lại từ tour tại thời điểm đặt và lưu vào đơn.
6. Việc kiểm tra chỗ và tạo đơn phải **nguyên tử** (một hàm RPC, có khóa dòng) để tránh đặt vượt chỗ khi nhiều người đặt cùng lúc.
7. Khi đơn chuyển sang "Đã hủy", chỗ được **trả lại** (tự động do công thức ở điểm 1).
8. Đơn mới tạo luôn có trạng thái **Chờ xác nhận**.

---

## 5. Vòng đời đơn đặt tour

### 5.1. Các trạng thái

| Mã | Tên hiển thị |
|---|---|
| `cho_xac_nhan` | Chờ xác nhận |
| `da_xac_nhan` | Đã xác nhận |
| `da_dat_coc` | Đã đặt cọc |
| `da_thanh_toan` | Đã thanh toán |
| `da_di_tour` | Đã đi tour |
| `da_huy` | Đã hủy |

### 5.2. Sơ đồ chuyển trạng thái

```
Chờ xác nhận → Đã xác nhận → Đã đặt cọc → Đã thanh toán → Đã đi tour
      │              │              │              │
      └──────────────┴──────────────┴──────────────┴──→ Đã hủy  (điều kiện: xem Q1)
```

**Quy tắc:**
- Chỉ chuyển **tiến** từng bước theo đúng thứ tự ở trên. Không nhảy cóc, không lùi.
- "Đã đi tour" và "Đã hủy" là **trạng thái cuối**, không chuyển tiếp nữa.
- Chỉ Admin được chuyển các bước tiến. Thành viên chỉ được chuyển sang "Đã hủy" (khi đủ điều kiện).
- Ai được hủy ở trạng thái nào (Admin so với thành viên) phụ thuộc câu hỏi Q1.
- Mỗi lần đổi trạng thái ghi lại: ai đổi, thời điểm, trạng thái cũ → mới (bảng lịch sử).

### 5.3. Ghi nhận thanh toán thủ công

- Khi Admin chuyển sang **Đã đặt cọc**: bắt buộc nhập số tiền cọc, ngày nhận, ghi chú.
- Khi chuyển sang **Đã thanh toán**: ghi nhận khoản còn lại (hoặc tổng) và ngày nhận.
- Mỗi khoản lưu thành một bản ghi riêng trong bảng `thanh_toan` (không chỉ là cột trạng thái).
- Hệ thống hiển thị `da_thu` và `con_lai` cho đơn, nhưng **không** tự động trừ tiền hay gọi cổng thanh toán nào.

---

## 6. Mô hình dữ liệu (mức khái niệm)

> Tên bảng/cột dùng `snake_case` tiếng Việt không dấu cho nghiệp vụ. Có thể điều chỉnh khi thiết kế migration, nhưng phải thống nhất và ghi vào `Speclearn.md`.

**`profiles`** (liên kết `auth.users`)
`id (uuid, = auth.users.id)`, `ho_ten`, `so_dien_thoai`, `role ('member'|'admin')`, `bi_khoa (bool)`, `created_at`

**`tours`**
`id`, `ten_tour`, `mo_ta`, `lich_trinh`, `diem_den`, `anh_bia_url`, `gia` (đơn giá/khách), `so_ngay`, `ngay_khoi_hanh`, `so_cho_toi_da`, `deleted_at`, `created_at`, `updated_at`

**`dat_tour`** (đơn đặt)
`id`, `ma_don` (mã dễ đọc), `user_id`, `tour_id`, `so_khach`, `don_gia_luc_dat`, `tong_tien`, `trang_thai`, `ho_ten_lien_he`, `sdt_lien_he`, `ghi_chu`, `created_at`, `updated_at`

**`lich_su_trang_thai`**
`id`, `dat_tour_id`, `tu_trang_thai`, `den_trang_thai`, `nguoi_doi (uuid)`, `ly_do`, `created_at`

**`thanh_toan`** (ghi nhận thủ công)
`id`, `dat_tour_id`, `loai ('dat_coc'|'thanh_toan')`, `so_tien`, `ngay_nhan`, `ghi_chu`, `nguoi_ghi (uuid)`, `created_at`

### Chính sách RLS (tóm tắt)

| Bảng | Vãng lai | Thành viên | Admin |
|---|---|---|---|
| `tours` | Đọc (tour chưa xóa mềm) | Đọc | Đọc/ghi tất cả |
| `profiles` | — | Đọc/sửa hồ sơ của mình (trừ `role`, `bi_khoa`) | Đọc/ghi tất cả |
| `dat_tour` | — | Đọc đơn của mình; tạo qua RPC; hủy qua RPC | Đọc tất cả; đổi trạng thái qua RPC |
| `lich_su_trang_thai` | — | Đọc lịch sử đơn của mình | Đọc tất cả |
| `thanh_toan` | — | Đọc khoản của đơn mình | Đọc/ghi tất cả |

Mọi thao tác ghi quan trọng (đặt tour, đổi trạng thái, hủy) đi qua **hàm RPC** `security definer` có kiểm tra quyền bên trong.

---

## 7. Báo cáo thống kê (Admin)

| Chỉ số | Định nghĩa |
|---|---|
| Doanh thu | Tổng `thanh_toan.so_tien` đã ghi nhận trong kỳ (theo `ngay_nhan`) |
| Lượt đặt | Số đơn được tạo trong kỳ |
| Lượt hủy | Số đơn chuyển sang "Đã hủy" trong kỳ |
| Top tour | Xếp hạng tour theo số lượt đặt (và doanh thu), mặc định top 5 |

- Bộ lọc kỳ: hôm nay, 7 ngày, tháng này, tháng trước, khoảng ngày tùy chọn.
- Hiển thị dạng thẻ số liệu + biểu đồ đường/cột + bảng top tour.
- Tính toán ở server (view hoặc RPC), không kéo toàn bộ dữ liệu về client để cộng.

---

## 8. Yêu cầu phi chức năng

1. **Đa thiết bị:** giao diện responsive (mobile, tablet, desktop), ưu tiên mobile-first.
2. **Bảo mật:** RLS bật cho mọi bảng; phân quyền thực thi ở DB; không lộ `service_role`; mật khẩu do Supabase Auth quản lý.
3. **Toàn vẹn dữ liệu:** đặt chỗ nguyên tử, chuyển trạng thái được kiểm soát, xóa mềm cho dữ liệu có liên kết.
4. **Hiệu năng:** trang danh sách tour tải dưới ~3 giây trên mạng 4G; có phân trang.
5. **Ngôn ngữ giao diện:** tiếng Việt; tiền tệ VND; ngày `dd/MM/yyyy`.
6. **Khả năng truy vết:** lịch sử đổi trạng thái và ghi nhận thanh toán không bị xóa.
7. **Khả năng tái tạo:** toàn bộ schema nằm trong `supabase/migrations/`.

---

## 9. Câu hỏi mở (cần người dùng quyết định, agent không tự suy diễn)

| Mã | Câu hỏi | Trạng thái |
|---|---|---|
| **Q1** | **Điều kiện hủy tour:** thành viên được hủy khi đơn ở trạng thái nào / trước ngày khởi hành bao nhiêu ngày? Admin có được hủy ở mọi trạng thái không? Hủy sau khi đã đặt cọc xử lý tiền cọc thế nào? | ⏳ Chưa quyết |
| Q2 | Mỗi tour có **một** ngày khởi hành hay **nhiều đợt khởi hành**? (Spec hiện giả định một ngày khởi hành cho mỗi tour để đơn giản) | ⏳ Chưa quyết |
| Q3 | Có phân biệt **giá người lớn / trẻ em** không? (Spec hiện dùng một đơn giá/khách) | ⏳ Chưa quyết |
| Q4 | Có cần **xác nhận email** khi đăng ký không? | ⏳ Chưa quyết |
| Q5 | Có cần gửi **email/thông báo** khi đổi trạng thái đơn không? (Hiện chỉ hiển thị trên web) | ⏳ Chưa quyết |
| Q6 | Admin có thể **tạo đơn thay khách** (khách gọi điện đặt) không? | ⏳ Chưa quyết |

> Khi một câu hỏi được quyết định: cập nhật cột Trạng thái, sửa nội dung liên quan ở các mục trên và ghi lại vào `Speclearn.md`.

---

## 10. Tiêu chí hoàn thành (Definition of Done) cho phiên bản đầu

- [ ] Ba nhóm quyền hoạt động đúng, kiểm thử bằng từng vai trò.
- [ ] Đặt tour kiểm tra chỗ trống và tính tổng tiền đúng; không thể đặt vượt chỗ khi đặt đồng thời.
- [ ] Vòng đời đơn chỉ chuyển theo đúng thứ tự; có lịch sử thay đổi.
- [ ] Admin quản lý được người dùng, tour và đơn; ghi nhận được thanh toán thủ công.
- [ ] Báo cáo hiển thị đúng doanh thu, lượt đặt/hủy, top tour.
- [ ] Giao diện dùng tốt trên mobile, tablet, desktop.
- [ ] Không có bảng nào thiếu RLS; không có secret trong repo.
