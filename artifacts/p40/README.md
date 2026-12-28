# P40 · Kiếm Tiên, cân bằng và hiệu năng

[Chơi trên máy](http://127.0.0.1:5173/) · [Xoay mô hình và so sánh](http://127.0.0.1:5173/artifacts/p40/index.html) · [Ba góc cũ](face-before.png) · [Ba góc mới](face.png) · [Chân dung trong game](production-desktop-face.png) · [Màn hình nhỏ](production-small.png)

## Xem khuôn mặt mới

Trong trận, nhấn **C** hoặc chạm **Thẻ**. Chọn **Kiếm Tiên → Phóng to**. Kéo hoặc dùng phím mũi tên để xoay, nhấn **Home** khi mô hình có tiêu điểm để đặt lại. Khi xem tuyệt kỹ, camera lùi ra để hiển thị toàn bộ kiếm trận rồi tự trở lại góc cận mặt. Không cần đủ Ma Hồn để xem.

- Dựng lại 32 đường cắt ngang khuôn mặt, gò má, hốc mắt, sống mũi, cằm, môi và tai. Dùng 4.976 tam giác cho đầu ở điện, 1.760 khi chiến đấu. Vùng tai lấy màu từ phần riêng trên ảnh da. Tóc mai, búi tóc, trâm, cổ áo và ánh mắt được chỉnh theo tạo hình áo trắng. Cùng một nhân vật được dùng cho điện và chiến trường.
- [Ảnh da mới](../../public/immortal-face.webp) được tạo từ ảnh da cũ và [concept đã duyệt](../../assets/concepts/p35-than-thu-dien/05-kiem-tien.png), đóng gói WebP 768 × 768. Mô hình dùng hình học Three.js. Chân dung trên thẻ chọn vẫn dùng bộ tranh đã duyệt. Các ngón tay, lọn tóc và áo vẫn mang phong cách tạo hình cách điệu.
- [So sánh ba góc](face.png) dùng cùng tư thế, máy ảnh và ánh sáng với ảnh trước chỉnh sửa. [Trang xoay](gallery.png) dùng mã dựng nhân vật trong thư mục src và cần máy chủ Vite của dự án. [Xem bản màn hình hẹp](gallery-mobile.png).

## Luật được chỉnh

- Kiếm Tiên có tối đa **3 địch** bám theo ở cả ba lệnh. Trước đây Tiến công và Tập trung cho phép 4. Mỗi 4 giây né một đòn cận chiến, đạn thường hoặc đòn trên không. Đồng hồ né dùng chung, lưu qua trại. Đòn của trùm và trùm phụ không thể né bằng cách này.
- Huyền Vũ phản lại **15%** sát thương gốc của đòn cận chiến ngoài tuyệt kỹ và **25%** khi Kim Cang Bất Hoại đang có hiệu lực. Mức cũ là 25% ở cả hai trạng thái. Giữ giảm 40% sát thương lên thành, tối đa 6 đối thủ bám theo và 5 giây Kim Cang.
- Giữ HP, giáp, sát thương cơ bản, chi phí, giới hạn 30 giây và hồi chiêu 45 giây. Thanh Long, Bạch Hổ và Chu Tước giữ nguyên luật chiến đấu.

## 720 tình huống đợt 6 ở mỗi phiên bản

[Dữ liệu trước](drills-before.json) · [Dữ liệu sau](drills-after.json)

Năm vùng × ba độ khó × ba hạt giống 39, 73, 127 × 16 phương án. Mỗi nhóm gồm năm thần thú × ba lệnh và một lượt không gọi. Lệnh Tập trung chọn lại địch hợp lệ khi mất mục tiêu. Bắt đầu với 200 địch đã hạ, tháp cấp 1, không bắn hỗ trợ, gọi sau 16 giây tại Hải Long Quan và 10 giây tại các vùng khác. Đo trọn 30 giây kể cả khi thần thú bị hạ sớm. Sát thương tính bằng HP thực trừ trên địch qua đòn của thần thú, không tính tháp hoặc sát thương trực tiếp lên lực lượng đột nhập. Mất máu thành tính từ thời điểm bắt đầu so sánh. Các cột thời gian và sát thương là trung bình.

| Phương án | Sống (giây) | Sát thương | Mất HP thành | Bị hạ sớm | Dùng tuyệt kỹ |
|---|---:|---:|---:|---:|---:|
| Không gọi | — | 0 | 276,53 | — | — |
| Thanh Long | 22,63 | 1.383 | 191,73 | 99/135 | 121/135 |
| Bạch Hổ | 22,14 | 950 | 167,88 | 128/135 | 135/135 |
| Chu Tước | 18,86 | 1.491 | 193,94 | 111/135 | 122/135 |
| Huyền Vũ | 28,90 → 28,83 | 1.598 → 1.254 | 77,76 → 84,33 | 42/135 | 135/135 |
| Kiếm Tiên | 14,42 → 17,67 | 1.263 → 1.435 | 191,97 → 181,23 | 135/135 | 135/135 |

Kiếm Tiên vẫn bị hạ sớm ở toàn bộ tình huống không bắn hỗ trợ. Với lệnh Tiến công, thời gian sống trung bình tăng từ 14,9 lên 20,3 giây. Huyền Vũ bảo vệ thành tốt nhất nhưng đã nhường vị trí sát thương cao nhất cho Chu Tước.

## 180 chiến dịch ở mỗi phiên bản

[Trước](campaigns-before.json) · [Sau](campaigns-after.json)

Dùng người chơi mô phỏng cấp chỉ huy của dự án, có bắn, dùng phép, nâng cấp và sửa thành. Năm vùng × ba độ khó × hai hạt giống 39, 73 × sáu phương án. Mỗi chiến dịch dùng một loại thần thú xuyên suốt hoặc không triệu hồi. Người chơi mô phỏng dùng lệnh mặc định Giữ thành. Bảng ghi số trận thắng trên 10 trận mỗi độ khó. Mẫu nhỏ, chưa đại diện cho người chơi thực.

| Phương án | Thường | Ác Mộng | Thiên Kiếp | Tổng sau |
|---|---:|---:|---:|---:|
| Không gọi | 10 | 9 | 0 | 19/30 |
| Thanh Long | 10 | 10 | 5 | 25/30 |
| Bạch Hổ | 10 | 7 | 6 | 23/30 |
| Chu Tước | 10 | 8 | 5 | 23/30 |
| Huyền Vũ | 10 | 10 | 8 | 28/30 |
| Kiếm Tiên | 10 | 8 → 9 | 7 → 6 | 25/30 |

Kiếm Tiên trụ đủ 30 giây trong 87/399 lần gọi, trước đó là 67/399. Số lượt bị hạ giảm từ 315 xuống 297. Những lượt còn lại kết thúc chiến dịch khi thần thú vẫn đang trợ chiến. Tổng trận thắng không đổi. Nên kiểm tra thêm Thiên Kiếp vì giảm một trận thắng trong mẫu 10 trận.

## Hiệu năng và kiểm thử

[Trước khi chỉnh chiến đấu và đồ họa](profile-before.json) · [Sau](profile-after.json) · [Bản dựng](production.json) · [Kiểm tra trang 3D](gallery.json)

Giảm các mặt nhỏ trên quân ở xa theo kích thước chiếu, giữ hình học gốc khi ở gần, khi xác định điểm yếu và phát hiện trúng đòn. Cấu hình thấp dùng ít mặt hơn ở đá và vách núi Sơn Môn, địa hình mặt biển và cây rừng. Không giảm quân để đạt chỉ tiêu. Ảnh đo toàn cảnh ở cùng mốc thời gian, hạt giống 39 và lệnh Tiến công. Bản trước đã có mặt mới. Chênh lệch có thể gồm cả thay đổi số địch còn sống do luật mới của Kiếm Tiên và Huyền Vũ.

| Cảnh 844 × 390, chất lượng thấp | Tam giác trước | Sau | Giảm | Lượt vẽ sau |
|---|---:|---:|---:|---:|
| [Sơn Môn](after-mobile-immortal.png) | 356.380 | 281.162 | 21,1% | 100 |
| [Hải Long Quan](after-mobile-dragon.png) | 329.816 | 269.666 | 18,2% | 132 |
| [U Minh Cốc](after-mobile-tiger.png) | 362.084 | 235.346 | 35,0% | 74 |
| [Thiên Tiên Đài](after-mobile-phoenix.png) | 248.764 | 209.752 | 15,7% | 78 |
| [Ma Vực](after-mobile-turtle.png) | 304.628 | 275.036 | 9,7% | 98 |

- 664 kiểm thử đạt trên 69 tệp. TypeScript và Vite dựng thành công. Tệp JS chính 499,40 kB trước gzip. Chưa phát hành.
- Dùng kịch bản Playwright riêng để đặt và giữ thời điểm đợt 6, ghi số liệu WebGL và kiểm tra độ biến thiên ảnh, mã lượt chạy, lỗi trình duyệt. [Danh sách 14 cảnh](manifest-after.json) gồm hai cỡ màn hình × năm trận và hai góc trong điện. Máy tính 1440 × 810 có tối đa 508.749 tam giác và 154 lượt vẽ trong các ảnh này.
- Chrome mở bản dựng không có công cụ thử nghiệm. Đã chuyển ba lựa chọn độ khó, vào trận Thường, bắn từ 30 xuống 29 viên, mở điện, phóng to, xoay bằng phím và kéo cảm ứng, xem tuyệt kỹ, đổi thẻ, thu về và tiếp tục trận. [Góc nghiêng](production-mobile-side.png) · [Hoạt cảnh](production-desktop-art.png).
- Mẫu 3 giây đầu trận trên Intel UHD 770 có 67,9 FPS ở 1280 × 720 và 68,2 FPS khi giả lập 844 × 390. P39 cùng máy lần lượt 67,6 và 68,4 FPS. Không có bằng chứng FPS tăng rõ rệt. Mốc 300.000 tam giác được kiểm ở năm ảnh cố định, chưa bảo đảm mọi khung hình hoặc các trận trùm. Chưa đo thiết bị Android hoặc iPhone thật.

## Chạy lại bản hiện tại

Mở máy chủ bằng `npm run dev` tại cổng 5173, sau đó chạy các lệnh sau. Các ảnh và dữ liệu trước thay đổi là mốc lịch sử, không tạo lại bằng mã hiện tại. Kịch bản kiểm tra bản dựng đọc thêm thư mục dist của P39 nếu có.

```sh
npm test -- --maxWorkers=3
npm run build -- --outDir artifacts/p40/dist
node p40-face.mjs
node p40-sim.mjs --campaign
node p40-qa.mjs
node p40-verify.mjs
node p40-gallery.mjs
```
