# Chính sách bảo mật

## Báo cáo lỗ hổng

Không đăng khóa API, token, dữ liệu cá nhân hoặc chi tiết khai thác nhạy cảm trong issue công khai. Hãy dùng kênh báo cáo bảo mật riêng của GitHub tại **Security → Advisories → New draft security advisory** của repository.

Khi báo cáo, vui lòng cung cấp:

- Phiên bản hoặc commit bị ảnh hưởng.
- Trình duyệt và hệ điều hành.
- Các bước tái hiện tối thiểu.
- Tác động dự kiến và đề xuất giảm thiểu nếu có.

## Mô hình dữ liệu

- ToolCheck không có backend riêng và không thu thập lịch sử tìm kiếm.
- Khóa OpenAlex tùy chọn được lưu trong `localStorage` và gửi trực tiếp đến `api.openalex.org` bằng Bearer token.
- Dữ liệu xuất CSV được trung hòa ký tự mở đầu có thể kích hoạt công thức bảng tính.
- Nội dung lấy từ OpenAlex được đưa vào DOM bằng `textContent`, không thực thi dưới dạng HTML.

Nếu dùng máy công cộng, hãy xóa khóa OpenAlex trong phần cấu hình trước khi rời máy hoặc xóa dữ liệu website của trình duyệt.
