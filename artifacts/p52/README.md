# P52 · Nội thành trong Thành & Phép

[Chơi thử](http://127.0.0.1:5186/?preview=training) · [Video xây Tụ Linh Tháp và nâng Tiệm rèn](noi-thanh.webm) · [Nền móng](desktop-overview.jpg) · [Bậc I](build-upgraded.jpg) · [Bậc III](build-rank-iii.jpg) · [Điện thoại ngang](build-phone-rank-iii.jpg)

Mở **Thành & Phép** tại trại. Chạm vào tường, công trình, tên hoặc dấu cộng. Phím số 1–5 cũng chọn được vị trí. Nút **Toàn cảnh** và Esc đưa camera ra xa. Nút **Trở lại** về trại.

| Phím | Vị trí | Tác dụng mỗi bậc | Giá I / II / III |
| --- | --- | --- | --- |
| 1 | Tường thành và cổng trước | +150 máu tối đa và máu hiện tại | 100 / 160 / 220 |
| 2 | Tiệm rèn ở trước bên trái | +75 máu mỗi lần tu bổ | 60 / 100 / 140 |
| 3 | Tụ Linh Tháp ở sau bên trái | +20 linh lực tối đa | 80 / 120 / 160 |
| 4 | Điện Ngự Pháp ở trước bên phải | +15 điểm phần trăm sát thương kỹ năng | 100 / 160 / 220 |
| 5 | Đài Quan Tinh ở sau bên phải | Giảm thêm 10 điểm phần trăm thời gian hồi | 100 / 160 / 220 |

Tường và cổng có sẵn. Bốn nền móng giữ nguyên tác dụng cơ bản. Khi chọn một vị trí, camera tiến lại gần và hiển thị công trình dự kiến với nét viền vàng. Chỉ **Xây dựng** hoặc **Nâng bậc** mới trừ Kim Nguyên. Mua bậc I dựng công trình ngay, các bậc sau bổ sung tầng tháp, nhà phụ, cơ cấu hoặc trang trí. Hiệu ứng và thông báo không chặn lượt mua kế tiếp. Chế độ giảm chuyển động dùng góc máy và mô hình tĩnh.

Bốn khu đất cố định chỉ phục vụ nâng cấp trong trại. Trong chiến đấu giữ dấu bậc ở bệ bắn, tầm nhìn và vị trí tháp của Phòng tuyến. Tiến trình cũ dùng ngay bậc đã lưu. [Concept được duyệt](../../assets/concepts/noi-thanh/README.md) là tài liệu tham chiếu. Các ảnh trong thư mục này được chụp từ trò chơi.

## Chạy lại

Dùng `npm run dev -- --host 127.0.0.1 --port 5186` cho liên kết chơi thử. Chế độ này cấp 415 Kim Nguyên, không ghi đè chiến dịch. Dùng `npm run build` trước khi kiểm tra bản đóng gói. Các lượt thử trình duyệt dùng Chrome qua Playwright với hồ sơ tạm riêng.

## Kết quả kiểm tra

- `npm test` đạt 825/825 kiểm thử trong 89 tệp. `npm run build` qua TypeScript và Vite.
- [Bảng xem nhanh](index.html) có video và chín ảnh. Đã mở từng ảnh và phát video trên Chrome. Video ghi trực tiếp cảnh trong game, không thu âm.
- `node p52-qa.mjs` kiểm tra chuột, phím tắt, cảm ứng giả lập, giao diện VI/EN và chế độ giảm chuyển động trên 390 × 844, 844 × 390, 1440 × 810, 667 × 375 và 1024 × 768. Chọn trực tiếp cánh tường bên trái ở 1440 × 810 và 844 × 390. [Kết quả](checks.json) · [Minh họa Lôi](desktop-power.jpg) · [Hỏa](desktop-fire.jpg) · [Kiếm](desktop-swords.jpg) · [Đã xây](phone-success.jpg) · [Tối đa](phone-max.jpg) · [Thiếu tiền](phone-insufficient.jpg).
- `node p52-release.mjs` dùng dữ liệu trại mẫu và 3.000 Kim Nguyên trong bản đóng gói. Ở Hải Long Quan, mua bậc I cả năm vị trí còn 2.560, tải lại đúng bậc, mua tiếp đến bậc III còn 900. Lặp lại ở giao diện EN trên điện thoại giả lập. Bốn quan còn lại kiểm tra Tường thành và Pháp lực bậc I, còn 2.800 mỗi quan. Cả năm quan vào đợt 7 sau khi mở lại trại. [Kết quả](release.json) · [Vào trận](build-battle-coast.jpg).
- `node p52-motion.mjs` quay màn hình 1152 × 648 và ghi số dư sau mỗi lần mua. Từ 415 Kim Nguyên còn lần lượt 335, 275, 175 và 35. [Dữ liệu giao dịch và hiệu ứng](motion.json).
- Ở khung toàn cảnh ban đầu trên Chrome 1440 × 810, bộ đếm Three.js ghi 55 lượt vẽ và 165.450 tam giác. Đây là số liệu của một khung hình. Chưa đo hiệu năng trên thiết bị di động thật và chưa phát hành lên hosting.
