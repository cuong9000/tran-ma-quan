# P34 · Đại chiến trường

[Chơi trên máy](http://127.0.0.1:5173/) · [Chuẩn bị](mobile-briefing.png) · [Lượt hai](desktop-second.png) · [Tiếp tế](mobile-regroup.png) · [Trùm cuối](desktop-boss.png)

## Tổ chức chiến dịch

Trận mới ở cả năm vùng có 10 đợt và 40 lượt tiến công. Mục tiêu là 10–12 phút chiến đấu ở mức Thường, tính cả 8 giây tập kết đầu trận. Thời gian chọn thẻ, tạm dừng, xem Chỉ huy và ở trại được loại khỏi đồng hồ. Trại vẫn mở sau đợt 3, 6 và 9.

| Đợt | Giây dự kiến | Lượt | Trọng tâm |
|---|---:|---:|---|
| 1 | 30 | 3 | Giữ tuyến, chống đánh cánh |
| 2 | 40 | 3 | Đón tiếp viện và đợt quân đông |
| 3 | 45 | 3 | Chặn địch bay và quân hai cánh |
| 4 | 50 | 4 | Đối đầu Ma Tướng |
| 5 | 70 | 4 | Tiểu tướng và Hộ Pháp |
| 6 | 55 | 4 | Đánh chặn Tế Sư hồi máu |
| 7 | 65 | 4 | Triệu Hồn Sư gọi tiếp viện |
| 8 | 75 | 5 | Quân nặng và Cuồng Chiến Tướng |
| 9 | 90 | 5 | Chặn Phá Thành Tướng khi tổng tiến công |
| 10 | 120 | 5 | Bốn lượt hộ vệ, sau đó trùm xuất hiện |
| **Tổng** | **640** | **40** | **10 phút 40 giây trước khi rút ngắn** |

Ở các đợt 1–9, giữ thành qua các lượt là điều kiện chuyển đợt. Hạ đủ quân theo tiến độ rút ngắn mỗi lượt tối đa 0,8 giây. Hạ mục tiêu dẫn đầu được đánh dấu trong luật đội hình hoặc tiểu tướng có thể rút ngắn thêm tối đa 0,85 giây. Các đòn diện rộng không làm mất lượt tiếp theo. Khoảng tiếp tế 3 giây giữa hai lượt tạm ngắt luồng tiếp viện thông thường, hồi 8 linh lực và giảm 65% sát thương vào thành. Quân đang áp sát vẫn nguy hiểm.

Từ đợt 4, mỗi đợt có một lượt tướng tiên phong. Ma Tướng tăng sức đánh vào thành, Hộ Pháp giảm sát thương cho đồng đội, Tế Sư hồi máu, Triệu Hồn Sư gọi tiếp viện, Cuồng Chiến Tướng tăng tốc tiếp viện và Phá Thành Tướng đánh mạnh. Đóng băng tạm ngắt khả năng hỗ trợ. Đợt 10 có Ma Tướng trước khi trùm ra trận. Trùm phản công ở 75%, 50% và 25% máu, bên cạnh các chiêu riêng của từng vùng. Người chơi có thể hạ trùm ngay hoặc thủ qua lượt cuối và đạt số địch cần hạ trong riêng đợt 10. Nếu hết lượt mà còn thiếu chỉ tiêu, trận tiếp tục cho đến khi đủ mạng, hạ trùm hoặc thất thủ.

[Luật lượt và hệ số](../../src/battlePlan.ts) dùng đội hình chính của từng vùng, kèm [quân tiếp viện và biến cố](../../src/omens.ts). Ví dụ Hải Long Quan có thuyền, thủy quái, Hải Ưng và Lôi Ưng. Sơn Môn có Lang Kỵ, Ngưu Ma và Huyết Ưng. Mỗi vùng có hệ số riêng cho sát thương thành, chiến lợi phẩm và [Ma Hồn](../../src/command.ts). Giữ nguyên giá gọi trợ thủ và thời gian hồi phép.

## Lưu và tiếp tục

[Bản lưu](../../src/save.ts) vẫn là v2. Chỉ trận mới P34 có cờ battle. **Tiếp tục** từ trại P33 dùng chỉ tiêu cũ đến khi kết thúc. **Chơi mới** áp dụng P34 và khi đến trại sẽ thay mốc lưu cùng vùng và độ khó. Giữ [kỷ lục](../../src/honours.ts) riêng để thời gian ngắn từ P33 không chiếm kỷ lục P34.

## Kết quả mô phỏng

Lượt cuối dùng cùng quy tắc điều khiển của bot P32, bước điều khiển 0,1 giây. Bốn kiểu chơi gồm mới, nỏ, pháo và chỉ huy. Ở mức Thường, mỗi vùng có 5 hạt giống × 4 kiểu chơi. Mỗi mức cao dùng một hạt giống × 4 kiểu chơi × 5 vùng. Đây là mẫu kiểm tra nhịp và tiến độ. Chưa thể suy ra tỷ lệ thắng ngoài thực tế.

| Vùng ở mức Thường | Thắng / trận | Trung vị khi thắng |
|---|---:|---:|
| Sơn Môn | 20/20 | 10 phút 22 giây |
| Hải Long Quan | 18/20 | 10 phút 25 giây |
| U Minh Cốc | 19/20 | 10 phút 14 giây |
| Thiên Tiên Đài | 18/20 | 10 phút 16 giây |
| Ma Vực | 20/20 | 10 phút 17 giây |

- [100 trận Thường](sim-normal.json) có 95 trận thắng, đều đi đủ 40 lượt trong 607,93–648,67 giây. Trung vị 617,7 giây. Có 13 lần hạ trùm và 82 lần thủ đủ thời lượng kèm chỉ tiêu. Cả 13 lần hạ trùm đều ở Hải Long Quan. Cần thêm người chơi thử cách đánh trùm ở bốn vùng còn lại.
- [40 trận ở hai mức cao](sim-trials.json) có 11/20 trận thắng ở Ác Mộng và 2/20 ở Thiên Kiếp. Không có trận lỗi hoặc vượt giới hạn 1.100 giây. Tiếp tục theo dõi độ khó Thường vì bot thắng phần lớn số trận.

## Kiểm tra trình duyệt

[Kịch bản](../../p34-qa.mjs) mở hai hồ sơ riêng trên Chrome. Kiểm tra bắn bằng chuột và nút cảm ứng, chuyển lượt, tiếp tế, tạm dừng, [trại 3](desktop-camp.png), tải lại và [vào đợt 4](mobile-restored.png). Kịch bản tăng tốc đồng hồ của bản phát triển để đi tới trại. [Trùm](mobile-boss.png) và [luật cũ](mobile-classic.png) dùng dữ liệu trại dựng riêng. [Bản dựng máy tính](desktop-production.png) và [bản dựng cảm ứng](mobile-production.png) được mở từ sảnh, kiểm tra phát bắn đầu và xác nhận không có công cụ thử. Xem [18 kết quả](qa.json) và [danh mục](manifest.json).

Lượt kiểm tra này không bao gồm điện thoại thật, đo FPS hay chơi thủ công trọn năm chiến dịch. Chưa phát hành lên hosting.

## Chạy lại

Chạy từ thư mục gốc. Khi thử Chrome, giữ Vite tại cổng 5173 hoặc đặt biến TMQ_URL tới máy chủ phát triển có dấu gạch chéo cuối.

```powershell
npm.cmd test -- --maxWorkers=3
npm.cmd run build -- --outDir artifacts/p34/dist
node p34-sim.mjs --profiles all --runs 5 --name normal
node p34-sim.mjs --mode nightmare,calamity --profiles all --name trials
node p34-qa.mjs
```
