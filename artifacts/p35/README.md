# Thần Thú Điện · P35

[Vào game](http://127.0.0.1:5173/) · [Ảnh và năm video](http://127.0.0.1:5173/artifacts/p35/index.html) · [Sáu concept đã duyệt](../../assets/concepts/p35-than-thu-dien/index.html)

Trong Liên chiến, nhấn **C** hoặc chạm tinh thể tím. Chọn một thẻ để xem. Có thể kéo, dùng các phím mũi tên trên mô hình, phóng to và nhấn Home để đặt lại. **Xem kỹ năng** trình diễn tư thế và hiệu ứng trên bệ, không tiêu Ma Hồn. Bật giảm chuyển động sẽ hiển thị tư thế tĩnh. **Triệu hồi** hoặc phím **1–5** gọi trợ thủ trong 10 giây, hồi chiêu 16 giây tính từ lúc gọi.

| Trợ thủ | Trong điện | Khi triệu hồi |
|---|---|---|
| Thanh Long | [Thân lượn sóng, sừng, bờm và vảy](desktop-dragon-view.png) | [Sét đánh và lan tới hai địch](motion/dragon.webm) |
| Bạch Hổ | [Lông, mặt, nanh và giáp vai](desktop-tiger-view.png) | [Vồ vào vị trí quái ở thời điểm gây sát thương](motion/tiger.webm) |
| Chu Tước | [Khớp cánh, lông và đuôi](desktop-phoenix-view.png) | [Bổ xuống và thả lông lửa](motion/phoenix.webm) |
| Huyền Vũ | [Mai đá, linh xà và chân trụ](desktop-turtle-view.png) | [Linh xà ra đòn, kết giới gợn khi chặn sát thương](motion/turtle.webm) |
| Kiếm Tiên | [Kiếm, ấn tay, đai ngọc và tà áo](desktop-immortal-view.png) | [Ngự kiếm và phóng phi kiếm](motion/immortal.webm) |

## Phạm vi

- Dùng mô hình lưới Three.js tạo bằng mã với khớp chuyển động, vật liệu có phản sáng và hình khối khuôn mặt. Không có GLB gắn xương từ Tripo. Công cụ kiểm tra báo `TRIPO_API_KEY=MISSING`. Không có tác vụ Tripo chờ tải hoặc phát sinh chi phí Tripo.
- Phông thần điện tách từ mẫu giao diện đã duyệt. Chân dung lấy từ năm ảnh toàn thân. Các bản đồ màu lông, mặt hổ và mặt Kiếm Tiên được tạo riêng cho bề mặt lưới. Các ảnh gốc không thay thế mô hình 3D. Phông điện dùng chung cho năm trợ thủ.
- Di chuyển theo tọa độ mục tiêu trong lúc ra đòn, trở về vị trí bên sườn theo camera khi chờ. Bạch Hổ có một kiểu vồ. Chưa có chuỗi ngoạm, cào và gầm riêng hoặc mô phỏng lông và vải bằng vật lý. Sử dụng lại âm thanh có sẵn theo hướng mục tiêu. Không thay chi phí, số địch trúng đòn, sát thương hay thời gian các đợt P34.

## Bằng chứng

592 kiểm thử trong 65 tệp. Có thử mục tiêu di chuyển, mất mục tiêu, vuốt chạm đúng thời điểm và đường bay trước khi trúng đích. [45 cảnh](manifest.json) và [kết quả](qa.json) kiểm tra Chrome với chuột, phím, cảm ứng giả lập, giảm chuyển động, Ma Hồn, xoay, phóng to và diễn thử trên màn hình ngang và các bố cục bổ sung. Dùng cảnh thử thiết lập đợt và số Ma Hồn để lặp lại từng đòn. Bản dựng được mở từ sảnh và [kiểm tra riêng](production.json). [Video](motion/qa.json) lấy từ canvas chạy liên tục, không thu âm, không ghi giao diện HTML.

| Khoảng đo | Lệnh vẽ tối đa | Tam giác tối đa | Hình học | Texture |
|---|---:|---:|---:|---:|
| P33 máy tính | 186 | 618.069 | 139 | 37 |
| P35 máy tính | 183 | 624.595 | 138 | 42 |
| P33 cảm ứng giả lập | 124 | 311.884 | 136 | 20 |
| P35 cảm ứng giả lập | 122 | 314.647 | 135 | 25 |

Các cực đại lấy riêng theo cột trong năm ảnh trúng đòn của mỗi cấu hình. Cảnh Chu Tước tại Hải Long Quan vượt mốc tham khảo 300.000 tam giác trên cấu hình thấp. Chưa đo FPS trên điện thoại thật hoặc kiểm thử thủ công cả chiến dịch. Chưa phát hành.

Đánh giá trực quan nội bộ theo thang 0–3 của dự án, đối chiếu ảnh chiến đấu P33 và P35. Điểm dành cho bản chạy, không tính chất lượng tranh concept.

| Tiêu chí | P33 | P35 | Quan sát |
|---|---:|---:|---|
| Mỹ thuật | 2 | 2 | Nhận diện riêng từng hệ, độ chi tiết giữa tranh và lưới còn chênh |
| Trợ thủ | 1 | 2 | Tư thế và khối cơ rõ hơn, khớp vẫn dễ thấy khi phóng to |
| Quái | 2 | 2 | Giữ nguyên dấu cảnh báo, có thể che một phần Bạch Hổ khi quân đông |
| Tương tác | 2 | 3 | Phân biệt xem thử với gọi thật và phản hồi thiếu Ma Hồn |
| Chiến trường | 2 | 2 | Năm bối cảnh và đội hình cũ |
| Vật liệu | 1 | 2 | Hoa văn bề mặt, vảy, lông, vẫn còn mảng giáp phẳng |
| Ánh sáng | 2 | 2 | Ánh viền, bóng tiếp xúc mô phỏng ở bệ |
| Hiệu ứng | 2 | 2 | Đánh theo điểm tác động, phân biệt đường bay và va chạm |
| Giao diện | 2 | 3 | Nút xem và triệu hồi tách riêng, giữ rõ giá và trạng thái |
| Hiệu năng | 2 | 2 | Có số liệu dựng hình, thiếu đo máy thật |

## Chạy lại

Các kịch bản Chỉ huy có sẵn từ P33 đã chuyển đầu ra sang P35. Giữ máy chủ Vite tại cổng 5173 hoặc đặt TMQ_URL. Bản dựng kiểm tra lưu riêng để tránh thay bản dist cũ.

```powershell
npm.cmd test -- --maxWorkers=3
npm.cmd run build -- --outDir artifacts/p35/dist
node p33-qa.mjs
node p33-motion.mjs
node p33-verify.mjs
```
