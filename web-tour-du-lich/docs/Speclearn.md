# Speclearn.md — Nhật ký bài học, lỗi và quyết định kỹ thuật

> Mục đích: ghi lại những gì đã học được trong quá trình làm để các phiên làm việc sau (của người hoặc AI agent) **không lặp lại lỗi** và **hiểu vì sao** mọi thứ được thiết kế như hiện tại.
> Quy tắc: ghi ngắn gọn, đúng sự thật, mới nhất ở trên cùng trong mỗi mục. Không xóa mục cũ, nếu quyết định bị thay đổi thì thêm mục mới và đánh dấu mục cũ là "Bị thay thế".

---

## Cách ghi chép

### Mẫu: Quyết định kỹ thuật (QĐ)
```
### QĐ-XXX: <tiêu đề ngắn>
- Ngày: YYYY-MM-DD
- Bối cảnh: <vấn đề cần quyết định>
- Các phương án: <A / B / C>
- Quyết định: <chọn gì>
- Lý do: <vì sao>
- Hệ quả / đánh đổi: <ảnh hưởng về sau>
- Trạng thái: Đang áp dụng | Bị thay thế bởi QĐ-YYY
```

### Mẫu: Lỗi đã gặp (LỖI)
```
### LỖI-XXX: <triệu chứng ngắn>
- Ngày: YYYY-MM-DD
- Triệu chứng: <thấy gì, thông báo lỗi>
- Nguyên nhân gốc: <vì sao xảy ra>
- Cách sửa: <đã làm gì>
- Cách phòng tránh: <quy tắc rút ra>
```

### Mẫu: Bài học (BH)
```
### BH-XXX: <bài học một câu>
- Ngày: YYYY-MM-DD
- Ngữ cảnh: <xảy ra khi nào>
- Nội dung: <điều học được và nên làm gì>
```

---

## 1. Quyết định kỹ thuật

### QĐ-001: Chọn React + Vite cho frontend
- Ngày: (ngày khởi tạo dự án)
- Bối cảnh: cần một framework frontend cho ứng dụng đặt tour dùng Supabase làm backend.
- Các phương án: Next.js / React + Vite / Vue-Nuxt.
- Quyết định: **React + Vite**.
- Lý do: người dùng chọn. Ứng dụng là SPA gọi trực tiếp Supabase, không cần server-side rendering riêng; Vite khởi động và build nhanh.
- Hệ quả / đánh đổi: không có SSR sẵn nên SEO cho trang tour kém hơn Next.js. Nếu SEO trở thành yêu cầu quan trọng, cần cân nhắc lại.
- Trạng thái: Đang áp dụng

### QĐ-002: Thanh toán chỉ ghi nhận thủ công
- Ngày: (ngày khởi tạo dự án)
- Bối cảnh: đơn vị lữ hành thu tiền cọc/thanh toán ngoài hệ thống (tiền mặt, chuyển khoản).
- Quyết định: không tích hợp cổng thanh toán. Admin ghi nhận từng khoản vào bảng `thanh_toan`.
- Lý do: đúng yêu cầu nghiệp vụ, giảm độ phức tạp và rủi ro bảo mật.
- Hệ quả / đánh đổi: đối soát tiền phụ thuộc Admin nhập đúng. Vì vậy mỗi khoản lưu người ghi và thời điểm ghi để truy vết.
- Trạng thái: Đang áp dụng

### QĐ-003: Phân quyền thực thi bằng RLS, thao tác nhạy cảm qua RPC
- Ngày: (ngày khởi tạo dự án)
- Bối cảnh: người dùng có thể gọi API Supabase trực tiếp, bỏ qua giao diện.
- Quyết định: bật RLS mọi bảng; đặt tour, đổi trạng thái, hủy tour thực hiện qua hàm Postgres (RPC) có kiểm tra quyền.
- Lý do: đảm bảo kiểm tra chỗ trống nguyên tử, ngăn người dùng tự đổi trạng thái hoặc tự nâng quyền.
- Hệ quả / đánh đổi: logic nghiệp vụ nằm trong SQL nên cần kiểm thử kỹ và quản lý bằng migration.
- Trạng thái: Đang áp dụng

### QĐ-004: Điều kiện hủy tour — **CHƯA QUYẾT**
- Ngày: (ngày khởi tạo dự án)
- Bối cảnh: người dùng chưa chọn điều kiện hủy tour.
- Quyết định: để mở. Ghi ở `Spec.md` mục 9 (Q1). Agent **không tự suy diễn**; khi làm đến tính năng hủy phải hỏi người dùng.
- Trạng thái: Chờ quyết định

---

## 2. Lỗi đã gặp

*(Chưa có. Thêm vào đây khi gặp lỗi đầu tiên.)*

<!-- Ví dụ các lỗi thường gặp để agent chú ý khi làm việc với Supabase:
- Bảng quên bật RLS → dữ liệu truy cập công khai.
- RLS bật nhưng chưa có policy → truy vấn trả về rỗng, dễ tưởng là lỗi code.
- Policy gọi lại chính bảng đó → vòng lặp đệ quy; dùng hàm `security definer` để kiểm tra vai trò.
- Kiểm tra chỗ trống ở client → hai người đặt cùng lúc vượt số chỗ.
-->

---

## 3. Bài học

*(Chưa có. Thêm vào đây khi rút ra bài học.)*

---

## 4. Ý tưởng / việc nên xem lại sau

- [ ] Cân nhắc SSR/prerender cho trang chi tiết tour nếu cần SEO (liên quan QĐ-001).
- [ ] Cân nhắc gửi email thông báo đổi trạng thái đơn (liên quan Spec Q5).
