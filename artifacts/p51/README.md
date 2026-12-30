# P51 · Thành & Phép 3D

[Chơi thử tại trại đợt 5](http://127.0.0.1:5186/?preview=training) · [Video thao tác](thanh-va-phep.webm) · [Toàn cảnh](desktop-overview.jpg) · [Cận cảnh trên điện thoại ngang](phone-power.jpg) · [Nâng bậc thành công](desktop-success.jpg)

Bản chơi thử dùng 415 Kim Nguyên và tách khỏi tiến trình đã lưu. Để mở lại sau khi tắt máy chủ, chạy `npm run dev -- --host 127.0.0.1 --port 5186` rồi dùng đường dẫn trên.

## Cách sử dụng

Trong trại, mở **Thành & Phép** để xem cổng thành và bốn công trình. Chạm hoặc nhấn phím 1 đến 5 để đến gần từng nhánh. Chọn lại để phát lại minh họa 3,2 giây. Nút **Toàn cảnh** hoặc Esc đưa camera về cổng. Chế độ giảm chuyển động chuyển cảnh trực tiếp và tắt hoạt cảnh.

| Nhánh | Minh họa miễn phí | Kết quả nâng một bậc |
| --- | --- | --- |
| [Tường thành](desktop-walls.jpg) | Khiên lục giác lan từ cổng sang hai cánh | Thêm 150 máu hiện tại và tối đa |
| [Tu bổ](desktop-repair.jpg) | Búa đánh xuống đe ở lò rèn | Mỗi lần sửa hồi thêm 75 máu, tối đa bằng giới hạn của thành |
| [Linh lực](desktop-mana.jpg) | Tinh thể và dòng năng lượng từ đài nước | Thêm 20 linh lực hiện tại và tối đa |
| [Pháp lực](desktop-power.jpg) | [Sét](desktop-power.jpg), [hỏa cầu](desktop-fire.jpg) và [kiếm](desktop-swords.jpg) đánh bia | Cộng 15 điểm phần trăm sát thương kỹ năng |
| [Hồi chiêu](desktop-haste.jpg) | Vòng thiên văn chuyển động quanh lõi sáng | Thêm 10 điểm phần trăm giảm hồi chiêu |

Chỉ nút **Nâng bậc** mới thực hiện giao dịch. Trong 2,6 giây sau khi mua, bảng xác nhận hiện tên, bậc vừa nhận và chỉ số trước → sau. Ánh sáng, hạt vàng, dấu bậc và âm thanh báo thành công. Bảng thông tin tiếp tục hiển thị bậc kế tiếp hoặc trạng thái tối đa. [Tiến hóa vũ khí](build-forge.jpg) cũng hiện tên và bậc vừa nhận.

Trang trí tại từng công trình thay đổi theo bậc. Trại và chiến đấu dùng chung dữ liệu nâng cấp. Trên [bệ bắn](build-battle-coast.jpg), nẹp vàng thể hiện bậc tường, đá cam và xanh lam cho Tu bổ và Linh lực, tím và vàng cho Pháp lực và Hồi chiêu. Các dấu bậc được khảm vào trụ sẵn có để giữ nguyên tầm ngắm. Giữ nguyên giá, chỉ số và định dạng lưu.

## Kiểm tra

- `npm test` đạt 816/816 kiểm thử trong 87 tệp. `npm run build` hoàn tất kiểm tra TypeScript và đóng gói Vite.
- `node p51-qa.mjs` kiểm tra 5 kích thước bằng Chrome. Có chuột, phím tắt, cảm ứng giả lập, VI/EN và giảm chuyển động. [Kết quả](checks.json) · [Dọc 390 × 844](portrait-overview.jpg) · [Đủ ba bậc](phone-max.jpg) · [Thiếu 65 Kim Nguyên](phone-insufficient.jpg) · [Giảm chuyển động](compact-success.jpg).
- `node p51-release.mjs` dùng bản đóng gói và dữ liệu trại thử trong hồ sơ Chrome tạm. Đã mua, tải lại, đối chiếu số dư, bậc và vào đợt 7 ở cả năm quan trên máy tính. Lặp lại Hải Long Quan với cảm ứng và giao diện tiếng Anh. [Kết quả](release.json) · [Bản EN](build-phone-power.jpg).
- `node p51-motion.mjs` quay trực tiếp khi game đang chạy. [Dữ liệu theo thời điểm](motion.json) ghi riêng ba pha Pháp lực, thông báo mua Pháp lực và nâng Tường thành. Video không thu âm.
- Ở khung toàn cảnh 1440 × 810, bộ đếm renderer ghi 89 lượt vẽ và 194.926 tam giác. Các con số này chỉ mô tả khung hình được lấy mẫu. Chưa đo FPS trên điện thoại thật hoặc phát hành lên hosting.
