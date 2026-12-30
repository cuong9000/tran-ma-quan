# P48 · Đài giữa và hỏa lực hai cánh

[Xem đài giữa](desktop-stairs.jpg) · [So sánh trại và hai cánh](comparison.jpg) · [Bốn tháp khai hỏa](tower-fire.webp) · [Sáu phi kiếm](ward-fire.webp) · [Kiếm Trận cấp III](rank3.jpg)

## Chơi tại máy

Chạy `npm.cmd run dev -- --host 127.0.0.1 --port 5173` trong thư mục dự án.

- [Hải Long Quan](http://127.0.0.1:5173/?preview=flanks) mở ở cánh trái. Cúi xuống nhẹ để thấy bậc đá. [Cánh phải](http://127.0.0.1:5173/?preview=flanks-right) có Kiếm Trận và Hỏa Diệm.
- [Bốn tháp ở Sơn Môn](http://127.0.0.1:5173/?preview=volleys) có Linh Tiễn và Lôi Điện bên trái, Băng Phong và Hỏa Diệm bên phải. Xoay bằng chuột hoặc vuốt vùng chiến trường. Tháp khai hỏa khi có địch trong tầm.
- [Kiếm Trận ở Sơn Môn](http://127.0.0.1:5173/?pass=son-mon&preview=flanks-right) có đợt phóng tiếp theo sau 14 giây. Quay nhẹ về hướng địch để theo dõi đường bay. Các đường dẫn mẫu chỉ có trong bản phát triển.

## Thay đổi trong trận

Đài giữa cao hơn mặt tường hai cánh. Hai cầu thang đối xứng dẫn tới bốn bệ bát giác cùng mẫu với Xây dựng. Hai cánh xoay chéo để khi người chơi quay ngang, bệ trong không che bệ ngoài. Góc nhìn thẳng vẫn dành cho chiến trường. Mặt đài được đặt dưới tầm mắt hiện có, giữ nguyên đường ngắm và góc nhìn thứ nhất.

- Linh Tiễn phóng tên đầu ngọc, bậc II có hai đường tên tách biệt. Lôi Điện nối điểm phóng và mục tiêu bằng dải sét phân nhánh.
- Hỏa Diệm phóng hỏa cầu có đuôi lửa. Băng Phong phóng khối băng đa diện có mảnh vụn. Mỗi tháp có ánh lóe khi bắn, vòng sáng tại chân và hiệu ứng va chạm riêng.
- Kiếm Trận phóng tối đa sáu kiếm theo từng cặp, hướng tới các điểm trúng đòn được ghi lại khi trận pháp kích hoạt. Nhiều bệ kiếm chia nhau cùng danh sách mục tiêu. Hộ Thành phát sáng khi khiên nạp lại, Liên Hoa có hạt sáng đi lên theo nhịp hồi máu.
- Chế độ giảm chuyển động giữ hình dạng đạn và bỏ bớt chớp, vệt, hạt. Giữ nguyên sát thương, tầm, thời gian hồi và dữ liệu lưu. Sát thương Kiếm Trận vẫn tính khi kích hoạt, hoạt ảnh đi sau nhịp đó.

## Kiểm tra ngày 30/12/2026

- `npm.cmd test` đạt 766/766 trong 81 tệp. Có kiểm tra khoảng cách hai ray, hướng đạn theo mục tiêu di chuyển, góc nhìn, độ cao bậc đá, tải lại tường, hồi máu, hồi khiên và giảm chuyển động.
- `npm.cmd run build` và `node ops/check-release.mjs` đạt. Đã kiểm tra 69 tệp trong bản đóng gói cục bộ.
- `node p48-qa.mjs` kiểm tra [32 cảnh](qa.json) gồm hai màn Xây dựng cùng 30 góc chiến đấu trên 5 bản đồ ở 1440×810 và 844×390. [Cầu thang trên màn hình nhỏ](mobile-stairs.jpg).
- `node p48-inputs.mjs` thử [xoay bằng chuột và vuốt](inputs.json) khi trận đang chạy. `node p48-volleys.mjs` chụp [83 bước mô phỏng](casts.json) tại Sơn Môn. Hai góc của cùng một thời điểm được ghép trên dưới trong ảnh động bốn tháp. Cả hai ảnh động phát chậm để xem từng đường đạn.
- `node p47-release.mjs --flanks` chạy [13 cảnh trên bản đóng gói](release.json) với hồ sơ trình duyệt riêng. Tải trại P45, nâng lên Liên Hoa III, tải lại, chuyển sang tiếng Anh, đổi thành Kiếm Trận III và qua đợt 7. [Ảnh trên điện thoại giả lập](mobile-rank3.jpg).
- Sau khi chụp, `python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p48/manifest.json` xác nhận 11 mục. Thư mục kiểm tra trung gian `checks/` được tạo tại máy khi chạy lại các lệnh.

| Mẫu chiến đấu | Lượt vẽ tối đa | Tam giác tối đa | Texture tối đa | Geometry tối đa |
| --- | ---: | ---: | ---: | ---: |
| 5 bản đồ, máy tính | 115 | 331.163 | 44 | 230 |
| 5 bản đồ, điện thoại giả lập | 98 | 191.176 | 28 | 225 |
| Ghi hình khai hỏa, Sơn Môn | 119 | 272.917 | 27 | 124 |

Các cột ghi mức lớn nhất riêng của từng chỉ số qua các ảnh chụp. Khi lần lượt nạp năm bản đồ trong cùng phiên, số geometry trên thiết bị giả lập đạt 225, cao hơn mốc tham khảo 200. Chưa đo FPS, nhiệt độ hay bộ nhớ trên điện thoại thật. Chưa đẩy P48 lên GitHub hoặc hosting.
