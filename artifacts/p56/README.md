# P56 · Bản đồ thế giới 3D

[Thử bản đồ trong game](http://127.0.0.1:5186/?preview=map) · [Video và 12 ảnh](index.html) · [Chuyển động](motion.json) · [Kiểm thử bản đóng gói](release.json)

## Cách chơi

Từ trang chủ, chọn **Bản đồ thế giới**. Chạm công trình hoặc tên quan để bay tới. Khi đang ở cận cảnh, dùng hàng biểu tượng phía dưới hoặc phím ← và → để đổi quan. Chọn **Toàn cảnh** hoặc nhấn Esc để trở về bản đồ. Esc lần nữa trở về trang chủ. Chế độ giảm hiệu ứng chuyển thẳng sang góc nhìn mới.

| Quan | Điểm nhận biết | Hiệu ứng |
| --- | --- | --- |
| Sơn Môn | Cổng đỏ giữa hai vách đá và thanh kiếm lớn | Lá phong trong gió |
| Hải Long Quan | Lầu mái ngọc, cầu tàu và thuyền buồm | Mưa nghiêng và chớp |
| U Minh Cốc | Cổ thụ và cổng dịch chuyển | Sương độc và đom đóm |
| Thiên Tiên Đài | Điện trên đảo nổi và vòng vàng | Mây trôi và ánh sao |
| Ma Vực | Thành sừng quỷ trên miệng núi lửa | Khói, tro và tàn lửa |

Các tuyến sáng nối cả năm quan. Người chơi tự chọn chiến trường. **Tiếp tục** mở mốc lưu của quan đang chọn. **Xuất trận** mở màn chuẩn bị. Ngôi sao thể hiện kỷ lục, các ô hình thoi thể hiện số đợt đã vượt trong lượt lưu. Số quan đã chinh phục đếm mỗi quan có thành tích đúng một lần. Ưu tiên thành tích ở độ khó cao nhất của thể thức hiện hành. Nếu chỉ có thành tích cũ, ghi rõ **Kỷ lục cũ**. Không thay đổi giá, độ khó, luật mở quan, khóa lưu hoặc tiến trình người chơi.

## Kiểm tra

- `npm test -- --maxWorkers=1` đạt 865/865 bài trong 100 tệp, gồm 16 bài P56 cho khung hình, chuyển hướng giữa chừng, mô hình, hiệu ứng, tiến độ và dữ liệu cũ.
- `npm run build` và `node ops/check-release.mjs` đạt. Đã kiểm tra 74 tệp. Tách dữ liệu kỷ lục khỏi gói kết xuất 3D để trang chủ có thể khởi động ngay trên bản đóng gói.
- `node p56-qa.mjs` dùng Chrome và hồ sơ riêng trên bản đóng gói. Sáu kích thước gồm 1366 × 768, 1024 × 768, 844 × 390, 568 × 320, 390 × 844 và 320 × 568. Mỗi kích thước kiểm tra hai toàn cảnh và năm cận cảnh, tổng 42 trạng thái. Kiểm tra vùng chạm, vị trí nhãn, ngôn ngữ, kỷ lục cũ, tiến độ 0/5 và 3/5, không có nút đổi ngôn ngữ trên bản đồ. Ảnh 3/5 dùng ba kỷ lục thử và tệp `artifacts/p45/camp.json`, độc lập với hồ sơ thật.
- Trên 1366 × 768 và 844 × 390, vào màn chuẩn bị Sơn Môn và Hải Long Quan, quay về, tiếp tục trại sau đợt 6 rồi vào đợt 7. Đối chiếu mốc lưu IndexedDB trước và sau, dữ liệu giữ nguyên.
- `node p56-motion.mjs` với máy chủ Vite ở cổng 5186. [Video không âm thanh](hanh-trinh.webm) 1280 × 720, dài khoảng 17 giây. Đổi hướng liên tiếp, trở về toàn cảnh và mở lại từ trang chủ. Tại các khung lấy mẫu, toàn cảnh có 56 lượt vẽ và 256.964 tam giác, cận cảnh có 20–36 lượt vẽ. Sau khi nạp đủ hiệu ứng, số hình học và kết cấu toàn trình kết xuất giữ ở 69 và 22 khi quay lại. Đây là số liệu của các khung lấy mẫu trên Chrome, chưa đo tốc độ trên điện thoại thật.

## Mã nguồn

Địa hình và đường bay ở `src/atlasLand.ts`, `src/atlasCamera.ts` và `src/atlas.ts`. Năm công trình, thuyền và thời tiết dùng hình học và shader trong `src/atlasMonuments.ts`, `src/atlasFleet.ts` và `src/atlasWeather.ts`. `src/atlasProgress.ts` chỉ đọc dữ liệu. Giao diện dùng `src/portal.ts` và `src/atlas.css`. Đường dẫn `?preview=map` chỉ mở trực tiếp bản đồ trong bản phát triển. Trên bản đóng gói, vào từ trang chủ.

Phạm vi kiểm thử tập trung vào chọn quan và chuyển sang trận. Chưa chơi lại toàn bộ chiến dịch của cả năm quan. Không thực hiện phát hành lên hosting trong P56.
