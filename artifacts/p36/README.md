# Trấn Ma Quan · P36 · Thần Thú Thức Tỉnh

[Chơi trên máy](http://127.0.0.1:5173/) · [So sánh các trạng thái và xem video](http://127.0.0.1:5173/artifacts/p36/index.html) · [Bốn ảnh tham chiếu](../../assets/concepts/p36-bach-ho/index.html)

Từ Liên chiến, nhấn **C** hoặc chạm tinh thể tím, chọn thẻ và bấm **Xem kỹ năng**. Xem thử không tiêu Ma Hồn. **Triệu hồi** hoặc các phím **1–5** gọi trợ thủ vào trận. Chi phí, mục tiêu, sát thương, thời gian trợ chiến, hồi chiêu và độ dài các đợt được giữ nguyên.

## Hướng mỹ thuật đã chọn

- **01 · Điện ảnh**. Điều chỉnh ánh sáng chính, viền và bóng tiếp xúc. Phân biệt độ nhám của lông, men, đồng và chỉ vàng. Các sợi lông ở cấu hình cao gắn vào tiết diện lưới chuyển động.
- **02 · Tiên hiệp**. Dùng giáp viền vàng nhiều lớp, bờm và họa tiết riêng theo hệ. Giữ chân dung thẻ và phông điện P35.
- **03 · Thức tỉnh**. Ánh sáng theo vị trí từng bộ phận của mô hình. Mỗi lần ra đòn, trang bị mở dần, phát sáng rồi khép lại.

| Trợ thủ | Trong điện | Thức tỉnh | Trong trận |
|---|---|---|---|
| Bạch Hổ | [Bờm bạc, mắt băng, giáp vân mây](desktop-tiger-view.png) | [Giáp mở, ấn trán, viền vàng và vuốt](desktop-tiger-skill.png) | [Vồ mục tiêu](motion/tiger.webm) |
| Thanh Long | [Vảy và sừng viền vàng](desktop-dragon-view.png) | [Điện xanh tụ giữa hai sừng](desktop-dragon-skill.png) | [Sét lan](motion/dragon.webm) |
| Chu Tước | [Hai lớp lông cánh và đuôi](desktop-phoenix-view.png) | [Lông lửa xòe ở cổ cánh](desktop-phoenix-skill.png) | [Bổ xuống](motion/phoenix.webm) |
| Huyền Vũ | [Mai đá và giáp diềm](desktop-turtle-view.png) | [Phiến mai nâng lên, khe phát sáng](desktop-turtle-skill.png) | [Linh xà và kết giới](motion/turtle.webm) |
| Kiếm Tiên | [Giáp vai và vạt áo](desktop-immortal-view.png) | [Năm lưỡi kiếm xòe sau lưng](desktop-immortal-skill.png) | [Phi kiếm](motion/immortal.webm) |

Trong trận, mô hình hiện dần trong 0,43 giây. Mỗi nhịp tích lực bắt đầu trước đòn đánh 0,43 giây và đạt đỉnh trong 0,07 giây cuối. Ánh sáng giữ đỉnh thêm 0,075 giây sau khi trúng đích, hạ về mức chờ sau 0,53 giây. Chế độ giảm chuyển động giữ mức sáng cố định. Trên bệ, hoạt cảnh dài 1,68 giây và có thể hủy bằng nút xem kỹ năng.

## Triển khai và giới hạn

- Lưới, tiết diện và vật liệu trong `src/guardianModels.ts`, `guardianTiger.ts`, `guardianFaces.ts`, `guardianSculpt.ts`. Khung xem trong `guardianPreview.ts`. Nhịp ra đòn trong `guardianFx.ts`. Các điểm sáng ở `guardianLight.ts` dùng chung một lần vẽ, kiểm tra độ sâu và không thêm đèn động vào chiến trường. Giữ đường truyền hậu kỳ và hiệu ứng đánh trúng hiện có.
- Công cụ kiểm tra báo `TRIPO_API_KEY=MISSING`. Dùng mô hình Three.js dựng bằng mã và texture P35. Không tạo tác vụ Tripo. Phần lông, giáp và vải vẫn chuyển động theo khớp và công thức. Ảnh tham chiếu 2D chi tiết hơn lưới trong game, nhất là khi phóng lớn.
- Video ghi canvas khi đồng hồ game chạy. Phần giao diện HTML và âm thanh không nằm trong video. Cảnh thử đặt trước đợt, vùng và số Ma Hồn để so sánh. Không chơi lại toàn bộ chiến dịch. Chưa đo FPS điện thoại thật hoặc phát hành lên máy chủ.

## Kiểm tra

597 kiểm thử trong 65 tệp, gồm 25 kiểm thử thần thú. Có kiểm tra vuốt trúng mục tiêu di chuyển, mất mục tiêu, chạm đích, tạm dừng, giảm chuyển động, thu hồi tài nguyên và nhịp ánh sáng qua hai lần ra đòn. TypeScript và bản dựng Vite đạt.

[45 cảnh](manifest.json) · [Kết quả Chrome](qa.json) · [Dữ liệu quay](motion/qa.json) · [Ba thời điểm của mỗi đòn](motion/contact.png) · [Bản dựng và phát lại](production.json)

Chrome đã thử bàn phím, chuột, cảm ứng mô phỏng, đổi chất lượng, thao tác xoay, phóng to, xem thử và triệu hồi. Bản dựng mở từ sảnh, không có móc kiểm thử. Năm video đã phát lại tại ba mốc chuẩn bị, trúng đích và hồi thế. Không ghi nhận lỗi JavaScript hoặc tải tài nguyên trong lượt kiểm tra.

| Cấu hình | Lệnh vẽ | Tam giác | Hình học | Texture |
|---|---:|---:|---:|---:|
| P35 máy tính | 183 | 624.595 | 138 | 42 |
| P36 máy tính | 184 | 626.665 | 140 | 42 |
| P35 cảm ứng giả lập | 122 | 314.647 | 135 | 25 |
| P36 cảm ứng giả lập | 123 | 315.257 | 137 | 25 |

Mỗi cột lấy cực đại riêng trong năm ảnh trúng đòn ở mỗi cấu hình. [Cảnh Chu Tước tại Hải Long Quan](mobile-phoenix.json) vượt mốc tham khảo 300.000 tam giác cho toàn cảnh trên cấu hình thấp. P35 đã vượt mốc này. P36 tăng thêm 610 tam giác ở mức cao nhất của cấu hình đó.

## Đánh giá trực quan

Thang nội bộ 0–3, đối chiếu ảnh chiến đấu và video với P35.

| Hạng mục | P35 | P36 | Quan sát |
|---|---:|---:|---|
| Mỹ thuật | 2 | 2 | Cùng kiểu viền giáp, màu năng lượng phân biệt theo hệ |
| Trợ thủ | 2 | 2 | Nhận ra tư thế thức tỉnh, vẫn thấy các khớp ở cự ly gần |
| Địch | 2 | 2 | Đội hình đông có thể che chân trước của Bạch Hổ |
| Tương tác | 3 | 3 | Tách xem thử và gọi thật, giữ phản hồi chi phí |
| Chiến trường | 2 | 2 | Giữ năm vùng cũ |
| Vật liệu | 2 | 2 | Phân biệt lông, men và kim loại, vảy vẫn nhỏ khi nhìn xa |
| Ánh sáng | 2 | 2 | Thêm ánh sáng cục bộ, bóng bệ là bóng mô phỏng |
| Hiệu ứng | 2 | 2 | Nhìn rõ lúc tích lực, ánh sáng hạ sau va chạm |
| Giao diện | 3 | 3 | Giữ bố cục và điều khiển cũ |
| Hiệu năng | 2 | 2 | Có số liệu dựng hình, thiếu số đo từ máy thật |

## Chạy lại

Chạy Vite ở cổng 5173 hoặc đặt TMQ_URL. Ba kịch bản P33 ghi kết quả vào thư mục P36, giữ nguyên bằng chứng P35.

```powershell
npm.cmd test -- --maxWorkers=3
npm.cmd run build -- --outDir artifacts/p36/dist
node p33-qa.mjs
node p33-motion.mjs
node p33-verify.mjs
```
