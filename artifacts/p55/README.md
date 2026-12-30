# P55 · Hệ thống thẻ pháp bảo

[Video và 12 ảnh](index.html) · [Thử hai lượt liên tiếp](http://127.0.0.1:5186/?preview=relics&queue=1) · [Bộ tấn công](http://127.0.0.1:5186/?preview=relics) · [Bộ hỗ trợ](http://127.0.0.1:5186/?preview=relics&set=support)

P54 được bỏ qua theo yêu cầu. P55 giữ nguyên sáu hiệu ứng, thứ tự thẻ, giới hạn bậc, số lượt và định dạng lưu. Phẩm chất đi theo bậc sẽ nhận. Bậc I là Linh phẩm màu ngọc, bậc II là Tiên phẩm màu tím, bậc III là Thần phẩm màu vàng. Không thêm xác suất rút hay chi phí mới.

## Cách chơi

Chạm thẻ hoặc nhấn 1, 2, 3 để chọn. Chọn **Xem thử** hoặc nhấn V để xem minh họa và so sánh chỉ số. Nhấn Esc hoặc Đóng để trở về. **Hấp thụ** dùng một lượt. Khi còn lượt, bộ tiếp theo xuất hiện và nút được khóa ngắn để chống chạm đúp. Trong chiến dịch, có thể giữ lượt đến đợt sau và mở lại bằng U hoặc nút Pháp bảo.

| Pháp bảo | Mô hình và minh họa |
| --- | --- |
| [Vạn Tiễn](desktop-effect-0.jpg) | Cung và ba mũi tên ngọc. Tên tách từ mục tiêu đầu đến các bia phụ. |
| [Lôi Điện](desktop-effect-1.jpg) | Lôi châu tím. Tia sét truyền lần lượt qua các mục tiêu. |
| [Hỏa Tiễn](desktop-effect-2.jpg) | Đầu tên lửa. Bốn nhịp đốt trong hai giây. |
| [Thần Tốc](desktop-effect-3.jpg) | Đồng hồ cát. So sánh thời gian nạp đạn của vũ khí đang dùng. |
| [Liên Kích](desktop-effect-4.jpg) | Luân đao vàng. Xem tốc độ bắn sau khi tăng bậc. |
| [Linh Tuyền](desktop-effect-5.jpg) | Hồ lô xanh. Xem lượng linh lực hồi mỗi giây. |

Các pháp bảo, bệ và chuyển động hấp thụ dùng Three.js trên WebGL canvas của game. Cửa sổ xem thử dùng minh họa SVG và CSS riêng cho từng hiệu ứng, đọc thông số từ trò chơi. Các biểu tượng thu nhỏ trong màn tạm dừng và chuẩn bị được kết xuất từ cùng mô hình. Chế độ giảm chuyển động giữ hình và chỉ số tĩnh.

## Kiểm tra lại trên máy

Chạy `npm run dev -- --host 127.0.0.1 --port 5186` để dùng liên kết chơi thử. Các cảnh mẫu tách khỏi dữ liệu chiến dịch trên đĩa. Trình duyệt thử nghiệm dùng hồ sơ Chrome riêng.

- `npm test -- --maxWorkers=1` đạt 849/849 kiểm thử trong 96 tệp. Đã kiểm tra cả 18 tổ hợp pháp bảo và bậc, số liệu theo vũ khí, giới hạn hình học, chuyển lượt và lưu lại.
- `npm run build` và `node ops/check-release.mjs` đạt trên 73 tệp xuất bản.
- [44 cảnh kiểm tra giao diện](checks.json) từ `node p55-qa.mjs`. Cỡ màn hình 1440 × 810, 1024 × 768, 844 × 390, 390 × 844, 667 × 375 và 568 × 320. Đã thử VI/EN, bàn phím, chuột, cảm ứng giả lập, giảm chuyển động, xem thử, nhận thẻ và quay lại từ Nội thành.
- [Bản đóng gói](release.json) từ `node p55-release.mjs`. Dùng dữ liệu trại mẫu đợt 6 tại Hải Long Quan. Đã tải lại giữa hai lượt và sau khi nhận đủ, kiểm tra bậc và số dư rồi vào đợt 7. Trên màn ngang cảm ứng giả lập đã mở lại lượt chưa dùng giữa trận, tiếp tục cùng đợt và kiểm tra điểm lưu trại vẫn còn nguyên.
- [Video](phap-bao.webm) từ `node p55-motion.mjs`, không thu âm, dài 19,24 giây ở 1152 × 648. Đã kiểm tra bấm đúp ở cả hai lượt, rời màn trong khi đang hấp thụ và quay lại. [Chỉ số tại các khung hình lấy mẫu](motion.json) cao nhất 66 lượt vẽ và 36.968 tam giác. [Khoảnh khắc hấp thụ](flight.jpg).
- `node p55-icons.mjs` kết xuất lại biểu tượng từ các mô hình khi cần. Đã phát video và mở đủ 12 ảnh trong trang tổng hợp bằng Chrome.

Chưa kiểm tra hiệu năng trên điện thoại thật. Chưa đẩy lên GitHub hoặc triển khai lên hosting.
