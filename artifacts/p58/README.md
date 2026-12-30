# P58 · Năm trùm giữ ải

Mở [video và ảnh đối chiếu](index.html) hoặc [tải video WebM](ngu-vuong.webm). Trong game, gặp trùm ở đợt 10 của từng quan. Khi giao diện đếm ngược tuyệt kỹ, bắn vào trùm để phá chiêu. Phát trúng điểm yếu đang mở được tính hai lần. Dùng **Q** hoặc chạm **Băng** để kéo dài thời gian ngắm.

| Trùm | Mô hình và tín hiệu tấn công |
| --- | --- |
| Thiết Giáp Vương | Mặt nạ cơ khí và giáp vai theo nhịp húc. Lửa cuộn lên hai hoặc ba khối Thiên Thạch. |
| Hải Long Vương | Miện vảy, ngọc và tua sừng bám theo đầu. Sóng nâng hai viên Long Châu lên khỏi buồm rồi hạ xuống điểm phóng. |
| Mộc Yêu Vương | Tán lá và dây gai mở ra. Sinh khí chảy về vai khi Đoạt Sinh hồi máu. |
| Thiên Hỏa Phượng | Mào lửa và giáp cánh theo nhịp vỗ. Năm hoặc bảy lông lửa xếp thành quạt trên đầu rồi chuyển sang phi kiếm. |
| Ma Đế | Miện nhật thực và giáp hông nghiêng theo thân. Xích giật căng rồi giáng xuống theo Trấn Hồn. |

Hai mốc thức tỉnh vẫn dùng bộ đếm và sát thương của game. Sau khi phá chiêu, hiệu ứng tụ lực tan thành mảnh ngọc xanh. Khi đóng băng, chuyển động mới dừng theo thời gian của trùm. Chế độ giảm chuyển động giữ dấu hiệu tụ chiêu tĩnh, bỏ các mảnh vỡ và xung bung ra. Các chi tiết gắn thêm không tham gia kiểm tra đạn trúng đích.

## Kết quả kiểm tra

- 901/901 kiểm thử trong 105 tệp, gồm 23 ca mới về mô hình, tư thế, ngân sách hình học, đường ngắm, hai mốc thức tỉnh, đóng băng, phá chiêu và điểm xuất phát của vật phóng. TypeScript, bản build Vite và kiểm tra 75 tệp phát hành đều đạt.
- [Danh sách ảnh](manifest.json) và [số liệu trận](checks.json) dùng cùng cấu hình tái hiện cho từng quan ở 1280 × 720 và 844 × 390. Tất cả 10 lượt đều hiển thị thanh máu đúng khung, vào trạng thái tụ chiêu, tung đòn hoặc bị phá chiêu, rồi kết thúc hiệu ứng. Đã kiểm tra [đóng băng](ice.jpg) bằng phím Q và chạm nút Băng. Không có lỗi trang, console hoặc phản hồi HTTP lỗi trong các lượt này.
- [Video](ngu-vuong.webm) dài 21,56 giây, 1152 × 648. [Dữ liệu chuyển động](motion.json) ghi 558 khung hình nhận từ trình duyệt. Năm đoạn đầu cho phép chiêu đánh ra, đoạn cuối mô phỏng bốn lần nỏ trúng Hải Long Vương. Đã kiểm tra phát video, chuyển giữa 25 ảnh và chiều rộng trang trên 1366, 844 và 390 px.
- [Kiểm tra bản đóng gói](release.json) dùng máy chủ Vite preview, hồ sơ Chrome riêng và dữ liệu mẫu tương thích mốc trại sau đợt 9. Đã đi qua bản đồ, tiếp tục, bỏ qua chuyển cảnh, mở đợt 10 và xác nhận tên trùm ở cả năm quan trên [PC tiếng Việt](build-1280.jpg) và [cảm ứng ngang tiếng Anh](build-844.jpg). Đã tạm dừng và tiếp tục ở Hải Long Quan. Không có hook thử nghiệm trong bản này.

## Chi phí hiển thị

Mỗi mô hình dùng chung hình học giữa các lần xuất hiện. Tối đa 6 lượt vẽ mới ở mức thường và 2 lượt ở mức thấp. Phần hiệu ứng thêm tối đa 2 lượt vẽ ở cả hai mức. Bảng ghi số liệu tại ảnh tụ chiêu. Cột toàn cảnh tính cả thế giới và toàn bộ quân trên màn hình.

| Quan | Tam giác thêm cho mô hình thường / thấp | Tam giác hiệu ứng thường / thấp | Lượt vẽ toàn cảnh PC / cảm ứng | Tam giác toàn cảnh PC / cảm ứng |
| --- | ---: | ---: | ---: | ---: |
| Sơn Môn | 4.070 / 1.382 | 764 / 196 | 137 / 114 | 429.835 / 181.164 |
| Hải Long Quan | 5.292 / 3.616 | 1.216 / 808 | 137 / 88 | 365.605 / 197.326 |
| U Minh Cốc | 5.448 / 2.696 | 896 / 232 | 91 / 73 | 298.575 / 193.488 |
| Thiên Tiên Đài | 6.828 / 2.480 | 1.024 / 712 | 105 / 87 | 290.066 / 229.783 |
| Ma Vực | 5.784 / 3.152 | 3.376 / 2.024 | 131 / 113 | 289.201 / 208.383 |

## Chạy lại

1. Chạy `npm run dev -- --host 127.0.0.1 --port 5186 --strictPort`. Mở `http://127.0.0.1:5186/artifacts/p58/index.html` để xem đối chiếu.
2. Từ thư mục dự án chạy `node p58-qa.mjs` rồi `node p58-motion.mjs`. Hai lệnh dùng Chrome, Playwright và hồ sơ riêng. Ảnh trước P58 nằm trong các tệp `base-*.jpg`, không bị ghi đè khi chạy lại.
3. Chạy `npm test -- --maxWorkers=1`, `npm run build`, `node ops/check-release.mjs` rồi `node p58-release.mjs`. Kiểm tra cuối dùng cổng 4294 cho bản build.

Các lượt thử dùng đợt 10 thiết lập trước. Ảnh so sánh dùng seed 58 và ngưỡng máu 32%. Phần thử phá chiêu gọi trực tiếp xử lý trúng đòn của game trong bản phát triển. Chưa đánh tay xuyên suốt mười đợt hay đo tốc độ khung hình trên điện thoại thật. Quái bay và Cự trảo ở gần vẫn có thể che một phần trùm. Các lượt kiểm tra không thay đổi dữ liệu lưu của người chơi. Chưa đẩy Git hay triển khai hosting trong P58.
