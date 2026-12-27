# Trấn Ma Quan · P21

[Chơi có lưu](http://127.0.0.1:5190/) · [Thử U Minh Cốc](http://127.0.0.1:5190/?pass=u-minh-coc) · [Thiết kế](design.md) · [Phim Thiên Hỏa](motion/phoenix.webm)

## P21.1 · Quân địch và trùm

![Thiên Hỏa Phượng ở đợt cuối](regions/desktop-heaven-boss.png)

| Vùng | Chi tiết nhận biết |
| --- | --- |
| [Sơn Môn](mountain/desktop-king.png) | Đầu thú trên xe phá thành có ria đồng, Ngưu Ma có ngà |
| [Hải Long Quan](regions/desktop-coast-boss.png) | Hải Long Vương có miện ngọc và vảy má. Bộ binh có giáp mặt, khiên nạm ngọc |
| [U Minh Cốc](regions/desktop-grove-boss.png) | Vân gỗ, quả độc và lõi ngọc của Mộc Yêu Vương |
| [Thiên Tiên Đài](regions/desktop-heaven-boss.png) | Lông đầu cánh chuyển động trễ hơn vai, xòe khi báo đòn |
| [Ma Vực](regions/desktop-abyss-boss.png) | Giáp vai đầu sư tử của Ma Đế giật theo đòn đánh |

Mắt đá được dựng bằng hình học dùng chung. Điểm yếu vàng giữ mô hình riêng. [Kiểm thử năm trùm](../../src/p21ModelRelief.test.ts) kiểm tra thứ tự giao điểm của tia ngắm và việc dùng lại dữ liệu hình học.

## P21.2 · Bốn phép

[Sen băng](motion/desktop-frost-coast.png) · [Bùa sét](motion/desktop-storm-abyss.png) · [Cánh phượng](motion/desktop-fire-coast.png) · [Mưa kiếm](motion/desktop-rain-abyss.png)

Các cánh, dải lụa và tua kiếm dùng lưới 3D uốn theo thời gian. [Một nhóm hình học](../../src/p21SpellFx.ts) cho mỗi phép đang hoạt động, thêm một lượt vẽ mỗi phép. Dùng lại bộ ảnh hiệu ứng PixelFX của game. Số cánh sen giảm từ 16 xuống 8, lông phượng từ 24 xuống 14 và tua kiếm từ 48 xuống 24 ở cấu hình thấp. Giữ nguyên nhịp sát thương và hồi chiêu.

## P21.3 · Tử trận và tàn tích

![Sau khi Thiên Hỏa đánh vào hàng quân trước](motion/desktop-fire-grove.png)

[Chuyển động ngã](../../src/actors.ts) giữ tư thế lúc trúng đòn ngay cả khi game dùng lại đối tượng địch. Quân thường ngã trong 0,88 giây, quân nặng trong 1,38 giây, quân bay nghiêng rồi rơi. Tối đa 12 mô hình ngã cùng lúc trong nhóm được vẽ chung. [Mảnh giáp và vũ khí](../../src/relics.ts) nảy và lắng xuống, thưa dần sau 11 giây, hết sau 14 giây. Giới hạn 24 vị trí hoặc 12 ở cấu hình thấp. Chế độ giảm chuyển động bỏ qua lớp này.

Các mảnh vỡ trong trận không tham gia tính trúng đạn. [Cảnh hậu chiến](regions/grove.webm) dựng lại khiên vỡ, dây xích và cờ đổ theo dấu trận đánh. Phim giữ thời lượng 8 giây và cho phép bỏ qua sau 3 giây.

## P21.4 · Hiệu năng

[Trước](profile-before/results.json) · [Sau](profile-after/results.json) · [Mã đo](../../p19-profile.mjs)

Trên cùng máy tính NVIDIA Quadro 2000, Chrome chạy bản web từ giây 15,5 đến 19,7 của đợt 1 U Minh Cốc. Mỗi lần thu 252 khung hình. Các cột lượt vẽ, tam giác, bộ đệm dùng mức cao nhất. FPS là trung bình.

| Chế độ | Lượt vẽ | Tam giác | Bộ đệm WebGL | FPS |
| --- | ---: | ---: | ---: | ---: |
| Máy tính 1280 × 720 | 103 → 39 | 261.909 → 263.813 | 404 → 408 | 60 → 60 |
| Cảm ứng giả lập 844 × 390 | 88 → 24 | 261.894 → 263.798 | 402 → 406 | 60 → 60 |

Phân vị 95 thời gian khung hình là 16,8 ms. Chế độ thấp vẽ vào bộ đệm 548 × 253. Mức giảm lượt vẽ không trực tiếp cho biết khả năng tăng FPS trên điện thoại. Hình học chi tiết hơn làm tăng nhẹ lượng tam giác. Thiết lập cánh đối xứng tách các mặt có chiều ngược nhau khi vẽ theo nhóm. Các mô hình sống tiếp tục dùng khớp riêng cho tia ngắm. Game dùng tập mã quân đang hoạt động để loại mô hình cũ sau mỗi khung hình.

## P21.5 · Kinh tế và độ khó

[Mô phỏng trước](before.json) · [Mô phỏng sau](after.json) · [Quy tắc](../../src/balance.json) · [Cách chơi thử](../../src/p19Balance.test.ts)

Kịch bản ưu tiên ấn và trùm trong tầm, chủ động trượt mỗi phát thứ tư. Tại từng trại, lần lượt nhận thẻ, rèn pháo, nâng tường, nâng cấp và sửa thành trong giới hạn tiền kiếm được. Thu nhập là lượng kiếm từ trại trước. Tiền dư tính sau khi mua ở trại 9. Hai cột cuối thể hiện kết quả với cùng cách chơi.

| Vùng | Thu nhập trại đầu P20 → P21 | Thu nhập tiếp ở trại 6 / 9 | Tiền dư P20 → P21 | Máu khi thắng P20 → P21 |
| --- | ---: | ---: | ---: | ---: |
| Sơn Môn | 372 → 582 | 884 / 1.074 | 78 → 180 | 250 → 978 |
| Hải Long Quan | 586 → 601 | 904 / 1.154 | 454 → 499 | 774 → 774 |
| U Minh Cốc | 894 → 637 | 837 / 1.238 | 2.016 → 852 | 1.355 → 1.342 |
| Thiên Tiên Đài | 768 → 520 | 880 / 1.309 | 2.207 → 649 | 1.291 → 1.204 |
| Ma Vực | 987 → 597 | 889 / 1.288 | 2.773 → 814 | 1.382 → 1.353 |

Ở chiến dịch 10 đợt, Sơn Môn nhận 110, Hải Long Quan nhận 45 và ba vùng còn lại nhận 40 Kim Nguyên khi qua đợt. Tiền hạ quân và thưởng liên trảm của U Minh Cốc, Thiên Tiên Đài và Ma Vực lần lượt tính theo 68%, 62% và 55% rồi làm tròn từng khoản. Giữ giá rèn, giá sửa thành, Linh Thạch, chỉ tiêu và định dạng mốc lưu. Mức tiền cũ đã lưu không bị đổi.

Tăng khoảng cách giữa hai lần đánh của Ma Trảo lên 5,4 giây, tăng nhẹ sức công thành ở U Minh Cốc và Ma Vực, tăng tốc độ tiếp viện ở Thiên Tiên Đài. Với thành 1.000 máu và không chống trả, đợt cuối gây thất thủ sau 39–55 giây tùy vùng. Cần người chơi tự ngắm đánh giá thêm độ khó, nhất là ở Sơn Môn.

## P21.6 · Bản web và kiểm thử

Mã game `c7845da8e27bfb3143235799d768cb553f667616` đã đạt 395 kiểm thử trong 46 tệp. Trích các thư mục game của workflow từ Git, dựng riêng trên Windows với thư viện đã cài, chạy lại toàn bộ kiểm thử và so sánh 48 tệp với bản đã đo. Tất cả khớp từng byte. Tách mã dựng bề mặt và phép thành một gói chung, giữ JavaScript chính ở 492,59 kB. Bộ [kiểm tra phát hành](../../ops/check-release.mjs) không phát hiện công cụ điều khiển thử trận trong bản web.

Gói trên máy làm việc là `artifacts/p21/tran-ma-quan-P21.zip`, gồm 48 tệp web và `game2-version.txt`. Đã kiểm tra CRC và nội dung từng tệp. Giải nén và phục vụ thư mục chứa `index.html` ở gốc máy chủ HTTP. Mã SHA-256 của gói là `87c890dc2e8f2f967e6213dde06d5f92b3b41225613ce84f2d8eb9f8ee37f643`.

### Phạm vi đã kiểm tra

- [Sơn Môn](mountain/qa.json) và [bốn vùng còn lại](regions/qa.json) dùng chức năng tăng tốc đòn đánh của bản phát triển để kiểm tra hai điều kiện thắng. Trên máy tính, hạ trùm. Trên cảm ứng giả lập, diệt đủ quân và bỏ qua phim khi nút mở khóa.
- [Hải Long Quan](landing/qa.json) có thêm ba lượt bắn qua điều khiển của game với mục tiêu tự chọn và đồng hồ mô phỏng. Hai lượt thắng qua ba trại và một lượt thua với tốc độ bắn chậm rồi thử lại.
- [Khôi phục](recovery/qa.json) sau khi ngắt WebGL tại Hải Long Quan. Trở về trại 3 với nâng cấp thành cấp 1 và vũ khí bậc 2, tiếp tục đợt 4. Có thử xoay màn hình, kéo tâm ngắm cùng lúc giữ Bắn và giả lập ẩn trang.
- [Phép và tàn tích](motion/qa.json) dùng bàn phím và chạm. Ảnh chụp theo mốc mô phỏng để so đúng hiệu ứng. Phim Thiên Hỏa ghi trực tiếp lớp WebGL khi đang chơi, không có âm thanh. [Đối chiếu cảnh trùm](report.json) và [phát lại các video](playback.json).

### Chưa kiểm tra trên điện thoại thật

Máy chạy thử chưa nhận diện điện thoại Android hoặc iOS. Kết quả cảm ứng trong báo cáo dùng Chrome trên Windows. Trước khi phát hành, cần kiểm tra trên Chrome Android và Safari iOS.

1. Mở game từ máy chủ HTTP với hồ sơ thử riêng. Chọn Hải Long Quan từ bản đồ, ngắm và giữ Bắn bằng hai ngón. Xoay máy khi đang giữ. Kiểm tra đạn ngừng giảm, nút phép không chạm vùng khuyết màn hình.
2. Sang ứng dụng khác ở đợt 4 rồi quay lại, tiếp tục và kiểm tra không tự bắn. Tải lại để đối chiếu trại 3 và các nâng cấp.
3. Chơi qua đợt cuối Sơn Môn và Ma Vực. Đo thời gian khung hình trong đợt đông, theo dõi bộ nhớ và nhiệt độ qua ba trận. Thử giảm chuyển động và bỏ qua phim sau giây thứ 3.

### Cách tái kiểm tra

Cài đặt bằng `npm ci` khi cần. Dựng bản web trước, rồi chạy `npm run dev -- --host 127.0.0.1 --port 5190 --strictPort` ở cửa sổ riêng. Tránh thay đổi mã hoặc trích dự án con trong lúc chạy thử để Vite không tải lại trang giữa trận. Chạy từng lệnh với Chrome đã cài. Lệnh đo hiệu năng cần cổng 4196 trống và nên chạy riêng. Tùy chọn `--baseline` của kịch bản đo dành cho bản dựng P20.

```sh
npm test -- --maxWorkers=2
npm run build
node ops/check-release.mjs
node p19-profile.mjs --p21
node p20-recovery.mjs --p21
node regions-qa.mjs --p21
node pass-qa.mjs --p21
node beach-playtest.mjs --p21
node p21-motion.mjs
node p19-playback.mjs --p21
node p21-report.mjs
```

![Các phép trong trận](spells.jpg)
![Các trùm và di vật tại U Minh Cốc](battles.jpg)
