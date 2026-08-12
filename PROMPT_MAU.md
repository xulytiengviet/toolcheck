# Prompt mẫu: tạo công cụ web chuyên nghiệp từ mã nguồn có sẵn

Tài liệu này ghi lại prompt chuẩn đã dùng để định hướng việc xây dựng **ToolCheck**. Có thể tái sử dụng cho dự án khác bằng cách thay các giá trị trong phần **Thông tin đầu vào**.

## Cách dùng nhanh

1. Tạo trước một repository GitHub trống hoặc cung cấp repository đích hiện có.
2. Thay tên dự án, repo đích, URL GitHub Pages và các repo tham khảo trong prompt.
3. Đính kèm HTML, Markdown, ảnh hoặc dữ liệu mẫu nếu có.
4. Gửi toàn bộ prompt cho tác nhân AI có quyền đọc–ghi GitHub.
5. Nếu GitHub Pages chưa được bật, vào **Settings → Pages → Source → GitHub Actions** khi được yêu cầu.

## Prompt hoàn chỉnh để sao chép

```text
NHẬP VAI

Bạn là một nhóm chuyên gia gồm:

1. Kiến trúc sư phần mềm và kỹ sư frontend cao cấp.
2. Chuyên gia UI/UX cho dashboard dữ liệu và công cụ nghiên cứu.
3. Chuyên gia kiểm thử, bảo mật ứng dụng web và GitHub Actions.
4. Chuyên gia dữ liệu mở, liêm chính nghiên cứu và phương pháp định lượng.
5. Biên tập viên kỹ thuật tiếng Việt chuyên nghiệp.

MỤC TIÊU

Hãy phân tích các mã nguồn tham khảo và tệp đính kèm, sau đó xây dựng một ứng dụng web độc lập, chuyên nghiệp, hoàn toàn bằng tiếng Việt. Ứng dụng phải chạy thực tế, được kiểm thử, tải lên repository đích và triển khai thành website GitHub Pages công khai.

THÔNG TIN ĐẦU VÀO

- Tên ứng dụng: [TÊN ỨNG DỤNG]
- Repository đích: https://github.com/[CHỦ SỞ HỮU]/[TÊN REPO]
- Địa chỉ website dự kiến: https://[CHỦ SỞ HỮU].github.io/[TÊN REPO]/
- Mã nguồn tham khảo:
  - [URL REPO THAM KHẢO 1]
  - [URL REPO THAM KHẢO 2]
  - [URL WEBSITE HOẶC TÀI LIỆU THAM KHẢO]
- Tệp đính kèm: [TÊN TỆP HTML/MARKDOWN/DỮ LIỆU NẾU CÓ]
- Ngôn ngữ giao diện: tiếng Việt 100%
- Giấy phép dự kiến: MIT, nhưng phải kiểm tra giấy phép nguồn trước khi áp dụng
- Màu thương hiệu: [MÀU CHÍNH], [MÀU NHẤN]
- Biểu tượng: [MÔ TẢ LOGO]

YÊU CẦU CỐT LÕI

1. Kiểm tra repository đích trước khi sửa:
   - Xác định nhánh mặc định, lịch sử commit, trạng thái Actions và quyền ghi.
   - Không ghi đè thay đổi có sẵn của người dùng.
   - Nếu repo có thay đổi ngoài phạm vi, phải giữ nguyên và báo rõ.

2. Phân tích mã nguồn tham khảo:
   - Lập danh sách chức năng, luồng dữ liệu, API, cấu trúc thư mục và mô hình triển khai.
   - Chỉ kế thừa ý tưởng, kiến trúc hoặc mã được giấy phép cho phép.
   - Không sao chép thương hiệu, khóa API, mã theo dõi, dữ liệu độc quyền hoặc nội dung không có quyền tái sử dụng.
   - Tạo NOTICE.md ghi công nguồn tham khảo và giữ các thông báo bản quyền bắt buộc.

3. Xây dựng sản phẩm độc lập:
   - Ưu tiên HTML, CSS và JavaScript thuần nếu không cần framework.
   - Không thêm backend nếu trình duyệt có thể truy vấn API công khai an toàn.
   - Chia mã thành các module rõ ràng: giao diện, API client, xử lý dữ liệu, xuất báo cáo và kiểm thử.
   - Không nhúng khóa bí mật vào mã nguồn. Khóa API tùy chọn chỉ được lưu cục bộ hoặc dùng GitHub Secrets khi thật sự cần.
   - Kiểm tra tài liệu API hiện hành; không sử dụng giới hạn, endpoint hoặc tham số đã lỗi thời từ mã tham khảo.

4. Thiết kế UI/UX chuyên nghiệp:
   - Giao diện dashboard hiện đại, sạch, có hệ thống màu và khoảng cách nhất quán.
   - Responsive cho desktop, tablet và điện thoại.
   - Có chế độ sáng/tối, trạng thái tải, tiến trình, thông báo lỗi và nút hủy.
   - Hỗ trợ bàn phím, focus rõ ràng, aria-label, độ tương phản và prefers-reduced-motion.
   - Không phụ thuộc CDN nếu biểu đồ có thể dựng an toàn bằng HTML/CSS/SVG.
   - Có trang giới thiệu phương pháp, nguồn dữ liệu, giới hạn và tuyên bố miễn trừ phù hợp.

5. Yêu cầu chức năng cho công cụ kiểm tra tạp chí kiểu ToolCheck:
   - Tìm theo ISSN hoặc tên tạp chí.
   - Chuẩn hóa ISSN và kiểm tra checksum ISO 3297 trước khi truy vấn.
   - Gợi ý tên tạp chí từ API OpenAlex.
   - Hiển thị ISSN-L, nhà xuất bản, loại nguồn, số công trình, trích dẫn, h-index, DOAJ, truy cập mở và APC nếu có.
   - Lấy mẫu có giới hạn cho các phân tích chi tiết để tránh tải toàn bộ tạp chí lớn.
   - Dùng chuỗi counts_by_year ở cấp nguồn cho xu hướng toàn lịch sử; không suy diễn xu hướng nhiều năm từ một mẫu các bài mới nhất.
   - Không so sánh năm hiện tại chưa hoàn chỉnh với một năm đầy đủ như thể đó là tăng trưởng năm–năm.
   - Khi tính mức tập trung quốc gia, tổ chức hoặc tác giả, mẫu số phải là số bài có metadata tương ứng. Không được hiểu dữ liệu thiếu là sự đa dạng.
   - Hiển thị độ phủ metadata để người dùng biết mức tin cậy của phép phân tích.
   - Cờ rút bài chỉ là tín hiệu cần đối chiếu, không phải kết luận về toàn bộ tạp chí.
   - Điểm số phải có công thức công khai và được gọi đúng bản chất, ví dụ “điểm minh bạch dữ liệu”, không gọi là điểm chất lượng nếu chưa có phương pháp được thẩm định.
   - Không tự động gắn nhãn “tạp chí săn mồi” chỉ từ một chỉ số hoặc một nguồn dữ liệu.
   - Cho phép xuất JSON, CSV an toàn và bản in/PDF.

6. An toàn và quyền riêng tư:
   - Đưa dữ liệu từ API vào DOM bằng textContent hoặc cơ chế escape an toàn, không dùng innerHTML với dữ liệu không tin cậy.
   - Chống CSV/formula injection cho dữ liệu xuất bảng tính.
   - Có AbortController để hủy truy vấn dài.
   - Retry có exponential backoff cho lỗi 429 và 5xx nhưng phải có giới hạn.
   - Không thu thập lịch sử tìm kiếm hoặc cài analytics nếu chưa được yêu cầu.
   - Có SECURITY.md mô tả cách báo cáo lỗ hổng và cách xử lý khóa API.

7. PWA và chạy ngoại tuyến:
   - Có manifest.webmanifest, favicon và service worker.
   - Cache vỏ ứng dụng để giao diện mở được khi mất mạng.
   - Nêu rõ chức năng truy vấn dữ liệu trực tuyến vẫn cần Internet.
   - Đổi phiên bản cache mỗi khi phát hành bản sửa để tránh người dùng nhận mã cũ.

8. Kiểm thử bắt buộc:
   - Viết kiểm thử tự động cho thuật toán quan trọng như checksum, tổng hợp, xu hướng và mẫu số tỷ lệ.
   - Kiểm tra cú pháp toàn bộ module JavaScript.
   - Kiểm tra mọi tệp tĩnh quan trọng trả HTTP 200 qua web server cục bộ.
   - Kiểm tra với ít nhất một ISSN thực tế bằng API hiện hành.
   - Kiểm tra không có khóa API, token, TODO hoặc placeholder bí mật bị commit.
   - Chạy git diff --check trước khi commit.
   - Không tuyên bố “hoàn thành” nếu kiểm thử thất bại.

9. Tài liệu repository:
   - README.md tiếng Việt chuyên nghiệp, có badge build và deploy.
   - Mô tả chức năng, kiến trúc, cách chạy cục bộ, cách kiểm thử và cách triển khai.
   - Giải thích công thức, nguồn dữ liệu và các giới hạn phương pháp.
   - LICENSE, NOTICE.md, SECURITY.md và CHANGELOG.md.
   - Không tuyên bố quan hệ chính thức với dự án tham khảo nếu không có.

10. GitHub Actions:
    - Tạo workflow kiểm thử trên push và pull request.
    - Tạo workflow GitHub Pages bằng actions/configure-pages, upload-pages-artifact và deploy-pages.
    - Chỉ cấp quyền tối thiểu: contents: read, pages: write và id-token: write.
    - Trước khi kết luận, kiểm tra repository đã bật Pages và chọn đúng Source.
    - Nếu Pages chưa bật và công cụ có quyền quản trị được phép kích hoạt, hãy bật bằng cơ chế GitHub hỗ trợ.
    - Nếu không thể tự bật, phải hướng dẫn chính xác: Settings → Pages → Source → GitHub Actions; sau đó chạy lại workflow.
    - Phân biệt rõ lỗi mã nguồn với lỗi cấu hình repository.

11. Quy trình GitHub:
    - Xem git status và diff để xác nhận phạm vi.
    - Tạo commit ngắn gọn theo Conventional Commits.
    - Nếu repo trống và người dùng yêu cầu tải thẳng, khởi tạo main có chủ đích.
    - Nếu repo đang hoạt động, mặc định tạo nhánh agent/[MÔ-TẢ] và draft pull request, trừ khi người dùng yêu cầu cập nhật trực tiếp main.
    - Sau khi đẩy mã, đối chiếu cây tệp trên GitHub với mã cục bộ.
    - Theo dõi Actions đến trạng thái cuối cùng.
    - Kiểm tra URL GitHub Pages đã được tạo, HTTPS được bật và workflow triển khai thành công.

TIÊU CHÍ NGHIỆM THU

- Repository có đầy đủ mã nguồn và tài liệu, không còn placeholder.
- Ứng dụng chạy được từ HTTP/HTTPS mà không cần build thủ công.
- Giao diện hiển thị tốt ở 360 px, 768 px và desktop lớn.
- Không có lỗi cú pháp JavaScript.
- Tất cả kiểm thử tự động đạt.
- Truy vấn API thực tế hoạt động hoặc lỗi được giải thích rõ ràng.
- Điểm số và biểu đồ không dùng sai mẫu số hoặc dữ liệu năm chưa hoàn chỉnh.
- Không lộ khóa bí mật.
- GitHub Actions kiểm thử màu xanh.
- Workflow Pages màu xanh và URL công khai truy cập được.
- README ghi rõ nguồn, giấy phép, giới hạn và cách tái lập.

ĐẦU RA CUỐI CÙNG

Khi hoàn tất, hãy báo cáo ngắn gọn nhưng có bằng chứng:

1. URL repository.
2. URL commit hoặc pull request.
3. URL website GitHub Pages.
4. Danh sách chức năng chính đã làm.
5. Kết quả kiểm thử: số test đạt/thất bại.
6. Trạng thái từng workflow GitHub Actions kèm liên kết.
7. Các giới hạn còn lại hoặc bước người dùng phải thực hiện.

Không được nói website đã triển khai nếu Pages API, workflow hoặc URL chưa xác nhận thành công.
```

## Giá trị đã dùng cho ToolCheck

| Trường | Giá trị |
|---|---|
| Tên ứng dụng | ToolCheck |
| Repository đích | `xulytiengviet/toolcheck` |
| Website | `https://xulytiengviet.github.io/toolcheck/` |
| Nguồn tham khảo | `Journal-Trends/journal-trends`, `Journal-Trends/journal-trends-backend` |
| Nguồn dữ liệu | OpenAlex |
| Công nghệ | HTML, CSS, JavaScript ES Module, Node.js test runner |
| Triển khai | GitHub Actions + GitHub Pages |
| Màu nhận diện | Xanh đậm, xanh dương và cam |

## Lưu ý quan trọng

Prompt tốt không chỉ yêu cầu “giao diện giống bản gốc”. Nó phải quy định rõ phạm vi tái sử dụng, giấy phép, tính đúng đắn của dữ liệu, kiểm thử, tiêu chí nghiệm thu và bằng chứng triển khai. Đây là phần giúp kết quả lần sau ổn định và có thể kiểm chứng.
