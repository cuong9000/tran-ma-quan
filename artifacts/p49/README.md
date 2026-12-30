# P49 · Thần Thú Hộ Thành trên năm chiến trường

[Ảnh máy tính](desktop.jpg) · [Ảnh điện thoại giả lập](mobile.jpg) · [Huyền Vũ ở Sơn Môn](mobile-mountain.jpg)

Trong Liên chiến, nhấn **C** hoặc chạm **Chỉ huy**. Chọn thần thú rồi nhấn **Triệu hồi**. Các phím **1–5** trong bảng lần lượt gọi Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ và Kiếm Tiên. Mở lại bảng để ra lệnh hoặc nhấn **R** để thu hồi.

## Chơi thử cục bộ

Chạy `npm.cmd run dev -- --host 127.0.0.1 --port 5173`. Các liên kết này mở bảng triệu hồi ở đợt 4 với đủ Ma Hồn cho một lần gọi bất kỳ, không ghi vào trại của người chơi.

| Quan | Máy tính | Điện thoại giả lập |
| --- | --- | --- |
| [Hải Long Quan](http://127.0.0.1:5173/?pass=hai-long-quan&preview=guardians) | [Thanh Long](desktop-coast.jpg) | [Chu Tước](mobile-coast.jpg) |
| [Sơn Môn](http://127.0.0.1:5173/?pass=son-mon&preview=guardians) | [Bạch Hổ](desktop-mountain.jpg) | [Huyền Vũ](mobile-mountain.jpg) |
| [U Minh Cốc](http://127.0.0.1:5173/?pass=u-minh-coc&preview=guardians) | [Chu Tước](desktop-grove.jpg) | [Kiếm Tiên](mobile-grove.jpg) |
| [Thiên Tiên Đài](http://127.0.0.1:5173/?pass=thien-tien-dai&preview=guardians) | [Huyền Vũ](desktop-heaven.jpg) | [Thanh Long](mobile-heaven.jpg) |
| [Ma Vực](http://127.0.0.1:5173/?pass=ma-vuc&preview=guardians) | [Kiếm Tiên](desktop-abyss.jpg) | [Bạch Hổ](mobile-abyss.jpg) |

## Phạm vi

Năm quan vốn dùng chung bảng Chỉ huy, mô hình, kỹ năng và chi phí triệu hồi. P49 dùng Hải Long Quan làm chuẩn cho tỉ lệ hiển thị, độ cao và vị trí tuần phòng. Mỗi quan quy đổi theo góc nhìn thẳng và độ sâu chiến trường. Vị trí dùng chung cho mô phỏng và kết xuất, giữ cố định trong thế giới khi xoay hoặc ngắm. Khi về từ trại, thần thú trở lại đội hình của chính quan đang chơi.

Bạch Hổ và Huyền Vũ đứng trên quầng sáng phía trên hàng quân. Khi Bạch Hổ lao tới, quầng sáng thu lại để chân và nanh đến đúng mục tiêu. Giữ nguyên mức sát thương, thời gian trợ chiến tối đa 30 giây, hồi chiêu 45 giây và tốc độ nhận Ma Hồn riêng theo mật độ địch của từng quan. Giữ luật và thời gian cũ cho lượt gọi đang dở trên bản lưu đời trước.

## Kiểm tra

- `npm.cmd test` đạt 796/796 trong 81 tệp. Có 25 trường hợp ghép từng thần thú với từng quan, kiểm tra gọi, đánh, lưu, tải lại, ra lệnh và thu hồi. Kiểm tra thêm tỉ lệ, vị trí, hướng ngắm và giới hạn bộ đệm.
- `node p49-qa.mjs` ghi [40 mẫu trong trận](report.json) ở 0,26 / 0,68 / 1,46 / 2,17 giây sau khi gọi. Mỗi quan được kiểm tra ở 1280×720 bằng chuột và phím, 844×390 bằng cảm ứng giả lập. Mỗi cảnh có hai lượt ra đòn. Đã đối chiếu ảnh và chạy `python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p49/manifest.json` cho 10 cảnh.
- `node p49-demos.mjs` xác nhận [năm liên kết chơi thử](demos.json) mở được bảng và gọi Thanh Long bằng phím 1.
- `npm.cmd run build` và `node ops/check-release.mjs` đạt với 69 tệp. Bản đóng gói cục bộ được kiểm tra bằng `node p49-release.mjs` với [trại mẫu ở đợt 6](release.json) trong hồ sơ trình duyệt riêng.

Chưa thử điện thoại thật hoặc phát hành. Ảnh trình duyệt minh họa hai thần thú mỗi quan, kiểm thử tự động bao phủ cả năm.
