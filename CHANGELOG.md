# Nhật ký thay đổi

## 1.0.1 — 2026-08-12

### Sửa lỗi

- Dùng `source.counts_by_year` của toàn hồ sơ OpenAlex cho biểu đồ và phép tính xu hướng thay vì suy diễn từ 1.000 công trình mới nhất.
- Loại năm dương lịch hiện tại chưa hoàn chỉnh khỏi so sánh tăng trưởng năm–năm.
- Tính mức tập trung quốc gia, tổ chức và tác giả trên đúng số công trình có metadata tương ứng; dữ liệu thiếu không còn bị hiểu nhầm là đa dạng.
- Bổ sung độ phủ tác giả, năm thực tế của mẫu và nguồn chuỗi xu hướng vào báo cáo JSON/CSV.
- Nâng khóa cache PWA để trình duyệt nhận bản sửa mới.
- Bổ sung prompt tiếng Việt có thể tái sử dụng cho toàn bộ quy trình tạo ứng dụng và triển khai GitHub Pages.

## 1.0.0 — 2026-08-12

- Phát hành ToolCheck với tra cứu OpenAlex, kiểm tra ISSN, phân tích mẫu, điểm minh bạch, xuất JSON/CSV/PDF và giao diện PWA responsive.
