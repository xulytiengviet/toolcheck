# ToolCheck

![Kiểm tra chất lượng](https://github.com/xulytiengviet/toolcheck/actions/workflows/quality.yml/badge.svg)
![GitHub Pages](https://github.com/xulytiengviet/toolcheck/actions/workflows/pages.yml/badge.svg)
![Giấy phép MIT](https://img.shields.io/badge/license-MIT-ff9e43.svg)
![Không framework](https://img.shields.io/badge/frontend-Vanilla%20JS-56a8ff.svg)

**ToolCheck** là công cụ mã nguồn mở giúp nhà nghiên cứu kiểm tra hồ sơ và xu hướng của một tạp chí khoa học trước khi gửi bài. Nhập **ISSN** hoặc tên tạp chí để xem định danh, sản lượng, trích dẫn, mức tập trung đóng góp, độ phủ dữ liệu và cờ rút bài từ [OpenAlex](https://openalex.org/).

> ToolCheck là công cụ **sàng lọc hỗ trợ quyết định**, không phải danh sách đen và không tự động kết luận một tạp chí là “săn mồi”.

## Điểm nổi bật

- Tra cứu theo ISSN có kiểm tra checksum ISO 3297 hoặc theo tên tạp chí.
- Gợi ý tên nguồn trực tiếp từ OpenAlex.
- Hồ sơ định danh: ISSN-L, nhà xuất bản, loại nguồn, DOAJ, APC và liên kết OpenAlex.
- Phân tích tối đa 1.000 công trình gần đây cho cơ cấu và đóng góp; xu hướng theo năm dùng chuỗi toàn hồ sơ của OpenAlex và loại năm hiện tại chưa hoàn chỉnh khỏi so sánh tăng trưởng.
- Tín hiệu thận trọng: độ phủ quốc gia/tổ chức, mức tập trung đóng góp, biến động sản lượng và trường `is_retracted`.
- Điểm minh bạch có công thức công khai; không dùng mô hình hộp đen.
- Xuất báo cáo JSON, CSV chống formula injection và bản in/PDF.
- Giao diện sáng/tối, responsive, hỗ trợ bàn phím và PWA lưu vỏ ứng dụng ngoại tuyến.
- Không có quảng cáo, theo dõi người dùng hoặc đăng nhập.

## Chạy trên máy

Dự án là HTML/CSS/JavaScript thuần, không cần build.

```bash
git clone https://github.com/xulytiengviet/toolcheck.git
cd toolcheck
python -m http.server 8080
```

Mở `http://localhost:8080`. Không nên mở trực tiếp bằng `file://` vì ES module và Service Worker cần HTTP/HTTPS.

### Chạy kiểm thử

Yêu cầu Node.js 20 trở lên:

```bash
npm test
```

## Khóa API OpenAlex

OpenAlex cho phép truy vấn cơ bản không cần khóa. Khóa miễn phí giúp tăng hạn mức và theo dõi mức sử dụng. Trong ToolCheck:

1. Chọn **Khóa API OpenAlex (tùy chọn)**.
2. Dán khóa lấy từ [OpenAlex API settings](https://openalex.org/settings/api).
3. Khóa chỉ được lưu trong `localStorage` của trình duyệt và gửi bằng `Authorization: Bearer` đến `api.openalex.org`.

Không commit khóa API vào repo, không đặt khóa trong `index.html`, JavaScript hoặc workflow công khai.

## Cách tính điểm minh bạch

| Thành phần | Trọng số | Ý nghĩa |
|---|---:|---|
| Định danh | 20% | ISSN checksum, ID OpenAlex và đơn vị chủ quản |
| Độ phủ dữ liệu | 20% | Tỷ lệ mẫu có quốc gia và tổ chức |
| Đa dạng đóng góp | 20% | Mức tập trung quốc gia, tổ chức và tác giả trong phần mẫu có metadata tương ứng |
| Ổn định xu hướng | 20% | Độ biến động tăng/giảm sản lượng theo năm |
| Khả năng kiểm chứng | 20% | ISSN, trang chủ, chuỗi thời gian, trích dẫn và dấu thời gian hồ sơ |

Điểm này đo **độ đầy đủ và khả năng kiểm chứng của dữ liệu**, không đo trực tiếp chất lượng phản biện, uy tín học thuật hay tính hợp pháp của tạp chí.

## Kiến trúc

```text
Trình duyệt
  ├─ index.html                 Giao diện và nội dung phương pháp
  ├─ assets/style.css          Thiết kế responsive, sáng/tối, in PDF
  ├─ src/app.js                Điều phối tìm kiếm, render và xuất báo cáo
  ├─ src/api/openalex.js       API client, retry/backoff, Bearer API key
  ├─ src/core/analyzer.js      ISSN checksum, tổng hợp và điểm minh bạch
  ├─ src/core/export.js        JSON/CSV an toàn
  └─ service-worker.js         Cache vỏ ứng dụng
          │
          └── HTTPS GET ────── api.openalex.org
```

ToolCheck không có backend riêng. Dữ liệu tạp chí đi thẳng từ trình duyệt đến OpenAlex. Cách này làm triển khai đơn giản và minh bạch, nhưng phụ thuộc CORS, kết nối Internet và hạn mức OpenAlex.

## Giới hạn cần hiểu đúng

- Mẫu tối đa 1.000 công trình trong sáu năm gần đây được dùng cho cơ cấu và đóng góp, không phải toàn bộ lịch sử tạp chí. Riêng chuỗi sản lượng theo năm lấy từ `source.counts_by_year` của toàn hồ sơ OpenAlex.
- Trường quốc gia/tổ chức/tác giả phụ thuộc chất lượng metadata của OpenAlex.
- `is_retracted` có thể thiếu hoặc chậm cập nhật; nên đối chiếu thông báo của nhà xuất bản và cơ sở dữ liệu chuyên biệt.
- Không xuất hiện trong DOAJ không đồng nghĩa tạp chí có vấn đề.
- Tăng trưởng nhanh hoặc đóng góp tập trung là tín hiệu để hỏi thêm, không phải bằng chứng vi phạm.
- Cần kiểm tra thêm website chính thức, quy trình phản biện, ban biên tập, phí APC, COPE/DOAJ và các danh mục được đơn vị quản lý công nhận.

## Triển khai GitHub Pages

Workflow `.github/workflows/pages.yml` triển khai tự động sau mỗi lần push vào `main`.

1. Vào **Settings → Pages** của repo.
2. Chọn **Source: GitHub Actions** nếu GitHub chưa tự cấu hình.
3. Chạy lại workflow **Triển khai GitHub Pages**.

Đường dẫn dự kiến: `https://xulytiengviet.github.io/toolcheck/`.

## Nguồn và ghi công

- Dữ liệu: [OpenAlex](https://openalex.org/) — dữ liệu mở CC0. Xem [tài liệu xác thực và hạn mức API](https://help.openalex.org/api/authentication/).
- Ý tưởng giao diện và phân tích xu hướng được tham khảo từ [Journal Trends](https://github.com/Journal-Trends/journal-trends) và [journal-trends-backend](https://github.com/Journal-Trends/journal-trends-backend), phát hành theo giấy phép MIT.
- ToolCheck là bản triển khai độc lập bằng JavaScript thuần, bổ sung checksum ISSN, điểm minh bạch, lấy mẫu giới hạn, API key tùy chọn và xuất báo cáo an toàn.

Thông tin bản quyền nguồn tham khảo được ghi trong [NOTICE.md](./NOTICE.md).

## Prompt tái sử dụng

Xem [PROMPT_MAU.md](./PROMPT_MAU.md) để dùng lại quy trình tạo một công cụ web chuyên nghiệp từ mã nguồn có sẵn, bao gồm phân tích giấy phép, UI/UX, kiểm thử, GitHub Actions và triển khai GitHub Pages.

## Bảo mật

Xem [SECURITY.md](./SECURITY.md). Không gửi khóa API, token GitHub hoặc thông tin chưa công bố qua issue công khai.

## Giấy phép

MIT © 2026 xulytiengviet. Xem [LICENSE](./LICENSE).
