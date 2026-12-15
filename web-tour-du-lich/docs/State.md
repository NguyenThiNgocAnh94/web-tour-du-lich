# State.md — Trạng thái dự án

> File này là "bảng điều khiển" của dự án. Agent **đọc đầu phiên, cập nhật cuối phiên**.
> Quy ước: `[ ]` chưa làm · `[~]` đang làm · `[x]` xong · `[!]` bị chặn.

---

## 1. Tóm tắt hiện tại

| Mục | Giá trị |
|---|---|
| Trạng thái chung | 🟢 Đã hoàn thiện giao diện (UI prototype với dữ liệu mẫu) |
| Giai đoạn hiện tại | Giai đoạn 3 — Giao diện (đã dựng 4 màn hình mẫu) |
| Cập nhật lần cuối | 2026-12-15 |
| Phiên bản spec | 0.1 (nháp) |

## 2. Đang làm

- Chưa có việc nào đang thực hiện.

## 3. Việc kế tiếp (ưu tiên từ trên xuống)

1. Tạo repo GitHub và khung dự án React + Vite.
2. Tạo project Supabase, cấu hình biến môi trường.
3. Viết migration đầu tiên: bảng `profiles`, `tours` kèm RLS.

## 4. Bị chặn / chờ người dùng quyết định

| Mục | Nội dung | Ảnh hưởng đến |
|---|---|---|
| Q1 | Điều kiện hủy tour chưa chốt | Giai đoạn 4 (chức năng hủy tour) |
| Q2 | Tour có một hay nhiều đợt khởi hành | Giai đoạn 1 (thiết kế bảng `tours`) |
| Q3 | Giá người lớn / trẻ em | Giai đoạn 1 và 4 (tính tổng chi phí) |

> Nên chốt Q2 và Q3 **trước khi** viết migration cho bảng `tours` và `dat_tour` để tránh sửa schema.

---

## 5. Lộ trình theo lớp kỹ thuật

### Giai đoạn 0 — Khởi tạo
- [ ] Tạo repo GitHub, nhánh `main` / `dev`, `.gitignore`, `.env.example`
- [ ] Khởi tạo React + Vite (TypeScript), cấu hình ESLint
- [ ] Tạo project Supabase, cài Supabase CLI, liên kết thư mục `supabase/`
- [ ] Cấu hình Supabase client duy nhất trong `src/lib/`
- [ ] Chốt Q2, Q3 (xem mục 4)

### Giai đoạn 1 — Database & RLS
- [ ] Migration: `profiles` (liên kết `auth.users`), trigger tự tạo profile khi đăng ký
- [ ] Migration: `tours`
- [ ] Migration: `dat_tour`, enum/CHECK trạng thái
- [ ] Migration: `lich_su_trang_thai`, `thanh_toan`
- [ ] Hàm hỗ trợ `is_admin()` (security definer) dùng trong policy
- [ ] Bật RLS và viết policy cho mọi bảng theo `Spec.md` mục 6
- [ ] Chặn thành viên tự sửa `role`, `bi_khoa`
- [ ] Viết `seed.sql` dữ liệu mẫu (tour, 1 admin, 2 thành viên)
- [ ] Kiểm tra policy bằng từng vai trò

### Giai đoạn 2 — Auth
- [ ] Đăng ký, đăng nhập, đăng xuất, quên mật khẩu
- [ ] Context/hook lấy phiên và vai trò hiện tại
- [ ] Route guard: `RequireAuth`, `RequireAdmin`
- [ ] Xử lý tài khoản bị khóa
- [ ] Tạo tài khoản Admin đầu tiên (thủ công)

### Giai đoạn 3 — Giao diện
- [x] Layout chung responsive (header, điều hướng), mobile-first
- [x] Trang chủ và danh sách tour (phân trang)
- [x] Tìm kiếm và bộ lọc tour (điểm đến, giá, ngày)
- [x] Trang chi tiết tour và form đặt tour
- [x] Trang hồ sơ cá nhân và đơn đặt tour của tôi
- [x] Khung trang Admin (menu, bảng dữ liệu dùng chung, báo cáo thống kê)
- [~] Trạng thái loading / lỗi / rỗng thống nhất (đã có trạng thái rỗng/lỗi UI mẫu; chờ nối Supabase)

### Giai đoạn 4 — Nghiệp vụ
- [ ] RPC `dat_tour`: kiểm tra chỗ trống nguyên tử, tính tổng tiền, tạo đơn
- [ ] Form đặt tour + hiển thị tổng chi phí tạm tính
- [ ] Lịch sử đặt tour và chi tiết đơn của thành viên
- [ ] RPC đổi trạng thái đơn (kiểm soát bước hợp lệ, ghi lịch sử)
- [ ] Admin: quản lý đơn (lọc, đổi trạng thái)
- [ ] Admin: ghi nhận đặt cọc / thanh toán thủ công
- [ ] Hủy tour (**bị chặn bởi Q1**)
- [ ] Admin: CRUD tour (thêm, sửa, xóa mềm, tìm kiếm), tải ảnh lên Supabase Storage
- [ ] Admin: quản lý người dùng (danh sách, tìm kiếm, khóa/mở, đổi vai trò)

### Giai đoạn 5 — Báo cáo
- [ ] View/RPC thống kê: doanh thu, lượt đặt, lượt hủy, top tour
- [ ] Trang báo cáo Admin: bộ lọc kỳ, thẻ số liệu, biểu đồ, bảng top tour

### Giai đoạn 6 — Kiểm thử & hoàn thiện
- [ ] Kiểm thử phân quyền bằng 4 vai trò (vãng lai, thành viên A, thành viên B, Admin)
- [ ] Kiểm thử ca biên: hết chỗ, đặt đồng thời, chuyển trạng thái sai thứ tự
- [ ] Kiểm tra responsive ở 360px / 768px / 1280px
- [ ] Rà soát bảo mật: mọi bảng có RLS, không có secret trong repo
- [ ] Viết `README.md` hướng dẫn cài đặt và triển khai
- [ ] Triển khai bản chạy thử và nghiệm thu theo `Spec.md` mục 10

---

## 6. Nhật ký phiên làm việc

| Ngày | Việc đã làm | Việc dở / ghi chú |
|---|---|---|
| (điền ngày) | Khởi tạo bộ tài liệu: Agent.md, Spec.md, Speclearn.md, State.md | Chưa có code |
| 2026-12-15 | Thiết kế và dựng toàn bộ giao diện React + TypeScript theo 4 màn hình mẫu PDF (Tìm tour, Chi tiết & Đặt tour, Đơn của tôi, Quản trị & Báo cáo) dùng dữ liệu mẫu | Đã pass `npm run build` và `npm run lint`; chưa nối Supabase |

> Thêm một dòng mới ở **cuối bảng** sau mỗi phiên làm việc.
