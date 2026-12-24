# Trấn Ma Quan · P3 · Hiệu ứng chiến đấu

[Chơi thử đợt 4](http://127.0.0.1:5190/?preview=4) · [Video 7 giây](p3c/p3.webm) · [Chuỗi khung hình](p3c/p3-motion.jpg) · [Lượt chơi đợt 4](p3c/play.webm) · [Thử phép ở đồ họa Cao](p3c/effects.webm)

Bản P3 giữ nguyên chỉ số trong JSON, mã mô phỏng game.ts, lịch xuất quân và định dạng lưu. Bản chơi thử đợt 4 dành cho Vite ở chế độ phát triển, độc lập với tiến độ IndexedDB. Bản build chỉ mở chiến dịch. Chưa triển khai công khai.

## Những gì có thể thử

| Thao tác | Phản hồi trong game | Ảnh |
|---|---|---|
| Nhấn Q, tiêu hao 35 linh lực | Trận băng sáu cánh thu lại rồi bung thành cụm tinh thể xanh lam. Tinh thể nhô lên ở hai bên tàu, giữ đường ngắm vào mũi tàu. Thời gian đóng băng 4 giây, tan sớm khi địch bị hạ. | [Máy tính](p3c/desktop-ice.png) · [Điện thoại](p3c/mobile-ice.png) |
| Nhấn E, tiêu hao 50 linh lực | Sét tím phân nhánh bám theo tối đa 5 mục tiêu trúng phép. Tia dẫn trong 89 ms đầu, lóe chính ở khoảng 146 ms, đánh bồi khoảng 333 ms và tắt dần. | [Máy tính](p3c/desktop-lightning.png) · [Điện thoại](p3c/mobile-lightning.png) |
| Nhấn 2 rồi bắn tàu | Đạn rời đầu nòng theo vệt xanh. Mũi tàu lóe, lửa cam đỏ bùng sau 58 ms, mảnh gỗ rơi theo quỹ đạo, lửa hạ theo thân tàu và khói tản trong khoảng 2,65 giây. Đạn pháo rơi xuống biển tạo cột nước. | [Lửa](p3c/desktop-ship-fire.png) · [Nước](p3c/desktop-splash.png) |
| Nhấn 3 rồi bắn viên ngọc đỏ lúc boss chuẩn bị đánh | Tâm ngắm đổi vàng khi chạm đúng điểm yếu. Cung có hai dải sáng xoắn. Thông báo chí mạng và số sát thương xuất hiện cạnh điểm trúng. Ngọc co giãn quanh tâm trên trán. | [Máy tính](p3c/desktop-critical.png) · [Điện thoại](p3c/mobile-critical.png) |
| Tạm dừng và chọn Giảm hiệu ứng | Tắt hạt, quầng sáng và biến dạng ảnh, giữ chỉ báo băng và lượng sát thương. | [Giảm hiệu ứng](p3c/reduced.png) · [Đồ họa thấp](p3c/low.png) |

## Tổ chức và kết xuất

Hai agent phụ trách src/magic.ts và src/pyro.ts. Phần tích hợp trong src/atmosphere.ts, src/post.ts, src/main.ts, src/actors.ts và src/style.css nối hiệu ứng với raycast, đầu vũ khí, HP, đóng băng và thời gian mô phỏng. Dùng âm thanh sẵn có của game. Các video kiểm tra chỉ ghi hình.

Trên máy tính hỗ trợ HDR ở mức Vừa và Cao, cảnh chính được vẽ vào bộ đệm HalfFloat có MSAA và DepthTexture. Bước sao chép chuyển màu vật liệu trước khi thêm hiệu ứng để tránh lóe kim loại. Lớp hiệu ứng đọc độ sâu từ bộ đệm riêng, làm mềm giao tuyến và tránh vòng lặp đọc ghi. UnrealBloomPass dùng ngưỡng 1,35, cường độ 0,34 và bán kính 0,26. Xung khúc xạ giới hạn quanh điểm va chạm, dài 320 ms. Mức Thấp, thiết bị điều khiển cảm ứng và máy thiếu hỗ trợ bộ đệm HDR dùng kết xuất trực tiếp. Các cụm hiệu ứng dùng lại bộ nhớ và chung một bản đồ nhiễu 128 × 128 cho khói, lửa và nước. Không thêm đèn động.

## Kiểm tra bản p3c

- 14/14 kiểm thử Vitest đạt. Bao gồm chạy đồng thời 24 trận băng, 5 tia sét và 16 vụ nổ, kiểm tra dữ liệu hữu hạn, tạm dừng, dọn đối tượng, tan băng riêng lẻ và vị trí viên ngọc.
- 13/13 cặp cảnh và kích thước trong [danh sách](p3.json) đạt trên Chrome với Intel UHD Graphics 770. Đã kiểm tra khung hình và video, giảm sáng tia sét khi nhiều tia cùng xuất hiện, đưa số sát thương ra khỏi tâm ngắm và tách thông báo boss khỏi bộ đếm đợt trên màn hình dọc.
- [Kịch bản trình duyệt](p3c/p3-qa.json) kiểm tra 22 Kim Nguyên khi hạ thuyền, 128 sát thương chí mạng, ảnh khi tạm dừng, đổi đồ họa, đổi kích thước, giảm hiệu ứng, thua và chơi lại đợt 10 từ mốc tạm có 1 HP. Video ngắn chuyển cảnh bằng công cụ thử của bản phát triển, dùng phím và chuột khi đồng hồ đang chạy. Video play.webm bắt đầu từ giao diện thử đợt 4, dùng chuột và bàn phím, kiểm tra nạp đạn, ba vũ khí và giữ nguyên bản lưu.
- Kịch bản campaign.mjs đi hết 10 đợt, tăng tốc mô phỏng và gọi fire/hit. Kết quả này chưa đánh giá độ khó với người chơi thật.
- TypeScript và Vite build đạt. Đã phục vụ dist trên localhost, thử [máy tính](p3c/build-desktop.png) và [cảm ứng giả lập](p3c/build-touch.png) với Q và bắn phát đầu 18 sát thương. Không có công cụ thử trong bản build. Vite cảnh báo gói JS 694,92 kB trước gzip, 190,14 kB sau gzip.

| Cấu hình đợt 4 | Lượt vẽ ban đầu | Băng | Băng và sét | Tam giác khi có sét |
|---|---:|---:|---:|---:|
| Vừa, 1280 × 720 | 75 | 90 | 91 | 217.699 |
| Cao, 960 × 540, có bóng | 131 | 146 | 147 | 367.847 |
| Cảm ứng giả lập, khung vẽ 390 × 664 | 73 | 75 | 76 | 217.684 |

Số liệu lấy từ báo cáo từng cảnh trong p3c và [lượt chạy đồ họa Cao](p3c/effects.json). Chưa đo FPS trên điện thoại thật hoặc thử Safari và Firefox.

## Cách chạy lại

Cần Node 24, npm và Chrome. Dùng npm ci rồi mở máy chủ bằng npm run dev -- --host 127.0.0.1 --port 5190. Dùng mã lượt kiểm tra và thư mục mới trong artifacts/p3.json nếu cần bảo toàn bằng chứng cũ.

```powershell
npm.cmd test
npm.cmd run build
node artifacts/inspect.mjs --manifest artifacts/p3.json --url http://127.0.0.1:5190
node effects.mjs artifacts/p3.json
node play-preview.mjs artifacts/p3.json
node smoke.mjs
node campaign.mjs
node p3-qa.mjs
```

Có thể truyền đường dẫn FFmpeg của Playwright làm đối số cho p3-qa.mjs để ghi lại video ngắn. Máy chủ thử dist của kịch bản dùng cổng 5192. Tệp dist/index.html cần được phục vụ tại gốc máy chủ HTTP.
