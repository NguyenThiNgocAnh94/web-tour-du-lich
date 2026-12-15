# Agent.md — Quy tắc làm việc cho AI Agent

> File này là bộ quy tắc bắt buộc cho AI agent (Antigravity) khi làm việc trong repo này.
> Mỗi quy tắc đều có **Lý do** để agent hiểu ngữ cảnh và xử lý đúng cả những tình huống chưa được liệt kê.

---

## 1. Bối cảnh dự án

Web đặt tour du lịch cho một đơn vị lữ hành, thay thế quy trình vận hành thủ công.
Ba nhóm quyền: **Khách vãng lai**, **Khách thành viên**, **Admin**.
Thanh toán chỉ được **ghi nhận thủ công** bởi Admin, không có cổng thanh toán trực tuyến.

**Stack bắt buộc:**

| Thành phần | Công nghệ |
|---|---|
| Frontend | React + Vite (TypeScript nếu dự án đã bật, mặc định là TypeScript) |
| Backend / DB / Auth | Supabase (PostgreSQL, Supabase Auth, Row Level Security) |
| Quản lý mã nguồn | Git + GitHub |
| Công cụ phát triển | Antigravity |

---

## 2. Quy trình bắt đầu và kết thúc mỗi phiên làm việc

### 2.1. Trước khi viết code
1. Đọc `State.md` để biết dự án đang ở giai đoạn nào và việc kế tiếp là gì.
2. Đọc phần liên quan trong `Spec.md`.
3. Đọc lướt `Speclearn.md` để tránh lặp lại lỗi đã gặp.

**Lý do:** agent không giữ trí nhớ giữa các phiên. Ba file này là bộ nhớ chung của dự án. Bỏ qua chúng dễ dẫn đến làm trùng việc hoặc làm trái quyết định đã chốt.

### 2.2. Sau khi làm xong
1. Cập nhật `State.md`: tick checklist, ghi việc đang dở, việc kế tiếp.
2. Nếu gặp lỗi đáng nhớ hoặc đưa ra quyết định kỹ thuật, ghi vào `Speclearn.md`.
3. Nếu phát hiện spec mâu thuẫn hoặc thiếu, ghi vào mục "Câu hỏi mở" của `Spec.md`, **không tự quyết**.

**Lý do:** người dùng và các phiên agent sau phải tiếp tục được công việc mà không cần hỏi lại.

---

## 3. Nguyên tắc về Spec

- **Spec.md là nguồn sự thật duy nhất** về nghiệp vụ. Code phải theo spec, không phải ngược lại.
- Gặp điểm nằm trong "Câu hỏi mở" (ví dụ điều kiện hủy tour): **dừng và hỏi người dùng**, không tự suy diễn.
- Không thêm tính năng ngoài spec (ví dụ mã giảm giá, đánh giá tour, thanh toán online) khi chưa được yêu cầu.

**Lý do:** dự án có phạm vi rõ ràng. Tính năng tự thêm làm phình phạm vi, tăng bề mặt lỗi và bảo mật, đồng thời có thể mâu thuẫn với quy trình thực tế của đơn vị lữ hành.

---

## 4. Bảo mật và phân quyền (ưu tiên cao nhất)

1. **Bật RLS cho mọi bảng** trong schema `public`, ngay trong migration tạo bảng.
   *Lý do:* bảng không bật RLS sẽ truy cập được công khai qua API của Supabase.
2. **Phân quyền thực thi ở database (RLS), không chỉ ở giao diện.**
   Ẩn nút trên UI chỉ để cải thiện trải nghiệm, không phải biện pháp bảo mật.
   *Lý do:* người dùng có thể gọi API trực tiếp, bỏ qua mọi kiểm tra ở frontend.
3. **Không bao giờ dùng `service_role` key ở frontend**, không commit vào Git. Frontend chỉ dùng `anon` key qua biến môi trường `VITE_*`.
   *Lý do:* `service_role` bỏ qua toàn bộ RLS. Lộ key là mất toàn bộ dữ liệu.
4. **Không cho người dùng tự nâng quyền.** Cột `role` trong `profiles` chỉ Admin mới được sửa (RLS và/hoặc trigger chặn).
   *Lý do:* nếu không, thành viên có thể tự đặt `role = 'admin'`.
5. Tài khoản Admin đầu tiên được tạo thủ công (SQL hoặc Supabase dashboard), không có luồng đăng ký Admin công khai.
6. Không ghi log hoặc in ra mật khẩu, token, thông tin cá nhân.
7. File `.env` nằm trong `.gitignore`. Chỉ commit `.env.example` với giá trị giả.

---

## 5. Quy tắc database

1. **Mọi thay đổi schema đi qua migration** (thư mục `supabase/migrations/`), không sửa tay trên dashboard rồi bỏ quên.
   *Lý do:* repo phải tái tạo được toàn bộ database từ đầu. Thay đổi ngoài migration sẽ làm lệch môi trường.
2. Tên bảng và cột dùng `snake_case`, tiếng Việt không dấu hoặc tiếng Anh nhất quán trong cả dự án (xem `Spec.md` mục 6 để dùng đúng tên).
3. Trạng thái đơn dùng kiểu `ENUM` hoặc ràng buộc `CHECK`, không dùng chuỗi tự do.
   *Lý do:* tránh giá trị sai chính tả làm hỏng vòng đời đơn và báo cáo.
4. **Kiểm tra chỗ trống và tạo đơn phải thực hiện nguyên tử trong một hàm Postgres (RPC)**, có khóa dòng (`SELECT ... FOR UPDATE`) trên tour.
   *Lý do:* nếu kiểm tra ở frontend rồi mới insert, hai người đặt cùng lúc sẽ làm vượt số chỗ (race condition).
5. **Tổng chi phí tính ở server** (trong RPC), giá lấy từ bảng `tours` tại thời điểm đặt rồi lưu vào đơn. Không tin số tiền do client gửi lên.
   *Lý do:* client có thể bị sửa. Lưu giá tại thời điểm đặt giúp đơn cũ không đổi khi Admin sửa giá tour sau này.
6. **Chuyển trạng thái đơn đi qua hàm kiểm soát** (RPC/trigger) chỉ cho phép các bước hợp lệ theo `Spec.md` mục 5. Không cho `UPDATE` trạng thái tùy ý.
   *Lý do:* vòng đời đơn là lõi nghiệp vụ, sai một bước là sai doanh thu.
7. **Xóa mềm** (`deleted_at`) cho tour đã có đơn đặt, không xóa cứng.
   *Lý do:* xóa cứng sẽ làm mất lịch sử đơn và báo cáo.

---

## 6. Quy tắc frontend (React + Vite)

### 6.1. Cấu trúc thư mục đề xuất
```
src/
  components/      # UI dùng chung
  features/        # theo tính năng: tours, bookings, admin, auth, reports
  pages/           # các trang theo route
  lib/             # supabase client, hàm tiện ích
  hooks/
  types/
supabase/
  migrations/
  seed.sql
```

### 6.2. Quy tắc
1. Chỉ **một** Supabase client duy nhất, khởi tạo trong `src/lib/`.
2. Bảo vệ route theo vai trò bằng component guard (`RequireAuth`, `RequireAdmin`). Đây là lớp UX, RLS mới là lớp bảo mật thật.
3. **Giao diện responsive, ưu tiên mobile-first** (kiểm tra ở 360px, 768px, 1280px).
   *Lý do:* yêu cầu bắt buộc là tương thích đa thiết bị, khách hàng thường đặt tour trên điện thoại.
4. Mọi thao tác gọi API phải có trạng thái **loading, lỗi và rỗng**, hiển thị thông báo tiếng Việt thân thiện.
5. Validate form ở client (trải nghiệm) **và** ở server/DB (an toàn).
6. Hiển thị tiền theo định dạng VND (`Intl.NumberFormat('vi-VN')`), ngày theo `dd/MM/yyyy`.
7. Mọi chuỗi giao diện bằng tiếng Việt.
8. Không dùng thư viện nặng khi chưa cần. Khi thêm dependency mới, ghi lý do vào `Speclearn.md`.

---

## 7. Quy tắc Git và GitHub

1. Nhánh: `main` (ổn định) ← `dev` ← `feature/<tên-ngắn>`. Không commit thẳng vào `main`.
2. Commit message theo dạng: `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `chore: ...`, `db: ...`.
3. Mỗi commit làm **một việc** và chạy được (build không lỗi).
4. **Không commit:** `.env`, key, `node_modules`, dữ liệu thật của khách.
5. Mô tả Pull Request nêu: làm gì, vì sao, cách kiểm tra, mục nào của `State.md` đã hoàn thành.

**Lý do:** lịch sử sạch giúp quay lại khi có lỗi và giúp người dùng review dễ dàng.

---

## 8. Chất lượng và kiểm thử

- Trước khi báo hoàn thành một việc: build không lỗi, không còn lỗi TypeScript/ESLint, đã tự chạy thử luồng chính trên trình duyệt.
- Với nghiệp vụ lõi (đặt tour, chuyển trạng thái, hủy tour, thống kê) cần kiểm tra các ca biên: hết chỗ, đặt 0 người, hai người đặt cùng lúc, chuyển trạng thái sai thứ tự, thành viên xem đơn của người khác.
- Kiểm tra quyền bằng cách thử **bằng từng vai trò** (vãng lai, thành viên A, thành viên B, Admin).

**Lý do:** lỗi quyền và lỗi nghiệp vụ là loại lỗi đắt giá nhất của hệ thống đặt chỗ.

---

## 9. Những điều **KHÔNG** được làm

- Không tích hợp cổng thanh toán trực tuyến (VNPay, Momo, Stripe...). Chỉ ghi nhận thủ công.
- Không tự quyết điểm đang nằm trong "Câu hỏi mở".
- Không tắt RLS để "chạy cho nhanh", kể cả khi debug.
- Không xóa cứng dữ liệu đơn, thanh toán, người dùng khi chưa được yêu cầu.
- Không đổi stack (ví dụ chuyển sang Next.js) khi chưa được người dùng đồng ý.
- Không viết lại hàng loạt file không liên quan đến việc đang làm.

---

## 10. Khi không chắc chắn

1. Nếu spec chưa rõ: **hỏi người dùng**, đưa 2–3 phương án kèm ưu nhược điểm.
2. Nếu có nhiều cách kỹ thuật: chọn cách **đơn giản nhất đáp ứng spec**, ghi quyết định vào `Speclearn.md`.
3. Nếu gặp lỗi lặp lại hơn 2 lần: dừng, ghi nguyên nhân giả định vào `Speclearn.md` và báo người dùng thay vì tiếp tục thử mù quáng.