# P39 · Tuyệt kỹ và chiến thuật thần thú

[Chơi trên máy](http://127.0.0.1:5173/) · [So sánh ảnh và xem 5 video](http://127.0.0.1:5173/artifacts/p39/index.html) · [15 khung hình](motion/contact.png) · [Bản dựng](production.png) · [Màn hình nhỏ](production-compact.png)

Trong Liên chiến, nhấn **C** hoặc chạm **Thẻ** để vào điện. Chọn thần thú và bấm **Xem tuyệt kỹ** bên trái. Nút **Xem kỹ năng** bên phải vẫn diễn đòn đánh thường. Bấm lại để dừng hoặc chọn thẻ khác. Cả hai chế độ đều dùng được khi chưa đủ Ma Hồn. Đồng hồ trận đấu dừng trong lúc xem.

## Lối đánh và tuyệt kỹ

| Thần thú | Chọn mục tiêu | Thay đổi trong trận |
|---|---|---|
| [Thanh Long](motion/dragon.webm) | Ưu tiên quân bay và địch gần hai mục tiêu khác trong bán kính 24 | Lượn theo đường bay, sét cuộn quanh thân khi có khiên. Hiệu ứng tắt khi mất hết 720 điểm khiên hoặc sau 6 giây. |
| [Bạch Hổ](motion/tiger.webm) | Săn trùm, hướng cú vồ về phía mục tiêu | Vồ, quét ngang rồi cắn. Khi Cuồng Nộ, vệt vuốt vàng đi theo thân, nhịp đánh tăng và hút máu trong 7 giây. |
| [Chu Tước](motion/phoenix.webm) | Tìm cụm có tối đa bốn địch phụ trong bán kính 12 | Hạ mình rồi vươn cánh phá kén lửa, hồi sinh một lần với 35% HP. |
| [Huyền Vũ](motion/turtle.webm) | Ưu tiên đối thủ đang tấn công mình ở gần | Hạ thấp mai, thu chân, dựng giáp xanh và giảm thêm 80% sát thương trong 5 giây. |
| [Kiếm Tiên](motion/immortal.webm) | Ưu tiên địch còn tối đa 30 HP | Tung tám kiếm, vệt phản kích hướng đến tọa độ trúng đòn của tối đa tám địch trước khi chúng bị thu hồi. |

Lệnh **Tập trung** có quyền ưu tiên. Khi tự chọn, thần thú bám mã định danh của địch trong lúc lấy đà và kiểm tra lại lúc ra đòn. Thanh Long và Chu Tước chỉ so sánh cụm quanh sáu ứng viên có điểm tốt nhất để giới hạn chi phí khi quân đông. Va chạm vẫn tính theo mục tiêu và nhịp đánh. Điểm vuốt, răng và các vệt sáng khớp với hoạt ảnh, chưa mô phỏng va chạm vật lý từng chi.

Giữ nguyên chi phí, HP, giáp, sát thương cơ bản, thời gian gọi 30 giây và hồi chiêu 45 giây của lần gọi mới. Giữ ngưỡng tự kích hoạt một lần ở 30% HP trở xuống nếu còn sống, riêng Chu Tước kích hoạt khi cạn HP. Bản xem thử cô đọng trong 2,44 giây. Chế độ giảm hiệu ứng giữ tư thế minh họa trong điện. Âm báo trong trận dùng lại âm thanh sẵn có.

## Đợt 6 ở năm vùng

[Mô phỏng](sim.json) dùng chiến dịch mới, hạt giống 39, 200 địch đã hạ, tháp cấp 1, lệnh Tiến công, không có người chơi bắn hỗ trợ. Gọi ở giây 16 tại Hải Long Quan và giây 10 tại bốn vùng còn lại. Mỗi tổ hợp chạy một lần. Bảng ghi số giây trợ chiến, 30 là hết thời gian và số nhỏ hơn là bị hạ.

| Thần thú | Sơn Môn | Hải Long Quan | U Minh Cốc | Thiên Tiên Đài | Ma Vực | Kích hoạt |
|---|---:|---:|---:|---:|---:|---:|
| Thanh Long | 30 | 14,6 | 30 | 17,9 | 30 | 4/5 |
| Bạch Hổ | 17,4 | 30 | 24,4 | 18,6 | 24,9 | 5/5 |
| Chu Tước | 30 | 13,7 | 20,1 | 12,2 | 30 | 4/5 |
| Huyền Vũ | 25,3 | 30 | 30 | 30 | 30 | 5/5 |
| Kiếm Tiên | 13,4 | 16,2 | 14,7 | 18,1 | 19,8 | 5/5 |

15/25 lượt bị hạ sớm, 10/25 trụ đủ thời gian. Thanh Long và Chu Tước tại Ma Vực không cần dùng tuyệt kỹ. Kiếm Tiên phản kích đủ 8 đối thủ ở cả 5 vùng nhưng đều bị hạ sớm. Cần so sánh thêm với các lệnh khác, nhiều hạt giống, độ khó và người chơi hỗ trợ trước khi cân chỉnh.

## Kiểm thử

- TypeScript và Vite dựng thành công. 657 kiểm thử đạt trên 68 tệp, gồm chọn mục tiêu, thay lệnh, thu hồi quái, điểm chạm vuốt và răng, vỡ khiên và giải phóng hiệu ứng.
- [20 cảnh Chrome](qa.json) trên bản phát triển gồm 5 thần thú trong điện và ngoài trận, 1152 × 648 bằng bàn phím và 844 × 390 bằng cảm ứng giả lập. Đặt trước đợt và tua tới gần thời điểm kích hoạt. Quái gây sát thương theo luật game. Xem thử không thay đổi Ma Hồn hoặc đồng hồ trận.
- [Dữ liệu video](motion/qa.json) ghi liên tục từ trước khi kích hoạt đến sau khi hết hiệu ứng. Video không tiếng, gồm cảnh 3D kèm bảng HP, điểm khiên và trạng thái vẽ từ dữ liệu từng khung hình. Ảnh chiến đấu cho thấy giao diện thật.
- [Kiểm tra bản dựng và phát lại](production.json) mở trận và vào điện khi không có công cụ kiểm thử của bản phát triển, xem Chu Tước rồi thử cả 5 nút ở 568 × 320 khi bật giảm chuyển động. Kiểm tra 20 ảnh, phát 5 video tới cuối và lấy 3 khung hình mỗi video. Chưa chơi đủ chiến dịch trên bản dựng.
- Trong các ảnh trận ở cấu hình thấp, toàn cảnh có 221.352–356.778 tam giác. Ba cảnh vượt mốc tham khảo 300.000, gồm Kiếm Tiên tại Sơn Môn, Thanh Long tại Hải Long Quan và Bạch Hổ tại U Minh Cốc. Chưa đo FPS hoặc bộ nhớ trên điện thoại thật. Chưa kiểm âm trên thiết bị thật. Chưa đưa lên GitHub hay hosting.

## Chạy lại

Chạy máy chủ phát triển tại cổng 5173 bằng `npm run dev`. Các lệnh sau dùng Chrome cài trên máy. Có thể đặt biến `TMQ_URL` trỏ tới địa chỉ máy chủ kết thúc bằng dấu gạch chéo.

```sh
npm test -- --maxWorkers=3
npm run build -- --outDir artifacts/p39/dist
node p39-sim.mjs
node p39-qa.mjs
node p39-verify.mjs
```
