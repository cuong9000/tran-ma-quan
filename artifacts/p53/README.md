# P53 · Thế giới nội thành 3D

[Xem video và 14 ảnh](index.html) · [Chơi từ nền móng](http://127.0.0.1:5186/?preview=city) · [Xem thành bậc III](http://127.0.0.1:5186/?preview=city&built=1)

## Khám phá trong trại

Mở **Thành & Phép** sau khi hoàn thành một đợt. Chạm vào một công trình, tường thành hoặc một trong bốn bệ để chuyển góc nhìn. Nội thành và Phòng tuyến sử dụng chung cảnh 3D và dữ liệu công trình. Chỉ mua hoặc nâng bậc mới dùng tài nguyên. Các quy tắc chiến đấu, giá và định dạng lưu được giữ nguyên.

| Lối vào | Thao tác |
| --- | --- |
| Tường thành, Tu bổ, Linh lực, Pháp lực, Hồi chiêu | Phím 1 đến 5 theo thứ tự, hoặc chạm để xem trước và mua. |
| Điện thần thú | Phím 6 từ toàn cảnh. Xem năm thần thú, kỹ năng và tuyệt kỹ sinh tồn miễn phí. Triệu hồi trong trận. |
| Tường thành → Phòng tuyến | Phím 7 hoặc chạm một bệ cụ thể để xây, nâng bậc hoặc đổi hệ. |
| Tiệm rèn → Lò rèn | Phím 8 để xem hoặc tiến hóa vũ khí. |
| Quay lại | Esc lùi một màn. Lò rèn và Phòng tuyến trở về Nội thành khi đi từ đây. |

Bốn khu đất bắt đầu từ nền móng. Giàn dựng và dầm ngang xuất hiện trong lúc xây. Khi nâng cấp, công trình cũ được thay từng phần từ dưới lên. Thợ rèn xuất hiện sau khi có lò, hai tay theo cán búa. Ba lính tuần tra và ba cư dân di chuyển trên đường trong thành. Chế độ giảm chuyển động đặt camera và mô hình trực tiếp vào trạng thái tĩnh.

## Năm quan

| Quan | Cảnh và liên kết chơi thử |
| --- | --- |
| [Hải Long Quan](build-rank-iii.jpg) | [Biển, thuyền buồm và lầu ven vách đá](http://127.0.0.1:5186/?preview=city&built=1&pass=hai-long-quan) |
| [Sơn Môn](compact-city.jpg) | [Kiếm đá và tán lá đỏ](http://127.0.0.1:5186/?preview=city&built=1&pass=son-mon) |
| [U Minh Cốc](tablet-city.jpg) | [Rừng xanh và ấn ngọc](http://127.0.0.1:5186/?preview=city&built=1&pass=u-minh-coc) |
| [Thiên Tiên Đài](desktop-city.jpg) | [Đảo nổi và hoa đào](http://127.0.0.1:5186/?preview=city&built=1&pass=thien-tien-dai) |
| [Ma Vực](portrait-city.jpg) | [Nham thạch, cột đá và lửa](http://127.0.0.1:5186/?preview=city&built=1&pass=ma-vuc) |

Các liên kết dùng máy chủ phát triển từ lệnh `npm run dev -- --host 127.0.0.1 --port 5186`. Cảnh mẫu có 3.000 Kim Nguyên và bốn lệnh xây. Tham số `built=1` dùng trước 2.100 Kim Nguyên và bốn lệnh xây. Cảnh mẫu không ghi vào dữ liệu chiến dịch trên đĩa.

## Kết quả kiểm tra

- `npm test` đạt 837/837 kiểm thử trong 92 tệp. `npm run build` và `node ops/check-release.mjs` đạt. Đã sửa lỗi thứ tự khởi tạo tọa độ bệ ở bản đóng gói và kiểm tra lại bằng cách mở trực tiếp bản build.
- [42 cảnh](checks.json) từ `node p53-qa.mjs` trên Chrome, với chuột, bàn phím, cảm ứng giả lập và VI/EN. Kích thước 1440 × 810, 1024 × 768, 844 × 390, 390 × 844 và 667 × 375. Kiểm tra nút, khung hiển thị, mua liên tiếp, quay về đúng màn và số dư. Cảnh toàn thành Hải Long Quan trên 844 × 390 ghi nhận 149 lượt vẽ, 277.782 tam giác. Đây là số đo tại khung hình lấy mẫu.
- [Sáu lượt trên bản build](release.json) từ `node p53-release.mjs` sau khi đóng gói. Chrome dùng hồ sơ riêng và dữ liệu trại mẫu. Đặt trận pháp ở bệ thứ ba, mua nâng cấp, tải lại, đối chiếu bệ, bậc và số dư rồi vào đợt 7 trên cả năm quan. Hải Long Quan thử thêm giao diện EN mô phỏng cảm ứng, mua cả năm nhánh đến bậc III, tiến hóa vũ khí và quay lại Nội thành. Số dư sau bậc I là 2.560 và sau bậc III là 900 Kim Nguyên, trước khi tiến hóa vũ khí.
- [Video không âm thanh](noi-thanh.webm) và [các mốc mua](motion.json) từ `node p53-motion.mjs`. Xây Tụ Linh Tháp, nâng Tiệm rèn đến bậc III, đặt tháp tên và xem kỹ năng Thanh Long. Số dư sau bốn giao dịch lần lượt là 2.920, 2.860, 2.760 và 2.620 Kim Nguyên. Đã mở đủ 14 ảnh và phát video 1152 × 648 dài 31,52 giây trên Chrome.

Chrome chạy trên máy tính. Chưa đo tốc độ khung hình, nhiệt độ hay mức tiêu thụ pin trên điện thoại thật. Chưa đưa P53 lên hosting.
