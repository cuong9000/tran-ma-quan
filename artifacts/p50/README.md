# P50 · Thiên Cơ Đài

Màn chọn quan dùng mô hình vũ khí chung với kho, lò rèn và chiến đấu. Khi ngắm bắn, hộp năm mũi tên phía sau nỏ được ẩn để giữ tầm nhìn. Cảnh chọn quan và lò rèn dùng chung bệ 3D với các vòng linh khí. Nền và màu nhấn đổi theo vùng.

## Chơi thử

Chạy `npm run dev -- --host 127.0.0.1 --port 5186`. Các đường dẫn mở thẳng từng vùng chỉ có trên bản phát triển.

| Quan | Vào thẳng màn chuẩn bị | Ảnh |
| --- | --- | --- |
| Hải Long Quan | [Chơi thử](http://127.0.0.1:5186/?pass=hai-long-quan) | [PC](desktop-hai-long-quan.jpg) · [Điện thoại](phone-hai-long-quan.jpg) |
| Sơn Môn | [Chơi thử](http://127.0.0.1:5186/?pass=son-mon) | [PC](desktop-son-mon.jpg) |
| U Minh Cốc | [Chơi thử](http://127.0.0.1:5186/?pass=u-minh-coc) | [PC](desktop-u-minh-coc.jpg) |
| Thiên Tiên Đài | [Chơi thử](http://127.0.0.1:5186/?pass=thien-tien-dai) | [PC](desktop-thien-tien-dai.jpg) |
| Ma Vực | [Chơi thử](http://127.0.0.1:5186/?pass=ma-vuc) | [PC](desktop-ma-vuc.jpg) |

[Pháo](desktop-weapon-2.jpg) · [Cung](desktop-weapon-3.jpg) · [Thần thú](phone-phoenix.jpg) · [Kho](desktop-arsenal.jpg) · [Lò rèn](phone-forge.jpg) · [Bản EN](en-hai-long-quan.jpg)

Chọn chân dung để xem miễn phí. Có thể xoay mô hình, phóng to, xem kỹ năng và tuyệt kỹ. Phím số 1–5 ở màn xem trước chỉ đổi thần thú. Khi chiến đấu, hạ địch để tích Ma Hồn. Sau giai đoạn tập kết, mở Chỉ huy bằng C rồi nhấn 1–5, hoặc chạm Chỉ huy → chọn thú → Triệu hồi. Nút ? trên màn chọn quan mở hướng dẫn chiến đấu.

## Kiểm tra

- `npm test` đạt 802 kiểm thử trong 84 tệp. `npm run build` thành công.
- `node p50-qa.mjs` chạy trên Chrome với máy chủ phát triển ở cổng 5186. [19 lần kiểm tra bố cục](report.json) gồm năm quan trên PC và Hải Long Quan ở các kích thước 1440×810, 1280×720, 844×390, 667×375 và 390×844. Kiểm tra đổi vũ khí và độ khó, xem đủ năm thần thú, kỹ năng, tuyệt kỹ, giữ lựa chọn khi quay lại, dữ liệu lưu, vào trận và mở bảng Chỉ huy.
- `npm exec -- vite preview --host 127.0.0.1 --port 4186` rồi `node p50-qa.mjs --production` kiểm tra [bản đóng gói cục bộ](release.json) trên PC và điện thoại mô phỏng. Chọn Cung từ kho, mở bản đồ, chọn quan, kéo xoay, xem hướng dẫn, xem Kiếm Tiên và vào trận. Đã xác minh công cụ thử nghiệm của bản phát triển không xuất hiện trong bản đóng gói.
- Chưa thử điện thoại thật hoặc phát hành lên máy chủ. Không có tác vụ tạo tài nguyên bên ngoài đang chờ.
