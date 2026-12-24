[P5 · Thẻ nâng cấp và tiến hóa vũ khí](p5-evidence.md) · [Thiết kế](p5-design.md) · [Ảnh chọn thẻ](p5b/desktop-rewards.png) · [Lò rèn](p5b/desktop-evolution.png) · [Video](p5b/p5.webm)

Xem [trận Hải Long Vương P4](p4-evidence.md), [bản P3](p3-evidence.md) và [bản P1](p1-evidence.md). Báo cáo bên dưới lưu kết quả ban đầu.

# Hải Long Quan · Phase 1 · coast2

Mục tiêu theo docs/04 là tách rõ vũ khí cận cảnh, hai tuyến chiến đấu và nền núi trong ban ngày. Giữ nguyên game.ts, JSON, điều khiển và trạng thái lưu. Chưa triển khai lên máy chủ.

- Điều phối bằng threejs-game-director. Agent landscape dùng threejs-aaa-graphics-builder cho src/world.ts. Agent art dùng threejs-3d-generator cho src/models.ts. Cảnh và mô hình dựng bằng Three.js. Không có khóa Tripo và Gemini. Đã tham khảo threejs-image-generator và dùng ImageGen tạo public/sky.png. Nền ảnh chiếu theo góc nhìn trong src/atmosphere.ts.
- Theo threejs-aaa-vfx-builder, hiệu ứng dùng chung 480 phần tử instanced. Vệt nỏ xanh và cung vàng 0,14 giây. Tia lửa tại va chạm 0,23–0,455 giây. Băng xếp 10 mũi quanh chân cách nhau 24 ms và mờ trong 1,4 giây. Sét tím trắng đi xuống từng đoạn cách nhau 9 ms rồi tắt trong 0,38 giây. Mức giảm hiệu ứng tắt lớp phép và tia lửa. Có bóng tiếp xúc, mức Cao bật PCF. Chưa có HDR bloom, depth prepass hay hậu kỳ va chạm.
- Kiểm tra theo threejs-qa-release. Chạy npm ci, npm run dev -- --host 127.0.0.1 --port 5190. Dùng Chrome cục bộ qua bản sao inspector đổi kênh do thiếu Chromium 1260. Chạy node artifacts/inspect.mjs --manifest artifacts/evidence.json --url http://127.0.0.1:5190 rồi node effects.mjs. Hook dev đặt đợt và thời gian để so sánh ổn định. Không có hook trong production.
- [Desktop](coast2/desktop-active-play.png) 27 lần gọi vẽ, 194242 tam giác. [Mobile giả lập](coast2/mobile-active-play.png) 25 lần, 192730 tam giác. [Pháo](coast2/desktop-harbor.png) và [Cung](coast2/desktop-boss.png) đều đạt giới hạn mặc định. [Video](coast2/effects.webm) dùng Q và E, tạm dừng và chơi lại. [Số liệu mức Cao](coast2/effects.json) trước, băng, sét, sau lần lượt 47, 48, 48, 47 lần gọi vẽ. Chưa đo FPS phần cứng thật. check_evidence.py xác nhận 6 tệp.
- npm test đạt 7/7. npm run build đạt, cảnh báo JS 624 kB trước gzip. node smoke.mjs đạt bắn trúng 18 sát thương, pause/resume và tải lại trên desktop và touch giả lập. node campaign.mjs thắng 10 đợt bằng mô phỏng tăng tốc gọi fire/hit trực tiếp. Không dùng kết quả này để kết luận về độ khó khi chơi tay.
- Tự đánh giá theo visual-scorecard, thang 3. Mỹ thuật 2,5, vũ khí 2,5, địch 2, tương tác 2, cảnh 2,5, vật liệu 2, ánh sáng 2, hiệu ứng 2, HUD 1,5, bằng chứng hiệu năng 2. Trung bình 2,1. Chưa đạt mức premium 2,3. Cây và đá gần còn góc cạnh, UI chủ yếu dạng thẻ, hoạt ảnh nhân vật và thuyền chìm chưa thuộc đợt nâng cấp này.
