# Trấn Ma Quan · P22.1–P22.6

[Chơi chiến dịch](http://127.0.0.1:5190/) · [Thử Hải Long Quan](http://127.0.0.1:5190/?pass=hai-long-quan) · [Phim Phượng Vũ](qa/ritual.webm) · [Thiết kế](design.md)

![Hải Long Vương chuẩn bị phóng Song Long Châu khi thành còn 24% máu](qa/desktop-dragon.png)

## P22.1–P22.2 · Chặn hai cánh

Quân tiên phong tách sang hai bên rồi ép vào giữa khi đến gần thành. Lính đao lách sau khi chúng hoặc đồng đội gần đó trúng đạn. Có 0,22 giây báo trước và 3,8 giây hồi né. Hộ vệ tăng giáp khi còn đồng đội cùng cánh. Cả nhóm dùng tối đa chín vị trí đã có trong đợt, giữ nguyên số mạng cần hạ.

Từ đợt 3, tối đa một thủ lĩnh mới được chọn mỗi đợt và chỉ có một người giữ cờ cùng lúc. Tướng được chọn khi còn nguyên máu sẽ có gấp đôi máu. Cờ dựng trong 1,4 giây trước khi tăng giáp cho đồng đội trong bán kính 24 đơn vị. Hiệu lực kéo dài 3 giây trong chu kỳ 9 giây. Hạ hoặc đóng băng tướng để cắt giáp.

| Vùng | Đánh cánh | Hộ vệ | Thủ lĩnh |
| --- | --- | --- | --- |
| Sơn Môn | Liêm Trảo | Giáp Trảo | Xích Giác Vương |
| [Hải Long Quan](qa/mobile-landing.png) | Giao Đao | Hải Giáp | Giao Long Đô Úy |
| [U Minh Cốc](qa/desktop-flanks.png) | Thích Mộc | Thiết Thụ | Lộc Giác Tướng |
| Thiên Tiên Đài | Ảnh Hồ | Ngọc Hồ | Cửu Vĩ Hộ Pháp |
| Ma Vực | Ám Đao | Huyền Giáp | La Sát Thống Lĩnh |

## P22.3 · Ba pha trùm

Pha I giữ đòn đặc trưng từng vùng. Còn 66% máu, trùm chuyển sang pha II và niệm chiêu trong 3,6 giây. Còn 33% máu, trùm vào pha III và niệm nhanh hơn, chỉ trong 3 giây. Trùm đổi kích thước và xòe thêm lớp giáp. Mỗi lần chuyển pha chỉ niệm một lần. Bắn trúng trực tiếp 3 lần ở pha II hoặc 4 lần ở pha III để phá chiêu. Bắn trúng lõi đang sáng tính hai lần. Một combo trúng trùm cũng đủ phá chiêu. Đóng băng tạm dừng đếm ngược.

| Trùm | Tuyệt kỹ | Nếu không bị ngắt ở pha II / III |
| --- | --- | --- |
| [Thiết Giáp Vương](qa/desktop-king.png) | Thiên Thạch | Ném 2 / 3 đá lửa |
| [Hải Long Vương](qa/desktop-dragon.png) | Song Long Châu | Phóng hai hỏa châu, mở rộng góc bắn ở pha III |
| [Mộc Yêu Vương](qa/desktop-forest.png) | Đoạt Sinh | Hút 30 / 42 máu thành và hồi 4% / 5,5% máu tối đa |
| [Thiên Hỏa Phượng](qa/desktop-phoenix.png) | Phượng Vũ | Phóng 5 / 7 phi kiếm |
| [Ma Đế](qa/desktop-emperor.png) | Ma Đế Trấn Hồn | Mất 44 / 62 máu thành, cộng 8 cho mỗi Ma Ấn còn lại |

## P22.4–P22.5 · Tường thành và va chạm

Ở 75% máu, đá xuất hiện vết nứt. Ở 50%, một bên thành vỡ và bắt lửa. Ở 25%, cả hai bên cháy. Khi thất thủ, thêm một hàng đá sụp xuống. Tu bổ phục hồi hình dạng theo máu hiện tại, kể cả khi tải lại từ trại.

[Thiên Hỏa](qa/mobile-impact.png), pháo và Vạn Kiếm có thể hất tung quân bộ còn sống. Độ cao thay đổi theo quỹ đạo parabol với gia tốc 20 đơn vị/giây². Địch ngừng tấn công trong lúc ở trên không. Trùm, máy công thành và quân đang nhảy khỏi thuyền được miễn. Tắt rung hoặc giảm chuyển động trong cài đặt nếu cần.

## P22.6 · Phối phép

Ngắm cùng mục tiêu, để hai phép khác nhau chạm địch cách nhau dưới 4 giây. Thử **Q rồi E** hoặc chạm **Băng rồi Lôi**. [Khi phá chiêu thành công](qa/mobile-counter.png), tên đòn vừa ngắt hiện ngay dưới máu trùm. Các nhịp đốt tiếp theo không kích hoạt lại combo.

| Cặp phép, dùng được theo cả hai thứ tự | Hệ số sát thương phép thứ hai |
| --- | ---: |
| Băng Q + Lôi E | ×1,55 |
| Băng Q + Hỏa F | ×1,65 |
| Băng Q + Kiếm G | ×1,40 |
| Lôi E + Hỏa F | ×1,50 |
| Lôi E + Kiếm G | ×1,45 |
| Hỏa F + Kiếm G | ×1,45 |

Băng dùng đầu tiên chỉ đóng băng. Khi kết thúc combo bằng Băng, sát thương cơ sở là 40 trước hệ số và nâng cấp. Tăng linh lực ở trại hoặc tích đầy tuyệt kỹ để dùng Kiếm miễn phí khi ghép các phép tốn nhiều linh lực.

## Kiểm tra trên máy

- [18 cảnh trên Chrome](qa/qa.json) dùng dữ liệu trận dựng sẵn ở 1280 × 720 và cảm ứng giả lập 844 × 390. Kiểm tra cả năm trùm, tường thành, vai trò đội hình, hất tung và ngắt chiêu bằng đầu vào thật. [Video](qa/ritual.webm) ghi riêng khung hình 3D lúc Phượng Vũ được tung ra.
- [Ba lượt chơi Hải Long Quan](landing/qa.json) đi từ đợt 1 bằng nút điều khiển và đồng hồ mô phỏng. Lượt chuột hạ trùm sau 179 mạng, thành còn 900 máu. Lượt cảm ứng bắn trúng 51/63 phát, hạ trùm sau 194 mạng và còn 794 máu. Cả hai ghé trại 3, 6, 9. Lượt cố ý bắn chậm thua ở đợt 9 và [chơi lại](landing/slow-retry.png) với 1.000 máu và năm thuyền.
- [Kiểm thử bản dựng](production/results.json) mở bản đồ, chọn Hải Long Quan rồi kích hoạt Băng Lôi bằng bàn phím và cảm ứng. Lượt cảm ứng bật giảm chuyển động. Chưa đo trên thiết bị Android hoặc iOS thật.

Để chạy lại, dùng `npm test -- --maxWorkers=2`, `npm run build`, `node ops/check-release.mjs` và `node p22-production.mjs`. Với Vite ở cổng 5190, chạy `node p22-qa.mjs` và `node beach-playtest.mjs --p22`. Các bài thử dùng hồ sơ trình duyệt riêng.
