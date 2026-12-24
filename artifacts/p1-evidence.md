# Hải Long Quan · P1 và chuyển động chiến đấu

## Xem bản chơi thử

- [Vào thẳng đợt 4](http://127.0.0.1:5190/?preview=4) trên Vite. Nhấn **Vào trận**. Di chuột, giữ chuột trái để bắn, chuột phải để phóng to. Q đóng băng, E gọi sét. Dùng 1, 2, 3 để đổi vũ khí, R nạp và Esc tạm dừng. Chế độ này bỏ qua việc đọc và ghi bản lưu chiến dịch. Thiết lập vẫn dùng chung.
- [Ảnh tham chiếu](../assets/concepts/p0-hai-long-quan/02-gameplay.png) · [Ảnh trước](coast2/desktop-active-play.png) · [Đợt 4](p1f/desktop-active-play.png) · [Chạm dọc](p1f/mobile-active-play.png) · [Đợt 9](p1f/desktop-siege.png)
- [Video chơi với chuột và phím](p1f/play.webm) · [Video băng và sét](p1f/effects.webm) · [Tàu chìm trong khi nạp nỏ](p1f/reload.png)

## Phạm vi và lựa chọn

Đợt 4 làm mẫu cho hai hướng tấn công đồng thời. Camera cố định. Khung ngắm dọc tăng FOV khi hẹp, tối đa 96 độ để thấy hai tuyến. Giữ nguyên góc mặc định ngang và góc phóng to. Thuyền chọn một trong bốn luồng ngang theo thứ tự xuất hiện trong từng đợt để không che mục tiêu khi tàu trước chìm. Không thay đổi JSON, HP, tốc độ tiến, nhịp bắn hoặc thời gian đổ bộ.

Ba agent lần lượt dựng nỏ, kỵ binh và hai loại thuyền bằng Three.js. Không có khóa Tripo và Gemini. ImageGen tạo long-bay từ ảnh 02, bastion cho lụa, đá và hoa văn, insignia cho 6 biểu tượng. PNG gốc lưu tại assets/p1. Các bản WebP trong public tổng cộng 1.469.392 byte. Cảnh xa là ảnh toàn cảnh trên vòm. Cầu, tháp hai bên, lan can, cờ, nước, vũ khí và mục tiêu là hình học 3D. Chưa có mô hình GLB. Dùng họa tiết rồng cho nỏ mẫu mà không mở khóa cấp tiến hóa.

Dây và chốt nỏ vận hành theo thời gian chờ. Mũi tên rời nỏ rồi mũi mới trượt vào rãnh. Cung nạp lại theo thời gian trong JSON. Pháo có phản lực và ánh sáng hồi năng lượng. Bộ binh bước chân, kỵ binh dùng khớp chân, thuyền có vệt nước và nghiêng chìm. Mục tiêu bị hạ được loại khỏi raycast ngay. Hiệu ứng phụ dùng một nhóm hình học lặp và tắt khi giảm hiệu ứng. Không đổi luật tích lực, xuyên mục tiêu hoặc tạo kỹ năng mới.

## Kiểm tra

Chạy npm ci, npm test và npm run build. 11 kiểm thử đạt. JS 656,76 kB, gzip 177,09 kB. Vite cảnh báo vượt 500 kB trước gzip. Không phát hiện cờ kiểm tra hoặc thông báo chơi thử trong JS production.

Mở Vite ở cổng 5190. Chạy theo thứ tự dưới đây trên máy có Chrome và Playwright.

```text
node play-preview.mjs
node artifacts/inspect.mjs --manifest artifacts/p1.json --url http://127.0.0.1:5190
node effects.mjs
node smoke.mjs
node campaign.mjs
python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p1.json
```

- play-preview dùng chuột và bàn phím qua Chrome. Tâm ngắm nhận thuyền 180 HP, Q/E và giữ bắn hạ thuyền, nhận 22 Kim Nguyên. Xác minh nạp thủ công, chuyển qua pháo và cung, tạm dừng và đọc lại nguyên vẹn mốc lưu mẫu đợt 3 trong cùng phiên.
- smoke xác minh sát thương 18, còn 29 viên, tạm dừng và tải lại bản lưu ở desktop và cảm ứng giả lập. campaign thắng 10 đợt với mô phỏng tăng tốc gọi trực tiếp fire/hit. Chưa đánh giá độ khó bằng người chơi.
- Inspector dùng Chrome trên Intel UHD Graphics 770 với móc kiểm tra trạng thái chỉ trong dev. Sáu báo cáo đạt, không có lỗi trình duyệt được ghi. Kiểm tra bản kê xác nhận 11 tệp. Các chỉ số sau thuộc từng khung chụp, không phải tốc độ khung hình.

| Cảnh | Lượt vẽ | Tam giác | Hình học | Texture |
|---|---:|---:|---:|---:|
| Đợt 4 desktop và dọc giả lập | 73 | 215.196 | 34 | 7 |
| Đợt 9 desktop và dọc giả lập | 97 | 247.924 | 42 | 7 |
| Hải cảng desktop | 28 | 162.206 | 20 | 6 |
| Boss desktop | 38 | 132.514 | 26 | 5 |

Mức Cao khi gọi sét có 129 lượt vẽ và 366.912 tam giác kể cả bóng đổ. Chưa đo FPS điện thoại thật. Cảnh đợt 4 cũ có 27 lượt vẽ và 194.242 tam giác. Chi phí tăng chủ yếu do khớp ngựa, vật liệu và vũ khí chuyển động.

## Đánh giá mỹ thuật nội bộ

Thang 3 theo visual-scorecard, dựa trên ảnh đang chơi. Điểm trước từ coast2. Điểm hiện tại là nhận định của nhóm triển khai, chưa có duyệt chất lượng từ người chơi.

| Mục | Trước | Hiện tại | Bằng chứng hoặc hạn chế |
|---|---:|---:|---|
| Mỹ thuật | 2,5 | 2,5 | Thống nhất đầu rồng, ngọc và cờ, khác biệt giữa tiền cảnh và nền vẽ |
| Vũ khí | 2,5 | 2,5 | Chốt, dây, nỏ và tay giáp mới, cung và pháo còn đơn giản |
| Địch | 2 | 2,5 | Kỵ binh, thuyền có hình dáng và nhịp chuyển động riêng |
| Tương tác | 2 | 2 | Mục tiêu, thưởng và nạp đạn có phản hồi |
| Môi trường | 2,5 | 2,5 | Cổng, vịnh, cầu, nước động và sương xa |
| Vật liệu | 2 | 2,5 | Lụa, đá chạm, vàng và gỗ, còn cạnh đa giác ở tháp bên |
| Ánh sáng | 2 | 2 | Phản xạ kim loại, bóng tiếp xúc, ánh sáng bầu trời cố định |
| Hiệu ứng | 2 | 2,5 | Bụi và sóng theo chuyển động, chưa có hậu kỳ HDR nhiều lớp |
| HUD | 1,5 | 2 | Biểu tượng và thanh trạng thái rõ hơn, màn chính chưa làm lại |
| Hiệu năng | 2 | 2 | Đã đo hai khổ, chưa có điện thoại thật |

Trung bình từ 2,1 lên 2,3. Chưa làm trận boss điện ảnh theo ảnh 03, hệ thẻ, tiến hóa và thời tiết theo đợt. Không deploy.

Các skill áp dụng gồm threejs-game-director, threejs-aaa-graphics-builder, threejs-3d-generator, threejs-image-generator, imagegen, threejs-aaa-vfx-builder, threejs-game-ui-designer, threejs-gameplay-systems, threejs-debug-profiler và threejs-qa-release.
