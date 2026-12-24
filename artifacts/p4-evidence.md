# Trấn Ma Quan · P4 · Hải Long Vương

[Chơi thử đợt 10](http://127.0.0.1:5190/?preview=10) · [Video trận đấu](p4d/p4.webm) · [Chuỗi khung hình](p4d/p4-motion.jpg) · [Kết quả trình duyệt](p4d/p4-qa.json)

## Những thay đổi trong đợt 10

Chọn **Vào trận**. Lượt thử chọn sẵn Cung Thiên Long cấp 1. Bản phát triển dùng bộ nhớ tạm cho cả hai liên kết thử đợt 4 và 10. Trong chiến dịch, người chơi vẫn đến đợt 10 theo tiến trình bình thường, giữ cấp và tài nguyên đã lưu.

- [Thức tỉnh](p4d/desktop-breach.png). Rồng trồi lên trong hơn một giây giữa hai vách sóng. Camera mở rộng trở lại sau 3,1 giây. Người chơi có thể ngắm, bắn và dùng phép ngay.
- [Sóng thần](p4d/desktop-tsunami.png). Cảnh báo xuất hiện trước va chạm 2,5 giây. Trán của Thủy Quái vẫn là điểm yếu trong đợt 5 và 7. Với Hải Long Vương, nhắm vào lõi vàng trước ngực theo [concept 03](../assets/concepts/p0-hai-long-quan/03-boss.png). Dùng Q để đóng băng trong 4 giây. Khi hết băng, sóng tiếp tục từ thời điểm dừng.
- [Viện binh](p4d/desktop-summon.png). Ở mốc 66% máu, rồng gọi thêm thuyền và bộ binh. Thuyền chạy ở luồng ngoài để chừa đường ngắm vào ngực rồng.
- [Cuồng nộ](p4d/desktop-rage.png). Từ 33% máu, mắt, họng và ánh viền đổi màu. Lõi luôn mở. Chu kỳ sau đòn kế tiếp giảm từ 7 xuống 5 giây.
- [Kết liễu](p4d/desktop-plunge.png). Lõi vỡ thành đốm vàng, đầu rồng gục và thân chìm trong 2,55 giây. Nếu [còn quân địch](p4d/survivors.png), người chơi vẫn tiếp tục chiến đấu. Nếu đã dọn sạch đợt 10, game lưu chiến thắng ngay và hiện Đại thắng sau cảnh chìm. [Giảm hiệu ứng](p4d/reduced.png) bỏ cảnh chuyển động lớn, giữ thanh máu và cảnh báo.

Không thay đổi máu, giáp, sát thương, giá nâng cấp, thời gian hồi hay định dạng lưu. Mốc va chạm sóng dùng cùng sai số một phần tỉ giây với các bộ đếm khác để tránh lệch một bước mô phỏng tại thời điểm hết giờ. Hình ảnh sóng rút dựa trên thời điểm gây sát thương thực tế. Chuyển pha giữa chu kỳ sẽ không tạo thêm đòn giả.

## Dựng cảnh và tài nguyên

- Hai agent phụ trách src/longvuong.ts và src/tsunami.ts. Cả hai đã ghi mã trước khi hết lượt chạy. Agent chính hoàn tất tích hợp, kiểm tra shader, vùng bắn, điều khiển và đóng gói.
- Rồng 3D dùng các phần hình học riêng cho đầu, hàm, bờm, râu, chân, đuôi và viên ngọc. Thiếu khóa Tripo nên mô hình được dựng bằng Three.js. Mặt sóng được tạo bằng lưới cong, bản đồ bọt nước 192 × 192 và hạt nước. Ánh sáng tích ở miệng và mảnh lõi dùng chung một lượt vẽ trong src/dragonAura.ts.
- Nền giông do ImageGen tạo từ public/long-bay.webp. Tệp gốc [storm.png](../assets/p4/storm.png) được chuyển sang public/storm.webp ở 1983 × 793. Nền xa là ảnh trên vòm. Rồng, sóng, vũ khí, đường và quân địch là vật thể 3D. public/crest.svg là họa tiết đầu rồng tự vẽ cho thanh máu.
- Cung, tay giáp, đầu tên và dây được dựng lại trong src/models.ts và src/weaponMotion.ts. Cánh cung chuyển sang trái để chừa chỗ cho mặt rồng. Thanh máu dùng hai mốc trong src/balance.json. Bản cảm ứng giả lập giữ nút bắn và ngắm bên phải.
- Dùng lại âm thanh của game. Video chỉ ghi hình. Những đoạn sau màn xuất hiện dùng các trạng thái chuẩn bị sẵn của bản phát triển. Đồng hồ chiến đấu chạy khi ghi. Video minh họa từng tình huống, có chuyển cảnh và rút gọn thời gian đánh.

## Kết quả

18/18 kiểm thử Vitest đạt. Kiểm tra bổ sung gồm tia bắn thực tế vào lõi khi rồng chuyển động, sóng khi đóng băng, thời điểm đổi pha, luồng thuyền và vòng đời mô hình sau khi hạ rồng. [Danh sách 13 cảnh](p4.json) gồm 8 cảnh máy tính và 5 cảnh điện thoại giả lập. Toàn bộ đạt kiểm tra hiển thị và giới hạn kết xuất. Chrome dùng Intel UHD Graphics 770 trên Windows.

| Cảnh P4 | Máy tính 1280 × 720 | Cảm ứng giả lập 390 × 664 |
|---|---:|---:|
| Rồng xuất hiện | 55 lượt vẽ, 193.321 tam giác | 40 lượt vẽ, 193.306 tam giác |
| Cảnh báo | 78 lượt vẽ, 203.645 tam giác | 46 lượt vẽ, 196.610 tam giác |
| Sóng thần | 79 lượt vẽ, 210.301 tam giác | 47 lượt vẽ, 203.266 tam giác |
| Cuồng nộ | 89 lượt vẽ, 219.525 tam giác | 48 lượt vẽ, 210.414 tam giác |

Trong bản thử, dùng chuột và phím từ Vào trận đã xác nhận [đòn chí mạng 128](p4d/real-freeze.png), giáp thành mất 105 máu sau sóng, tạm dừng, chơi lại và bảo toàn một mốc chiến dịch riêng. Khi E hạ nhiều mục tiêu, kiểm tra tính riêng 250 Kim Nguyên và 1 Linh Thạch cho rồng, cộng 8 Kim Nguyên cho mỗi lính bị hạ. Kịch bản campaign.mjs đi hết 10 đợt bằng mô phỏng tăng tốc và gọi fire/hit.

Bản build phục vụ ở gốc HTTP trên localhost đã được thử với [chuột và phím](p4d/build-desktop.png) và [chạm màn hình ngang](p4d/build-touch.png). Kiểm tra từ mốc đợt 10 tạm trong hồ sơ trình duyệt riêng. Bản build bỏ các lối tắt thử đợt và công cụ kiểm thử. Vite cảnh báo gói JS 725,13 kB trước gzip, 202,22 kB sau gzip. Chưa đo FPS trên điện thoại thật hoặc kiểm tra Safari, Firefox. Chưa triển khai công khai.

## Nhận xét hình ảnh

Đánh giá nội bộ trong phạm vi đợt 10 theo thang 0–3. Mốc cũ là [ảnh boss P3](p3c/desktop-boss.png). Mốc mới gồm [máy tính](p4d/desktop-boss.png), [màn hình dọc](p4d/mobile-boss.png) và chuỗi chuyển động. Góc ngắm và thời điểm tiếp cận khác nhau.

| Hạng mục | P3 | P4 | Căn cứ |
|---|---:|---:|---|
| Mỹ thuật | 2 | 2,5 | Biển đêm, sắc ngọc và kim loại vàng |
| Vũ khí | 1,5 | 2,5 | Dáng cung, chạm khắc, tay giáp và dây bám đầu cung |
| Đối thủ | 1,5 | 2,5 | Khớp chuyển động và tín hiệu từng pha, lính bộ còn đơn giản |
| Tương tác | 2 | 2,5 | Dễ xác định lõi, nhịp sóng và sát thương |
| Môi trường | 2,5 | 2,5 | Chuyển cảnh giông và phản chiếu, hậu cảnh xa vẫn cố định |
| Vật liệu | 2 | 2,5 | Vảy chồng, viền kim loại, lưới bọt nước |
| Ánh sáng | 2 | 2,5 | Màu viền và ánh sáng từ họng đổi theo pha |
| Hiệu ứng | 2 | 2,5 | Sóng hướng vào thành, vỡ lõi và chìm |
| Giao diện | 2 | 2,5 | Thanh máu, mốc chuyển pha và cảnh báo có đếm ngược |
| Hiệu năng | 2 | 2 | Có số liệu kết xuất, còn thiếu máy thật |
| Trung bình | 1,95 | 2,45 | Điểm tự đánh giá, chưa có đánh giá từ người chơi |

## Chạy lại

Dùng Node 24, Chrome, npm ci và máy chủ phát triển ở cổng 5190. Tạo mã lượt và thư mục mới trong artifacts/p4.json nếu cần giữ nguyên bằng chứng cũ. Kịch bản p4-qa.mjs tự mở bản build cục bộ ở cổng 5192. Muốn ghi video, truyền thêm đường dẫn FFmpeg có hỗ trợ MJPEG và VP9 làm đối số cho kịch bản này.

```powershell
npm.cmd test
npm.cmd run build
node artifacts/inspect.mjs --manifest artifacts/p4.json --url http://127.0.0.1:5190
node p4-qa.mjs
node smoke.mjs
node campaign.mjs
```
