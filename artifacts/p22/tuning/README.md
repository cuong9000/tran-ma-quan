# P22.7 · Cân bằng và hiệu năng

[Chơi trên máy](http://127.0.0.1:5190/) · [Cách phối phép và ngắt chiêu](../README.md) · [Phim chiến thắng Sơn Môn](mountain/victory.webm)

![Thiết Giáp Vương giữa hai Ngưu Ma](boss-after/desktop-mountain.png)

## Thay đổi khi chơi

| Vùng | Thay đổi trong chiến dịch |
| --- | --- |
| Sơn Môn | Từ đợt 7, tốc độ tiếp cận của quân nặng giảm từ 10,8 xuống 10 đơn vị/giây. |
| Hải Long Quan | Từ đợt 7, giới hạn lính trên bãi giảm từ 44 xuống 40. Tốc độ cơ sở của thuyền tiếp viện giảm từ 9,5 xuống 8,5. |
| U Minh Cốc | Đợt cuối xen kẽ Ảnh Quỷ, Mộc Quỷ, Huyết Ưng và Độc Hoa. Thời gian giữa các nhóm tăng 35%. Sát thương sương độc của trùm tăng. |
| Thiên Tiên Đài | Vân Hồ còn 69 máu cơ bản. Từ đợt 4, khoảng cách thời gian giữa các nhóm bay giảm 20%. Thêm một Vân Hồ hộ tống Kiếm Trận trong nhóm tiếp viện. |
| Ma Vực | Hắc Vệ mới từ đợt 7 có 86 máu cơ bản. Đợt cuối có cả kỵ thú và Huyết Ưng, đòn Ma Đế mạnh hơn. Phá cả hai Ma Ấn cho thêm 25% sát thương lên Ma Đế đến khi hắn dựng lại ấn. |

Giữ nguyên chỉ tiêu 10 đợt, trại 3/6/9, dữ liệu lưu và hai cách thắng. Màu cờ, vị trí lõi và phím Q/E/F/G giữ nguyên.

## So sánh độ khó

Chạy 20 lượt [trước](balance-before.json) và 20 lượt [sau](balance-after.json). Bot dùng pháo, chọn ưu tiên Ma Ấn rồi trùm, tung Kiếm khi đủ tuyệt kỹ và Hỏa khi đủ linh lực. Lần lượt bỏ qua sát thương của mỗi phát thứ 5, 4, 3 và 2. Bot biết vị trí mọi kẻ địch và mua nâng cấp theo một quy tắc cố định. Kết quả đo áp lực trong mô phỏng, chưa cho biết tỷ lệ thắng của người chơi.

| Vùng | Thời gian cả trận khi trượt 1/4 phát, giây | Thời gian đợt cuối, giây | Máu thành khi thắng |
| --- | ---: | ---: | ---: |
| Sơn Môn | 162,8 → 161,1 | 24,1 → 24,1 | 1.029 → 988 |
| Hải Long Quan | 112,6 → 110,0 | 20,0 → 20,0 | 848 → 882 |
| U Minh Cốc | 157,2 → 161,3 | 13,3 → 17,4 | 1.286 → 1.276 |
| Thiên Tiên Đài | 220,6 → 198,3 | 24,1 → 24,1 | 1.189 → 1.284 |
| Ma Vực | 174,9 → 181,7 | 21,3 → 20,0 | 1.148 → 1.124 |

Ở U Minh Cốc, hai trong bốn lượt sau điều chỉnh thắng nhờ hạ trùm. Trước đó cả bốn kết thúc vì đủ mạng. Ở Ma Vực, cả bốn lượt mô phỏng vẫn đạt chỉ tiêu trước khi Ma Đế chết. Trong lượt cố ý bắn trượt một nửa, thành còn 543 máu ở Ma Vực, giảm từ 1.005. Đây là vùng cần chú ý khi thử với người chơi mới.

## Cảnh trùm cùng đội hình

Để tách chi phí đồ họa khỏi thay đổi đội hình, chạy lại [bộ dựng cũ](boss-before/results.json) và [bộ dựng mới](boss-after/results.json) cùng mã chiến đấu P22.7. Đặt trùm vào pha III và thành còn 49% máu. Giữ nguyên góc nhìn, số quân và chất lượng trong từng cặp. Số lượt vẽ thay đổi khi quân di chuyển, kể cả khi không đổi cài đặt.

| Vùng | Lượt vẽ máy tính | Tam giác máy tính | Lượt vẽ cảm ứng giả lập | Tam giác cảm ứng giả lập |
| --- | ---: | ---: | ---: | ---: |
| [Sơn Môn](boss-after/mobile-mountain.png) | 240 → 156 | 735.503 → 687.631 | 131 → 83 | 323.804 → 288.980 |
| [Hải Long Quan](boss-after/mobile-coast.png) | 193 → 193 | 567.919 → 563.703 | 101 → 98 | 314.714 → 306.174 |
| [U Minh Cốc](boss-after/mobile-grove.png) | 114 → 114 | 442.729 → 433.793 | 68 → 68 | 308.462 → 303.994 |
| [Thiên Tiên Đài](boss-after/mobile-heaven.png) | 158 → 158 | 426.835 → 407.787 | 91 → 91 | 279.457 → 269.933 |
| [Ma Vực](boss-after/mobile-abyss.png) | 173 → 173 | 433.193 → 429.761 | 96 → 96 | 267.162 → 264.901 |

Quân cưỡi thú, xe đá và Ngưu Ma ở Sơn Môn dùng chung nhóm vẽ. Các phần ngoài tầm nhìn vẫn được giữ nếu cần đổ bóng. Giảm số mặt ở chi tiết nhỏ và giảm độ chi tiết của quân bò ở xa. Đường ngắm dùng mô hình có khớp. Bài thử so sánh điểm trúng với hình học hiển thị, kể cả khi đổi đối tượng trong nhóm vẽ.

Trong bản web [trước](profile-before/results.json) và [sau](profile-after/results.json), đo giây 15,5–19,7 của đợt 1 U Minh Cốc trên Chrome với NVIDIA Quadro 2000. Cả hai giữ 60 FPS, trung bình 16,67 ms và phân vị 95 là 16,8 ms. Số tam giác cao nhất giảm từ 265.981 xuống 260.133 ở 1280 × 720 và từ 265.846 xuống 259.998 ở vùng vẽ 548 × 253 của màn hình giả lập 844 × 390. Kết quả này chỉ áp dụng cho cảnh đã đo. Chưa đo tốc độ thực trên Android hoặc iOS.

## Kiểm tra lại

- 423 kiểm thử đạt trong 50 tệp. Bản dựng 48 tệp qua kiểm tra đường dẫn, tài nguyên và loại bỏ công cụ gỡ lỗi.
- [Sơn Môn](mountain/qa.json) và [bốn vùng còn lại](regions/qa.json) qua 10 lượt trong trình duyệt với cơ chế tăng tốc đánh. Mỗi vùng có một lượt hạ trùm và một lượt đủ số mạng. Đã kiểm tra giữ bản lưu cũ và bỏ qua cảnh kết sau 3 giây.
- [Bản web](production/results.json) nhận Băng Lôi qua bàn phím và thao tác chạm giả lập với giảm chuyển động. Sáu danh sách ảnh có tổng cộng 80 cảnh hợp lệ.

Chạy `npm test -- --maxWorkers=2`, `npm run build`, `node ops/check-release.mjs` và `node p22-production.mjs --p227`. Chạy `node p19-profile.mjs --p227` để đo bản web đang nằm trong `dist`. Chỉ thêm `--baseline` khi `dist` là bản dựng 9dab2c8.

Với Vite ở cổng 5190, chạy `node pass-qa.mjs --p227` và `node regions-qa.mjs --p227`. Để tái lập so sánh, chạy `node p227-balance.mjs --baseline` rồi `node p227-balance.mjs`. Làm tương tự với `p227-profile.mjs`. Hai tập lệnh so sánh đọc mã 9dab2c8 từ Git tại máy.
