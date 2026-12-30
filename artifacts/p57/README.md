# P57 · Chuyển cảnh 3D từ bản đồ vào chiến trường

[Thử trên máy](http://127.0.0.1:5186/?preview=map) · [Video và 16 ảnh](index.html) · [Kết quả bản đóng gói](release.json) · [Số liệu khung hình](motion.json)

## Cách chơi

Vào **Bản đồ thế giới**, chọn quan, rồi nhấn **Xuất trận** hoặc **Tiếp tục**. Camera khởi hành từ góc nhìn hiện tại, tiến về cổng thành, xuyên mây và hạ dần xuống vị trí chiến đấu. Chuyến bay từ cận cảnh kéo dài khoảng 3,30 giây, từ toàn cảnh khoảng 3,67 giây sau khi tải xong. Mỗi cảnh dùng địa hình của chính quan đã chọn.

| Quan | Dấu mốc trong chuyến bay |
| --- | --- |
| Sơn Môn | Cột rồng và đường đá dưới ánh hoàng hôn |
| Hải Long Quan | Bến tàu, buồm đỏ, chim biển và sóng vỗ bờ |
| U Minh Cốc | Cổ thụ, đèn và đom đóm trong rừng |
| Thiên Tiên Đài | Các đảo nổi, đài sen và biển mây |
| Ma Vực | Trụ xích, tro lửa và đường dẫn vào thành |

**Bỏ qua**, Enter hoặc Space đi tiếp. **Về bản đồ** hoặc Esc hủy chuyến bay và giữ lựa chọn. Nếu dùng Tab để chọn nút Về bản đồ, Enter hoặc Space kích hoạt nút đó. Bật **Giảm hiệu ứng** hoặc chế độ giảm chuyển động của hệ điều hành để tắt chuyến bay. Nút chơi trực tiếp ở trang chủ vẫn hoạt động như trước.

Khi bắt đầu mới, người chơi vẫn chọn vũ khí trước khi vào trận. Khi tiếp tục, game khôi phục đúng mốc lưu sau chuyến bay. Trong lúc chuyển cảnh, hệ thống chỉ đọc cờ chọn địa hình và dựng phong cảnh. Thời gian chiến đấu và đợt hiện tại không tăng. Bản lưu Hải Long Quan cũ bay tới đường đá thay vì bãi biển.

## Kiểm chứng

- `npm test -- --maxWorkers=1` đạt 878/878 kiểm thử trong 103 tệp. 13 bài mới kiểm tra quỹ đạo, khởi hành từ góc đang nhìn, đặt vùng che kín lúc đổi cảnh, tắt lớp mây, lọc vật thể chiến đấu và bản lưu cũ.
- `npm run build` và `node ops/check-release.mjs` đạt, kiểm tra 75 tệp bản đóng gói.
- `node p57-qa.mjs` chạy Chrome ẩn với hai hồ sơ thử riêng. Cả năm quan đã đến đúng màn chọn vũ khí ở 1366 × 768 tiếng Việt và 844 × 390 tiếng Anh, có kiểm tra xoay dọc 390 × 844 khi bay. Đã thử phím tắt, cảm ứng mô phỏng, hủy, vào thẳng từ trang chủ và giảm chuyển động. Từ màn chọn vũ khí vào chiến đấu ở Ma Vực. Dùng `artifacts/p45/camp.json` để tiếp tục trại Hải Long Quan sau đợt 6 rồi vào đợt 7. So sánh dữ liệu IndexedDB trước và sau, trại vẫn nguyên vẹn. Thử riêng hồ sơ phiên bản 1 ở đợt 4.
- `node p57-motion.mjs` trên máy chủ Vite cổng 5186 ghi [video 37,12 giây](vuot-may.webm) không âm thanh ở 1152 × 648. Đã kiểm tra dữ liệu trận và đồng hồ giữ nguyên trong cả năm chuyến bay. Các khung lấy mẫu sau khi xuyên mây dùng 9–18 lượt vẽ và 37.830–112.786 tam giác. Khung chiến đấu ở Ma Vực có 38 lượt vẽ. Đây là số liệu tại các khung lấy mẫu trên máy tính.
- Tái hiện nút Ma Vực dịch khỏi con trỏ khi nhấn giữ ở chế độ giảm hiệu ứng, rồi xác minh tâm nút giữ nguyên sau khi sửa. Đã kiểm tra giữ Enter, mô phỏng ẩn trang và bật giảm chuyển động giữa chuyến bay. Chrome giải mã đủ 16 ảnh và phát được video.

## Tích hợp

`src/atlasCamera.ts` điều khiển camera bản đồ. `src/passage.ts`, `src/passageSky.ts` và `src/arrivalFlight.ts` phối hợp thời gian, lớp mây và camera chiến trường. `src/main.ts` chuyển sang lệnh ban đầu sau khi kết thúc hoặc bỏ qua. `src/passage.css` và `src/locales/menu.ts` cung cấp giao diện VI/EN. Tận dụng mô hình thuyền, địa hình, di tích và hiệu ứng gió trong dự án.

Chưa kiểm tra trên điện thoại vật lý hoặc chơi trọn chiến dịch ở từng quan. Đợt này chưa đẩy GitHub và chưa triển khai lên hosting.
