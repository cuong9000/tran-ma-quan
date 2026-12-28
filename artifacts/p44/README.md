# P44 · Bình minh ở Hải Long Quan

[Xem video 8 giây](dawn.webm) · [Mở game trên máy](http://127.0.0.1:5173/)

Trang chủ nhìn ra vịnh từ dưới mái hiên. Kéo ngang vùng cảnh bằng chuột hoặc vuốt ngang để đổi góc nhìn. Thả tay để camera từ từ quay về. **Thiết lập → Giảm hiệu ứng** hoặc chế độ giảm chuyển động của hệ điều hành giữ cảnh đứng yên.

| Góc nhìn | Trước P44 | Cảnh mới | Kiểm tra khác |
| --- | --- | --- | --- |
| Máy tính | [P43](../p43/desktop-home-vi.jpg) | [VI](desktop-home.jpg) · [EN](desktop-english.jpg) | [Kéo camera](desktop-drag.jpg) · [Vào trận](desktop-combat.jpg) |
| Cảm ứng ngang | [P43](../p43/mobile-home-vi.jpg) | [VI](mobile-home.jpg) · [EN](mobile-english.jpg) | [Vuốt](mobile-drag.jpg) · [Vào trận](mobile-combat.jpg) |
| Cảm ứng dọc | [P43](../p43/mobile-home-portrait.jpg) | [VI](portrait-home.jpg) · [EN](portrait-english.jpg) | [Thuyền chuyển động](portrait-motion.jpg) |

## Cảnh 3D

- `gate.ts` điều khiển camera phối cảnh, đèn lồng, cờ và lá. `gateCitadel.ts`, `gateBridge.ts`, `gateLand.ts` và `gateShip.ts` dựng thành lũy, cầu, đảo, cây và thuyền bằng lưới Three.js. Các thuyền dùng chung hình học và buồm.
- `gateWater.ts` phản chiếu bầu trời và vật thể chính qua một camera dưới mực nước. Độ phân giải và tần suất vẽ lại thay đổi theo chất lượng. `gateAir.ts` điều khiển đàn chim và sương mặt biển. Bản đồ bóng đổ của công trình tĩnh chỉ cần dựng một lần.
- [Ảnh nguồn và prompt](../../assets/p44/README.md) gồm trời và núi xa, họa tiết cờ, vân đá. ImageGen tạo ba ảnh, tổng dung lượng WebP trong game khoảng 1,04 MB. Ảnh cổng cũ được giữ cho hộp thoại khôi phục đồ họa.

## Kiểm tra

Đạt 698 kiểm thử trong 75 tệp, gồm kiểm tra vị trí cổng và cầu, chuyển động buồm và việc khôi phục trạng thái sau lượt vẽ phản chiếu. TypeScript, Vite và kiểm tra 65 tệp phát hành cục bộ đều đạt.

[Chrome phát triển](qa.json) · [Chrome bản dựng](release.json)

| Khung nhìn | Chất lượng | FPS phát triển | FPS bản dựng | Lượt vẽ tối đa | Tam giác tối đa |
| --- | --- | ---: | ---: | ---: | ---: |
| 1440 × 810 | Vừa | 60 | 60 | 83 | 269.125 |
| 844 × 390 | Thấp | 60 | 60 | 83 | 269.125 |
| 390 × 844 | Vừa | 60 | 60 | 61 | 231.353 |
| 1800 × 760 | Cao | 58 | 60 | 83 | 269.125 |
| 640 × 360 | Thấp | 60 | 60 | 83 | 269.125 |

Số liệu lấy sau khi trang chủ ổn định, trong khoảng 1,65 giây mỗi khung nhìn. Số lượt vẽ và tam giác lấy từ bản phát triển vì bản dựng đã tắt công cụ chẩn đoán. Đây là số đo trên máy tính, gồm các khung nhìn cảm ứng giả lập. Chưa đo trên điện thoại thật.

Đã kiểm tra nút và chuyển ngôn ngữ ở cả năm kích thước. Với máy tính và màn hình ngang 844 × 390, đã kéo camera, mở bản đồ, kho vũ khí, thiết lập, kiểm tra hai ảnh liên tiếp ở chế độ giảm chuyển động, vào trận, tạm dừng và quay về trang chủ. Không ghi nhận lỗi JavaScript hoặc HTTP khi chạy các luồng này.

## Đối chiếu hình ảnh

Đánh giá nội bộ theo thang 0–3, chỉ áp dụng cho phần trang chủ thay đổi. Các ảnh trong trận dùng để kiểm tra việc chuyển cảnh. Bản P43 có tranh nền chi tiết, hạn chế chính là camera trực giao và phần lớn cảnh vật nằm trên cùng một mặt phẳng.

| Tiêu chí | P43 | P44 | Căn cứ |
| --- | ---: | ---: | --- |
| Mỹ thuật | 3 | 3 | Cùng chủ đề kiến trúc Á Đông, triện đỏ, tông vàng bình minh. |
| Chủ thể chính | 2 | 3 | Thay nhân vật trong tranh bằng thành nhiều tầng, có cờ bay, đèn và cổng kết nối với cầu. |
| Chi tiết phụ | 2 | 2 | Đảo và thuyền ở các khoảng cách khác nhau. Cây còn cách điệu. |
| Tương tác | 2 | 2 | Kéo đổi góc nhìn và thả để quay về, nút menu hoạt động như cũ. |
| Thế giới | 1 | 3 | Có tiền cảnh, mặt nước, công trình và núi xa. Các lớp dịch chuyển khác nhau theo camera. |
| Vật liệu | 2 | 2 | Vân đá, ngói, vải, cờ rồng và gỗ. Hình khối đá vẫn thấy cạnh ở gần. |
| Ánh sáng | 2 | 3 | Ánh nắng, bóng tĩnh, cửa sổ, đèn cầu và phản chiếu có cùng góc nhìn. |
| Chuyển động | 1 | 2 | Buồm, thuyền, gợn nước, cờ, chim và sương chuyển động. |
| Giao diện | 3 | 3 | Logo theo ngôn ngữ, vùng tối sau menu và góc máy dọc riêng. |
| Đo hiệu năng | 2 | 2 | Ảnh thực tế, thời gian khung hình và số lượt vẽ. Chưa đo trên thiết bị di động thật. |

## Chạy lại

Dùng `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort` và chạy `node p44-qa.mjs --video` ở cửa sổ khác. Để thử bản dựng, chạy `npm.cmd run build`, `node ops/check-release.mjs` rồi `node p44-qa.mjs --release`. Các bước này chỉ chạy cục bộ.
