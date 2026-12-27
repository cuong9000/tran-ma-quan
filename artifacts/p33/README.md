# P33 · Thần Thú Hộ Thành

[Chơi game](http://127.0.0.1:5190/) · [Xem ảnh và video](http://127.0.0.1:5190/artifacts/p33/index.html) · [Xem ba thời điểm của mỗi đòn](motion/contact.png)

## Cách dùng

Nhấn **C** hoặc chạm tinh thể tím trong Liên chiến để mở bảng. Thời gian trận, trợ chiến và hồi chiêu đều dừng khi bảng mở. Chọn chân dung để xem chỉ số và kéo mô hình để xoay. Có thể dùng Tab đến mô hình rồi dùng phím mũi tên và Home. Chọn **Trở về**, nhấn C hoặc Esc để tiếp tục.

**Triệu hồi** gọi trợ thủ đang xem. Phím **1–5** gọi nhanh theo số trên thẻ, dù đang xem thẻ khác. Nếu chưa đủ Ma Hồn, đang tập kết, đang trợ chiến hoặc đang hồi, bảng vẫn mở để xem lý do. Mỗi lần gọi thành công bắt đầu 10 giây trợ chiến và 16 giây hồi chiêu tính từ lúc gọi. Đơn giá và sát thương lấy từ bảng chiến đấu hiện có.

| Phím | Trợ thủ | Ma Hồn | Sát thương gốc | Đặc điểm |
|---|---|---:|---:|---|
| 1 | [Thanh Long](motion/dragon.webm) | 32 | 36 | Sét lan sang tối đa hai địch gần |
| 2 | [Bạch Hổ](motion/tiger.webm) | 26 | 76 | Vồ một địch, ưu tiên trùm |
| 3 | [Chu Tước](motion/phoenix.webm) | 30 | 32 | Mưa lửa đánh tối đa năm địch |
| 4 | [Huyền Vũ](motion/turtle.webm) | 22 | 18 | Kết giới giảm 40% sát thương vào thành |
| 5 | [Kiếm Tiên](motion/immortal.webm) | 20 | 30 | Phi kiếm truy tối đa ba mục tiêu |

Ba quân lệnh vẫn dùng **D** để giữ thành, **A** để tiến công và **T** để tập trung vào mục tiêu gần tâm ngắm nhất trong tầm nhìn. Chọn quân lệnh sẽ trở về trận. Cần mở lại bảng nếu muốn gọi trợ thủ sau đó.

## Phạm vi triển khai

| Phần | Kết quả |
|---|---|
| P33.1 | Khung Chỉ huy, quân lệnh, số dư, trạng thái và khả năng dùng trên màn hình nhỏ |
| P33.2 | Năm thẻ chân dung để chọn xem, tách thao tác chi Ma Hồn |
| P33.3 | Mô hình xoay trên trận đồ, dùng chung WebGL với trận chiến |
| P33.4–P33.8 | Năm mô hình và hiệu ứng riêng theo thứ tự phím ở trên |
| P33.9 | Chân dung trợ chiến, vòng thời gian, hồi chiêu, chế độ giảm chuyển động |
| P33.10 | Kiểm thử luật, hình học, Chrome, bản dựng và video |

## Kiểm tra lại

Chạy `npm.cmd run dev -- --host 127.0.0.1 --port 5190` nếu máy chủ chưa mở. Từ thư mục gốc chạy `npm.cmd test`, `npm.cmd run build`, `node p33-qa.mjs`, `node p33-motion.mjs` và `node p33-verify.mjs`. Chrome dùng hồ sơ tạm biệt lập. Hai kịch bản đầu tạo tình huống qua công cụ thử trong Vite. Kịch bản cuối mở bản dựng từ màn hình chính rồi kiểm tra trang ảnh và video trên Vite.

- [33 lần chụp trên Chrome](qa.json) bao gồm năm trợ thủ trên hai mức đồ họa, thiếu Ma Hồn, tạm dừng, đổi lệnh, xoay mô hình, gọi nhanh, gọi bằng cảm ứng, hồi chiêu và giảm chuyển động. Bố cục chính 1366 × 768, 844 × 390, 640 × 360, 360 × 740 và 768 × 1024. Mục tiêu chạm tối thiểu 44 px.
- [Đo chuyển động](motion/qa.json) gồm năm đoạn ghi liên tục từ WebGL ở 1024 × 576, không có lớp chữ HTML. Mỗi đoạn có khung trước khi đánh, lúc chạm địch và sau khi tắt hiệu ứng. Có thể xem HUD trong ảnh chụp kèm video.
- [Bản dựng](production.png) dùng tài khoản cục bộ mới khi đang tập kết. [Kết quả kiểm tra](production.json) bao gồm phát lại video. Chưa đo trên điện thoại thật.
- Bảng Chỉ huy dùng 9–11 lượt vẽ mỗi khung hình, tối đa 17.280 tam giác trong các cảnh đã chụp. Lúc chiến đấu, toàn cảnh dùng 107–186 lượt vẽ trên máy tính và 68–124 lượt ở mức thấp. Mốc cao nhất ở Hải Long Quan là 618.069 tam giác trên máy tính và 311.884 ở mức thấp. Đây là số liệu cả chiến trường. Riêng mô hình trợ thủ được kiểm thử dưới 32.000 và 20.000 tam giác tương ứng. Chưa đo tốc độ khung hình trên thiết bị người chơi.
- Ảnh chân dung dùng bản WebP của ảnh Chỉ huy đã duyệt, hiển thị qua từng vùng ảnh. Mô hình và hiệu ứng dựng trực tiếp bằng Three.js, có mức chi tiết thấp, giảm chuyển động và dọn bộ đệm khi hủy cảnh. Tạo hình cách điệu, nhất là tóc, lông và cánh. Không có thay đổi quy tắc sát thương, giá, thời gian hay định dạng lưu.

## Đối chiếu hình ảnh

Tự đánh giá các cảnh chiến đấu theo thang 0–3 trong `threejs-aaa-graphics-builder/references/visual-scorecard.md`, đã đối chiếu ba ảnh chuẩn. Điểm nhằm ghi nhận nơi có thể cải thiện tiếp.

| Hạng mục | Điểm | Quan sát |
|---|---:|---|
| Phong cách | 2,5 | Màu chiêu, trận đồ và viền vàng theo từng hệ |
| Vũ khí và trợ thủ | 2 | Có chuyển động và dáng riêng, tóc và lông còn cách điệu |
| Địch | 2,5 | Phân biệt được kỵ tướng, thú, thuyền và địch bay |
| Tương tác | 2,5 | Nút gọi ghi giá, nêu lý do khóa và phản hồi khi gọi |
| Chiến trường | 2,5 | Năm vùng có chiều sâu, cảnh Sơn Môn đông và dễ rối |
| Vật liệu | 2 | Có vảy, vằn, viền giáp và nếp áo, giảm chi tiết ở mức thấp |
| Ánh sáng | 2 | Có phản sáng, vùng sáng gắt ở đòn cào và kết giới |
| Chuyển động | 2,5 | Tụ lực, đánh trúng, tàn chiêu, đòn lan theo vị trí thật |
| Giao diện | 2,5 | Xem và gọi riêng, chỉ báo thời gian, xoay và chọn khi thiếu tài nguyên |
| Bằng chứng hiệu năng | 2 | Có số lượt vẽ, tam giác, ảnh và video, còn thiếu thiết bị thật |
