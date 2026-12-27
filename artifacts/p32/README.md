# P32 · Thử thách thủ thành

[Mở báo cáo cục bộ](http://127.0.0.1:5190/artifacts/p32/) · [Thiết kế](design.md) · [Số liệu cuối](sim/summary.json) · [Lượt hiệu chỉnh](sim/calibration.json)

Trong **Bản đồ thế giới**, chọn một vùng và bấm **Xuất trận**. Ba nút độ khó nằm dưới vũ khí. Nếu đã có mốc ở mức vừa chọn, bạn có thể **Tiếp tục** sau đợt 3, 6 hoặc 9. Chơi lại từ đầu chỉ thay thế mốc cùng vùng và độ khó khi vượt trại đầu tiên. Mỗi trận mới dùng một hạt giống. Tiếp tục từ trại giữ nguyên hạt giống, lịch sử biến cố và các phép đã học.

## Phạm vi

| Mục | Luật và thao tác |
|---|---|
| P32.1 | Ba đợt đầu ở mức Thường, khi đã bắn trúng, hạ địch hoặc dùng phép, thành được giảm 28% sát thương cơ bản trước khi làm tròn. Hỗ trợ có thể mạnh hơn nếu đang chậm nhịp. |
| P32.2 | Trong sáu đợt đầu, gợi ý theo linh lực, hồi chiêu, quân địch và các phép đã dùng. Nút phép sáng viền xanh. Cảnh báo chiến đấu được ưu tiên. Ở trại có gợi ý xây tháp khi còn lệnh. Thất thủ có gợi ý để thử lại. |
| P32.3 | Sau khi có dữ liệu bắn, game đánh giá nhịp hạ quân theo tiến độ từng vùng, độ chính xác và máu thành. Mức Thường giúp đội phòng thủ đang chậm. Từ đợt 4, nhịp hạ quân nhanh và thành còn khỏe làm tăng sức ép, nhất là ở đợt 7–10. Thay đổi máu chỉ áp dụng cho địch mới. |
| P32.4 | Thua hai lần cùng vùng và mức trong phiên hiện tại sẽ giãn tiếp viện, giảm sát thương và tạm ngừng thăng cấp tinh anh. Khi đã có phát trúng và máu thành còn tối đa 42%, đòn kế tiếp kích hoạt hồi đầy linh lực và miễn sát thương 7 giây, tối đa một lần mỗi chặng. Đổi thẻ không hồi trợ lực. Thắng hoặc tải lại trang đặt lại chuỗi thua. |
| P32.5 | Đợt 4–9 có xác suất rút nhóm hiếm 5%, 13%, 23% theo độ khó, cộng 9 điểm phần trăm khi chơi vượt nhịp. Tăng quân hỗ trợ trong một số biến cố, giữ báo trước và tránh trùng liền kề. Đợt 10 dành biến cố cho cứu viện. |
| P32.6 | Tinh anh có vương miện từ đợt 4. Kim Giáp giảm 65% của hai lần nhận sát thương đầu. Hồi Nguyên có thể hồi 24% máu sau 3 giây khi còn nửa máu, tối đa hai lần. Cuồng Kích đánh thành mạnh gấp đôi tới khi bị đóng băng. |
| P32.7 | Mỗi trùm rút một chiến thuật. Phục binh gọi quân bay hai cánh hoặc Hút sinh hồi 8% máu tối đa khi niệm xong. Thiết giáp giảm 45% sát thương lúc niệm. Bắn ngắt hoặc ghép hai phép trên cùng mục tiêu trong 4 giây. |
| P32.8 | Thường, Ác Mộng và Thiên Kiếp có mốc lưu và kỷ lục độc lập. Mốc liên chiến cũ dùng mức Thường. Mở từ bản đồ để đổi mức. Mỗi mức giữ hai đường thắng, hạ trùm hoặc đủ chỉ tiêu quân địch. |
| P32.9 | Ác Mộng thêm 24 Kim Nguyên mỗi đợt và 1 Linh Thạch mỗi trại. Thiên Kiếp thêm 45 và 2. Đợt cuối cũng nhận thưởng Linh Thạch theo mức. Hạ tinh anh thêm 50 Kim Nguyên và 1 Linh Thạch. Hạ trùm thêm 150 và 1. Các khoản này thuộc chiến dịch hiện tại. Kỷ lục lưu riêng trên thiết bị. |
| P32.10 | Hai lượt 10.000 trận với cùng bộ hạt giống. Lượt đầu dùng để hiệu chỉnh. Báo cáo chỉ tính lượt cuối. |

## Phương pháp

Mỗi lượt có 6.000 trận Thường, 2.000 Ác Mộng, 2.000 Thiên Kiếp. Mỗi ô vùng × kiểu chơi có 300 trận Thường và 100 trận ở mỗi mức cao. Không cộng hai lượt để báo tỷ lệ. Nhóm dùng nỏ và pháo có cùng phân bố trình độ, nhưng khả năng bắn không giống nhóm mới hay nhóm chỉ huy. [Thông số bốn kiểu chơi](../p31/sim/README.md). Không suy ra phân bố người chơi thật từ mẫu chia đều này.

Mô phỏng chạy luật chiến đấu với bước điều khiển 0,1 giây, ngắm theo tọa độ và xác suất trúng. Mỗi trận độc lập, không áp dụng chuỗi thua giữa các trận. Bộ kiểm thử riêng xác minh trợ lực. Lượt chạy đầu cho thấy trợ lực và áp lực dồn lúc đổ bộ ở Hải Long Quan tạo chênh lệch ngược. Lượt thứ hai giảm mức cộng dồn giữa sức mạnh địch và tốc độ chơi trên mặt trận đông quân, đồng thời tăng nguy cơ nếu bỏ qua đột kích ở ba vùng còn lại.

## Kết quả lượt cuối

| Độ khó | Thắng / trận | Tỷ lệ | Mới | Nỏ | Pháo | Chỉ huy |
|---|---:|---:|---:|---:|---:|---:|
| Thường | 4.677 / 6.000 | 77,95% | 41% | 92,93% | 79,93% | 97,93% |
| Ác Mộng | 779 / 2.000 | 38,95% | 0% | 46% | 22,8% | 87% |
| Thiên Kiếp | 180 / 2.000 | 9% | 0% | 13,4% | 1,4% | 21,2% |

Đối chiếu 6.000 kịch bản có cùng vùng, kiểu chơi và hạt giống với P31. Ở mức Thường, nhóm mới tăng từ 4,47% lên 41%, nhóm nỏ từ 97,6% xuống 92,93%, nhóm pháo từ 92,27% xuống 79,93% và nhóm chỉ huy từ 99,93% xuống 97,93%. Tỷ lệ 4,24% của P31 trước đây tính trên toàn bộ 2.500 lượt mới ở cả bộ 10.000 trận.

Trong 1.500 lượt Thường của nhóm mới, 1.489 lượt qua đợt 3, 1.188 qua đợt 6 và 615 thắng. Tại Hải Long Quan, tỷ lệ thắng của nhóm mới là 48,67%, nỏ 82%, pháo 62%, chỉ huy 94%. Sơn Môn vẫn khó hơn hẳn cho nhóm mới với 17,33% thắng. Tại Thiên Tiên Đài mức Thường, cả 300 lượt nỏ và 300 lượt chỉ huy đều thắng. Nhóm mới chưa thắng lượt nào ở hai mức cao. Cần đối chiếu thêm với người chơi thực trước khi hiệu chỉnh tiếp.

Lượt cuối dùng mã mô phỏng `647ed4f25e61200b2bfd`. Đã đối chiếu 60 ô với 250 lô dữ liệu, đủ 10.000 hạt giống riêng. Có 77.247 lần lộ diện biến cố, 9.300 chuỗi khác nhau và 0 lần lặp liền kề. Hai đường thắng gồm 989 trận hạ trùm và 4.647 trận đủ chỉ tiêu. Không có trận lỗi hay vượt giới hạn 600 giây.

Trong ba trận Chrome, bot dùng chuột hạ Hải Long Vương và còn 409 máu thành. Bot cảm ứng đạt 200 địch, còn 360 máu thành. Bot phản ứng chậm thua ở đợt 8 và khởi động lại được. Chrome cũng khôi phục hai mốc riêng sau khi tải lại trang và kiểm tra chuỗi thua theo độ khó.

## Chạy lại

Chạy `npm.cmd run dev -- --host 127.0.0.1 --port 5190 --strictPort` để mở máy chủ cục bộ. Các bài kiểm tra Chrome dùng hồ sơ tách biệt. Kịch bản dựng cảnh, tua đồng hồ và tăng tốc hạ quân chỉ có trong bản phát triển.

| Lệnh | Bằng chứng |
|---|---|
| `npm.cmd test -- --maxWorkers=2` | 560 bài đạt trên 62 tệp, gồm [11 bài P32](../../src/challenge.test.ts). |
| `node p31-sim.mjs --p32` | [Mẫu cuối](sim/summary.json). Thêm `--pilot` để chạy 300 trận riêng hoặc `--resume` để dùng lại lô có cùng mã biên dịch và kịch bản. |
| `node p32-qa.mjs` | [Chuột, cảm ứng, phép, mốc lưu](qa.json) ở các kích thước 1280 × 720, 844 × 390 và 568 × 320. Có dựng mốc để chụp tinh anh, trùm và thử lưu trại. |
| `node beach-playtest.mjs --p32` | [Ba trận Hải Long Quan](landing/qa.json). Bot ngắm theo tọa độ, gửi thao tác bắn, dùng phép và mua ở trại qua giao diện. Hạt giống 3107, không sửa sát thương. Hai chiến thắng và một lần thua rồi chơi lại. |
| `npm.cmd run build`, `node ops/check-release.mjs` | Kiểm tra TypeScript, Vite, danh sách tệp và việc loại công cụ thử nghiệm khỏi bản dựng. |
| `node p22-production.mjs --p32` | [Kiểm tra bản dựng](production/results.json) trên cổng 4190 bằng Chrome, không có điểm truy cập thử nghiệm. |

Đây là bản cục bộ. Chưa đo trên điện thoại thật và chưa đưa lên máy chủ công khai.
