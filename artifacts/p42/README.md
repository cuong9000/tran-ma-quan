# P42 · Vọng lâu hộ thành

[Mở trang xem ảnh](http://127.0.0.1:5173/artifacts/p42/index.html) · [Ảnh ý tưởng](../../assets/concepts/p42-thap-canh/README.md) · [Vào trận](http://127.0.0.1:5173/)

## Góc nhìn và chiến đấu

**Khi nhìn thẳng, cả hai vọng lâu đều nằm ngoài khung hình.** Xoay trái thấy tháp trái, xoay phải thấy tháp phải. Tháp và cung thủ vẫn chiến đấu khi ở ngoài tầm nhìn. Bố cục này thay thế góc chính diện trong ảnh ý tưởng ban đầu. Hai chòi đèn ngoài cầu tàu Hải Long Quan cũng đã đổi thành đèn báo thấp.

Hai vọng lâu nằm ở đầu hai đoạn tường đá chạy ngang sang hai bên cổng. Vị trí, độ cao, góc đặt và màu đá được chọn cho từng chiến trường. Hải Long Quan có lầu cổng cao nên mái được nâng thêm 0,42 đơn vị. Mỗi tháp giữ nguyên vị trí khi xoay, phóng to, đổi tỷ lệ màn hình hoặc chuyển cấu hình đồ họa. Khi mục tiêu ở gần tâm ngắm, phần tường hoặc tháp nằm giữa camera và địch mờ đi cục bộ.

[Nhìn thẳng](desktop-coast.jpg) · [Quay trái 63°](desktop-coast-left.jpg) · [Quay phải 63°](desktop-coast-right.jpg) · [Nhìn xuống bãi](desktop-beach.jpg) · [Ngắm trên trời](desktop-sky.jpg) · [Ngắm gần tháp phải](desktop-zoom.jpg) · [Màn hình dọc](mobile-portrait.jpg)

![Nhìn thẳng tại Hải Long Quan](desktop-coast.jpg)

![Quay phải tại Hải Long Quan](desktop-coast-right.jpg)

Hai cung thủ có từ đầu trận Liên chiến. Lệnh xây tháp sau đợt 3, 6 và 9 nâng cấp chung hai bên. Cấp I có huy hiệu và ngọc nỏ, cấp II thêm tầng mái, cấp III có chóp và sừng mái. Linh Tiễn, Lôi Điện, Hỏa Diệm và Băng Phong có ngoại hình riêng. Vẫn có thể dùng lượt xây cho Trận Hộ Thành.

- Cung thủ xoay, kéo dây, giật nỏ rồi nạp tên. Mỗi phát ghi nhận vị trí đầu nỏ trong cảnh 3D. Khi địch di chuyển, đầu tên bám theo mục tiêu đến hết 0,4 giây bay. Đổi góc nhìn hoặc nạp tên không dịch điểm xuất phát.
- Viên đạn thường gây 9 sát thương và dùng thời gian chờ 2,8 giây khi phòng thủ hoặc 2,1 giây khi tiến công. Cả hai tháp dùng chung một nhịp 2 giây, luân phiên điểm bắn, gây 18 × cấp tháp trước hiệu ứng nguyên tố. Chọn mục tiêu, tầm bắn, cấp xây và định dạng lưu trận giữ nguyên.
- Khi máu thành xuống 75%, 50% và 25%, đá nứt rồi các đoạn lan can vỡ và bốc cháy. Cung thủ khom người khi thành mất máu. Mức hư hại phụ thuộc máu chung. Sửa thành khôi phục công trình. Cấu hình giảm chuyển động giữ vết nứt và ẩn lửa, mảnh vỡ.

[Chờ địch](desktop-ready.jpg) · [Khai hỏa](desktop-release.jpg) · [Đường sét](desktop-flight.jpg) · [Quay giữa đường bay](desktop-mid-turn.jpg) · [Nạp tên](desktop-reload.jpg) · [Đổi bên](desktop-opposite.jpg) · [Thành còn 20%](desktop-damage.jpg)

## Kiểm tra

- 690 kiểm thử trong 73 tệp đạt. TypeScript, Vite và kiểm tra 59 tệp phát hành đạt. Đã kiểm tra cấu trúc mô hình, gắn xương, giới hạn bộ đệm, vị trí nỏ, đường tên, nhịp sát thương và khôi phục dữ liệu.
- [Ảnh và dữ liệu trong trận](qa.json) dùng Chrome trên máy tính ở 1440 × 810, cảm ứng giả lập ở 844 × 390, thêm một góc dọc 390 × 844. Có 57 ảnh. Cả năm ải được kiểm tra ở ba góc thẳng, trái và phải. Kiểm thử hình học bao phủ tháp cấp 0 và 3 ở sáu tỷ lệ khung hình từ 390 × 844 đến 32:9. Cảnh thử dùng đồng hồ điều khiển được, có thêm đoạn chạy liên tục khi quỷ leo thành. Ảnh nâng cấp và hư hại đặt trước cấp tháp và máu. Đòn đầu và đòn đổi bên lấy trực tiếp từ bộ mô phỏng ở đợt 4.
- [Thử bản dựng cục bộ](production.json) vào Thiên Kiếp, bắt đầu đợt 1, bắn một phát bằng chuột hoặc nút chạm, kiểm tra đạn giảm từ 30 xuống 29, ngắm và nhả zoom bằng chuột phải hoặc nút cảm ứng, mở Chỉ huy rồi phóng to Kiếm Tiên và trở lại trận. Bản dựng không có công cụ điều khiển cảnh thử. Không ghi nhận lỗi trình duyệt hay tài nguyên tải thất bại.
- Trang xem ảnh có 31 lựa chọn cho mỗi chế độ. Đã thử chuyển ảnh, đổi thiết bị và dùng phím mũi tên ở hai chiều rộng 1440 và 390 px.

Rê chuột và vuốt sang phải đều xoay được 40,32° trong bài thử. Khi đó chỉ tháp phải nằm trong khung. Sau cú vuốt rất nhanh sang trái, máy quay đến góc trái 65,52° và chỉ thấy tháp trái. Trước khi sửa, Chrome đôi khi bỏ qua sự kiện bấm sau cú vuốt. Nút ngắm giờ xử lý khi nhấc ngón trong phạm vi nút và chặn sự kiện chuột trùng lặp. Thử lại cả hai tốc độ đều phóng to và nhả ngắm thành công trên Chrome cảm ứng giả lập.

## Tải đồ họa đợt 10

Bài thử dùng cảnh trùm Thiên Kiếp của P41 với Kiếm Tiên, tháp cấp II, trận pháp cấp I và kỹ năng F, G. Trên cấu hình thấp, hai tháp dùng một lượt vẽ với hai bộ xương riêng. Từng dòng ghi số lớn nhất trong chín mẫu từ 0 đến 3,15 giây. Đối chiếu [P41](../p41/profile-after.json) và [P42](profile.json), cả 45 mốc đều khớp về máu Kiếm Tiên và trùm, số địch, số đòn, lệnh và thời gian hồi F, G.

| Chiến trường | Tam giác | Lượt vẽ | Ảnh máy tính | Cảm ứng giả lập |
|---|---:|---:|---|---|
| Hải Long Quan | 279.764 | 134 | [Thẳng](desktop-coast.jpg) · [Trái](desktop-coast-left.jpg) · [Phải](desktop-coast-right.jpg) | [Xem](mobile-coast.jpg) |
| Sơn Môn | 296.533 | 150 | [Thẳng](desktop-mountain.jpg) · [Trái](desktop-mountain-left.jpg) · [Phải](desktop-mountain-right.jpg) | [Xem](mobile-mountain.jpg) |
| U Minh Cốc | 259.056 | 98 | [Thẳng](desktop-grove.jpg) · [Trái](desktop-grove-left.jpg) · [Phải](desktop-grove-right.jpg) | [Xem](mobile-grove.jpg) |
| Thiên Tiên Đài | 285.811 | 122 | [Thẳng](desktop-heaven.jpg) · [Trái](desktop-heaven-left.jpg) · [Phải](desktop-heaven-right.jpg) | [Xem](mobile-heaven.jpg) |
| Ma Vực | 277.220 | 138 | [Thẳng](desktop-abyss.jpg) · [Trái](desktop-abyss-left.jpg) · [Phải](desktop-abyss-right.jpg) | [Xem](mobile-abyss.jpg) |

Sơn Môn chạm ngưỡng 150 lượt vẽ ở một mẫu. Các phép đo dùng Intel UHD 770 và chỉ đại diện cho những khung hình đã lấy. Chưa đo trên Android hoặc iPhone thật, chưa chạy lại toàn bộ 240 chiến dịch dài của P41 và chưa phát hành lên hosting.

## Chạy lại

Chạy `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort` trong một cửa sổ. Ở cửa sổ khác, chạy các lệnh sau từ thư mục dự án.

```powershell
npm.cmd test -- --maxWorkers=3
npm.cmd run build
node ops/check-release.mjs
node p42-qa.mjs
node p41-qa.mjs --p42
node p41-verify.mjs --release --p42
Copy-Item -LiteralPath artifacts/p42/checks/release/production.json -Destination artifacts/p42/production.json
```
