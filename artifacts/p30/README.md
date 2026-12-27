# P30 · Quân địch

[Xem ảnh và video](index.html) · [Thú cưỡi và Ngưu Ma](beasts/poses.png) · [Năm trùm](bosses/poses.png) · [Sơn Môn khi giao chiến](motion/weapons.webm)

Phát triển từ P29 `f879eb7`. Mở `index.html` trong thư mục này hoặc chạy `npm.cmd run dev -- --host 127.0.0.1 --port 5190` và vào [trang xem thử](http://127.0.0.1:5190/artifacts/p30/). Chọn nhóm, cấu hình rồi dùng hai mũi tên để chuyển cảnh. Màn hình thử nghiệm được tách khỏi bản game phát hành.

## Các thay đổi

| Mục | Hình ảnh và chuyển động trong trận |
|---|---|
| P30.1 | [Ma Trảo](field/desktop-crawler.png) có giáp vai xếp lớp, viền sừng, giáp cẳng trước, nanh và cơ đùi. Lính đổ bộ có giáp má, cổ và khóa ngực. Hoa văn vảy dùng lại kênh alpha của kết cấu vật liệu. Lông và da đá dùng độ nhám riêng. |
| P30.2 | Ma Trảo ghì vai, vồ lệch một vuốt và đổi nhịp chân theo từng con. Lính nhảy khỏi thuyền co chân trước, duỗi chân sau và hạ hông khi chạm nước. Cung thủ giữ đường ngắm lúc giương cung. |
| P30.3 | [Tên trúng đích](field/desktop-recoil.png) kích hoạt hiệu ứng PixelFX sẵn có và độ giật theo tỷ lệ máu bị mất. Đòn mạnh gây chao đảo, ba vệt vàng tách khỏi mục tiêu rồi tắt trong 0,49 giây. Pháo hất tung theo quỹ đạo của game. Phản ứng choáng là chuyển động hình ảnh, không cộng thời gian khống chế. |
| P30.4 | [Ngã](field/desktop-collapse.png) → [nằm lại](field/desktop-settled.png). Quân trên bộ đủ gần được giữ tối đa 9 giây, 6 thân giáp đã nằm xuống, hoặc 4 giây và 2 thân giáp ở cấu hình thấp. Không nhận đạn sau khi chết. Ma Trảo dùng lớp xác riêng ở Sơn Môn. Thuyền, rồng và quân bay giữ hiệu ứng chìm hoặc rơi riêng. |
| P30.5 | [Lang Kỵ](field/desktop-wolf.png), Ma Thú Kỵ và Ma Kỵ Binh điều chỉnh chân trụ, hàm, cổ, yên và độ nghiêng kỵ sĩ. [Ngưu Ma](field/desktop-bull_demon.png) chuyển trọng lượng từ chân trụ qua vai, khuỷu tay tới chùy. |
| P30.6 | Thiết Giáp Vương mở ngàm hai má, Hải Long Vương xòe mang, Mộc Yêu Vương hạ chùm hoa, Thiên Hỏa Phượng tỏa lông đuôi và Ma Đế mở giáp cánh. Từng cặp dùng chung hình học và không tham gia phép thử trúng đòn. |
| P30.7 | Ba mức chi tiết cho Ma Trảo. Bộ phận cứng của quân ở xa dùng lưới rút gọn với hai ngưỡng chuyển 40 và 48 pixel. Lính nhỏ hơn 29 pixel dùng mẫu nhẹ đến lúc vào thế tấn công. Vẫn dùng mô hình đầy đủ để xét trúng đạn. Giải phóng bộ đệm của vùng vừa rời. |

## Kiểm tra lại

Chạy các lệnh từ thư mục dự án. Các bài thử trình duyệt dùng Chrome trong hồ sơ độc lập, ở 1280 × 720 và cảm ứng giả lập 844 × 390. Cần máy chủ phát triển ở cổng 5190 cho các bài thử trong trận.

| Lệnh | Kết quả |
|---|---|
| `npm.cmd test -- --maxWorkers=2` | 531 bài đạt trong 60 tệp. Thử riêng 500 Ma Trảo ở xa dùng hai lệnh vẽ và 55.000 tam giác, chưa tính nền và HUD. |
| `node p30-qa.mjs` | [26 cảnh](field/qa.json) có hai cấu hình, năm trùm, cận chiến, ngắm và bắn bằng thao tác chuột hoặc chạm, thân giáp và giảm chuyển động. |
| `node p29-qa.mjs --p30` | [16 ảnh cùng thời điểm với P29](paired/qa.json), giữ nguyên số quân. |
| `node p29-inspect.mjs --p30` | [4 mẫu canvas](inspection/manifest.json) ở Sơn Môn và Hải Long Quan. Cần công cụ threejs-qa-release cục bộ. |
| `node p29-motion.mjs --p30` | [14 cảnh và kiểm tra phát lại](motion/qa.json), [9 khung hình video](motion/frames.jpg). Ghi 5 phát bắn trên canvas đang chạy, phim 6,13 giây. |
| `node pass-qa.mjs --p30` và `node regions-qa.mjs --p30` | [Sơn Môn](mountain/qa.json) và [bốn vùng còn lại](regions/qa.json) qua 10 lượt có tăng tốc sát thương, cả hai cách thắng, trại, lưu, chơi lại và phim hậu chiến. |
| `node beach-playtest.mjs --p30` | [Ba lượt Hải Long Quan](landing/qa.json) dùng thuật toán ngắm bắn. Hai lượt thắng với 176 và 182 mạng. Lượt phản ứng chậm thua ở đợt 9 và thử lại được. |
| `npm.cmd run build`, `node ops/check-release.mjs`, `node p22-production.mjs --p30` | Kiểm tra 52 tệp. [Hai cấu hình bản dựng](production/results.json) vào trận từ bản đồ, ghép Băng Lôi và ra lệnh Tiến công. Các công cụ thử nghiệm đều tắt. |

Hai bảng ảnh tư thế dùng các lệnh `node artifacts/p30/beasts/poses.mjs` và `node artifacts/p30/bosses/poses.mjs`. [Số liệu và đánh giá hình ảnh](../final-evidence.md). Chưa đo FPS liên tục hay kiểm tra trên điện thoại thật. Bản P30 chưa phát hành lên web.
