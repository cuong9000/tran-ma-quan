# P45 · Phòng tuyến 3D

[Mở trại mẫu trên máy](http://127.0.0.1:5173/?preview=defenses) · [Xem video](fortifications.webm) · [Hai concept đã duyệt](../../assets/concepts/p45-phong-tuyen/README.md)

## Thử nhanh

Chạy `npm.cmd run dev -- --host 127.0.0.1`. Mở đường dẫn trại mẫu trên cổng của Vite. Cảnh này chỉ có ở bản phát triển, với Tháp Linh Tiễn I, Trận Hộ Thành I, 2 lệnh xây và 84 Ma Hồn. Các thao tác trong trại mẫu không ghi vào bản lưu chiến dịch.

Trong chiến dịch, mở **Xây dựng** ở trại sau đợt 3, 6 hoặc 9. Chạm dấu cộng hoặc nhấn **1–4** theo thứ tự từ trái sang phải. Chọn tháp hoặc trụ, xem trước, sau đó xác nhận. Mỗi bệ giữ riêng loại, bậc và hệ. Nút dưới mô hình đổi qua lại giữa bậc hiện tại và bậc kế tiếp. Chọn **Đổi hệ** để xem và mở các hệ bằng Ma Hồn. **Esc** trở về toàn cảnh, nhấn thêm lần nữa để ra trại.

| Cảnh | Máy tính | Cảm ứng giả lập |
| --- | --- | --- |
| Hải Long Quan | [Toàn cảnh](desktop-overview.jpg) | [Toàn cảnh](mobile-overview.jpg) |
| Tháp Linh Tiễn | [Nâng bậc](desktop-upgrade.jpg) | [Nâng bậc](mobile-upgrade.jpg) |
| Trận Hộ Thành | [Trụ và khiên](desktop-ward.jpg) | [Trụ và khiên](mobile-ward.jpg) |
| Pháp thuật | [Lôi Điện](desktop-magic.jpg) | [Giao diện tiếng Anh](mobile-english.jpg) |
| Màn hình nhỏ | [Ngang 568 × 320](mobile-compact-magic.jpg) | [Dọc 390 × 844](mobile-portrait-upgrade.jpg) |
| Sơn Môn | [Đường núi](desktop-mountain.jpg) | [Đường núi](mobile-mountain.jpg) |
| U Minh Cốc | [Thung lũng](desktop-grove.jpg) | [Thung lũng](mobile-grove.jpg) |
| Thiên Tiên Đài | [Mây](desktop-heaven.jpg) | [Mây](mobile-heaven.jpg) |
| Ma Vực | [Dung nham](desktop-abyss.jpg) | [Dung nham](mobile-abyss.jpg) |
| Đợt 10 | [Trái](combat-coast-desktop-80.jpg) · [Thẳng](combat-coast-desktop-0.jpg) · [Phải](combat-coast-desktop--80.jpg) | [Trái](combat-coast-mobile-80.jpg) · [Thẳng](combat-coast-mobile-0.jpg) · [Phải](combat-coast-mobile--80.jpg) |

## Quy tắc và tương thích

- Cộng 2 lệnh vào mỗi trại. Lệnh chưa dùng được giữ lại. Một lần xây hoặc nâng tốn 1 lệnh. Tối đa 6 lệnh và mỗi bệ tối đa bậc III.
- Các tháp ưu tiên địch ở cánh mình rồi hỗ trợ cánh kia. Nhiều tháp bắn được nhiều mục tiêu cùng lúc. Một mục tiêu chỉ nhận một phát trực tiếp của tháp trong mỗi chu kỳ 2 giây. Sát thương lan, cung thủ cơ bản và kỹ năng được tính riêng.
- Lần mở hệ đầu tiên dùng Ma Hồn. Các bệ khác cùng loại có thể dùng lại miễn phí. Xem trước không đổi trang bị. Giữ 4 hệ tháp và 3 trận pháp. Các trụ cùng hệ cộng tối đa 3 bậc. Liên Hoa và Kiếm Trận có thể hoạt động đồng thời.
- Khi đọc trại P44, giữ nguyên bậc và hệ, chuyển tháp sang bệ ngoài trái và trụ sang bệ ngoài phải. Lệnh còn lại bằng tổng lệnh theo luật mới trừ các bậc đã mua. Kiểm tra mã hệ đã mở, tổng chi phí và giới hạn từng bệ khi tải. Chưa kiểm thử hạ phiên bản từ bản lưu mới về game P44.
- Công trình được dựng trực tiếp bằng Three.js. Tái sử dụng vọng lâu, lính gác, kiến trúc, vải cờ, thuyền và vật liệu đá của game. Cảnh trong trại có chi tiết mái ngói cao hơn khi chiến đấu. Ở thiết lập thấp, trụ trận pháp trong trận được rút gọn.

## Kiểm tra

- `npm.cmd test -- --maxWorkers=2` đạt 720 kiểm thử trong 77 tệp. `npm.cmd run build` và `node ops/check-release.mjs` đạt, kiểm tra 66 tệp phát hành.
- `node p45-qa.mjs` kiểm tra [32 trạng thái](qa.json) qua giao diện và ghi [trại mẫu](camp.json). `node p45-qa.mjs --release` dùng trại này trong IndexedDB của trình duyệt thử mới, kiểm tra [20 trạng thái bản đóng gói](release.json). Thử chuột, phím số, chạm, chuyển ngôn ngữ từ trang chủ, nâng cấp, dùng chung hệ đã mua, tải lại rồi vào đợt 7. Màn hình mẫu 1440 × 810, 844 × 390, 568 × 320 và 390 × 844.
- `node p45-battle-qa.mjs` thử [30 góc nhìn](battle.json) với bốn bệ đã xây ở năm vùng. Hai góc bên và góc nhìn thẳng được kiểm tra riêng. `node p45-tour.mjs` ghi video trại mẫu và so sánh khung hình khi giảm chuyển động.
- [Sáu khung WebGL](frames.json) được đo theo [danh sách cảnh](manifest.json) của công cụ kiểm tra canvas. Dùng Chrome cài sẵn vì thiếu bản Chromium của Playwright. Trên máy tính, số lượt vẽ và tam giác lần lượt là 46 / 153.166 ở toàn cảnh, 33 / 136.926 ở cận cảnh, 89 / 184.483 ở cánh trái trong trận. Trên thiết bị giả lập tương ứng là 46 / 153.166, 21 / 109.438, 55 / 141.438. Cả sáu nằm trong giới hạn của công cụ. Đây là số đo từng khung, chưa có số FPS trên điện thoại thật.
- Mô phỏng riêng 10 chiến dịch với một hạt giống 45 ở hai độ khó trên năm vùng đã tới đợt 10 và hoàn thành chỉ tiêu. Kết quả chưa đủ đánh giá cân bằng dài hạn cho mọi tổ hợp công trình.

### Đánh giá hình ảnh nội bộ

So với [giao diện cũ](../p25/qa/desktop-construction.png) và [góc chiến đấu trước đây](../p42/desktop-coast-left.jpg), theo thang 0–3 của bộ hướng dẫn đồ họa. Đây là nhận định thiết kế dựa trên các ảnh và video bên trên.

| Tiêu chí | Trước | P45 | Quan sát |
| --- | ---: | ---: | --- |
| Phong cách | 2 | 3 | Mái ngói, vân đá, cờ rồng, viền đồng và nút sơn son thống nhất |
| Công trình chính | 1 | 2,5 | Hai tầng mái, đèn và cơ cấu nỏ đổi theo bậc |
| Kẻ địch và làn bắn | 2 | 2 | Tầm nhìn thẳng trống, ưu tiên mục tiêu theo cánh |
| Tương tác | 1 | 2,5 | Bệ trống, công trình, hệ đang dùng, giá và trạng thái hết lệnh rõ ràng |
| Môi trường | 1 | 2,5 | Năm cảnh quan, cầu, cổng, tường, lính gác, thuyền ngoài khơi |
| Chất liệu | 1 | 2,5 | Vân đá, gỗ, ngói men, kim loại, tinh thể cắt mặt |
| Ánh sáng | 1 | 2 | Bóng cổng và công trình, đèn lồng, màu riêng từng vùng |
| Chuyển động | 1 | 2 | Chuyển góc, lắp mái, nạp nỏ, cờ bay, tinh thể và khiên |
| Giao diện | 2 | 2,5 | Chọn vị trí trực tiếp, bảng chỉ số co gọn theo chiều cao |
| Kiểm chứng hiệu năng | 1 | 2 | Có số đo khung và kiểm tra trình duyệt, chưa đo thiết bị cầm tay thật |
