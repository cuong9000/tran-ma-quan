# P31.10 · Độ đa dạng và cân bằng chiến dịch

[Tổng hợp kết quả](summary.json) · [Kịch bản mô phỏng](../../../p31-sim.mjs)

## Chạy lại

Từ thư mục gốc của dự án, dùng Node và các thư viện đã cài đặt của game.

```powershell
node p31-sim.mjs --quick
node p31-sim.mjs
```

Lượt nhanh chạy 40 trận và ghi `quick.json`. Lượt đầy đủ chạy 10.000 trận với 10.000 hạt giống riêng, chia đều cho 5 vùng và 4 kiểu chơi. Mỗi cặp vùng và kiểu chơi có 500 trận. Kịch bản dùng 5 tiến trình, tự biên dịch một lần bằng Vite, không khởi động máy chủ và không thay đổi bản web trong `dist`.

Nếu bị gián đoạn, dùng `node p31-sim.mjs --resume`. Mỗi lô hoàn tất lưu 40 trận trong `cache`. Lượt chạy tiếp chỉ nhận những lô cùng chế độ, mã luật chiến đấu đã biên dịch và mã mô phỏng. Nếu cần chạy mới hoàn toàn, bỏ cờ `--resume`. Cờ `--baseline` chỉ dành cho lượt nhanh kiểm tra công cụ trước khi có bộ điều phối. Nó cho phép thiếu bộ điều phối, không vô hiệu hóa bộ điều phối đã tích hợp.

## Các kiểu chơi

| Nhóm | Vũ khí | Xác suất ngắm trúng giả định | Khoảng chọn lại mục tiêu cơ sở | Chiến thuật |
| --- | --- | --- | --- | --- |
| `beginner` | Nỏ | 32–62% | 0,75–2,25 giây | Ngắm địch gần chính diện, dùng Lôi định kỳ, lấy thẻ đầu, nâng cấp và sửa thành. |
| `regular` | Nỏ | 50–81% | 0,34–1 giây | Ưu tiên Ma Ấn và trùm, Hỏa và Vạn Kiếm, xây tháp, rèn nỏ, tăng máu thành. |
| `artillery` | Pháo | 50–81% | 0,34–1 giây | Cùng chiến thuật như nhóm nỏ thành thạo, đổi sang rèn và bắn pháo. |
| `commander` | Pháo | 73–94% | 0,12–0,42 giây | Ưu tiên thêm vật chủ tiến hóa, chặn đột kích, ghép Băng Lôi, triệu hồi và nâng tháp Lôi Điện khi đủ Ma Hồn. |

Mỗi bot bắt đầu từ đợt 1, giới hạn 300 quân và điều khiển theo bước 0,1 giây. Khoảng chọn lại mục tiêu dao động 70–130% giá trị cơ sở. Mã `Game` trực tiếp xử lý thời gian, sát thương, điểm yếu, hồi chiêu, nạp đạn, hiệu ứng, kinh tế, trại, sinh quân, máu thành và điều kiện thắng. Mô phỏng không gán sát thương hay tăng chỉ số. Bot chọn mục tiêu bằng tọa độ, ước tính thời gian bay của pháo và dùng xác suất thay cho thao tác ngắm 3D. Phát pháo trúng giả định vẫn bám mục tiêu đến lúc va chạm nếu mục tiêu còn hợp lệ, nếu mất mục tiêu thì nổ ở vị trí đã nhắm. Không đánh giá FPS, tầm nhìn thực, âm thanh, độ mỏi tay hoặc mức độ yêu thích của người chơi.

## Cách đọc báo cáo

- `overall` là toàn bộ mẫu. `profiles` tách theo kiểu chơi. `byZone` tách theo vùng, kèm kết quả của từng kiểu trong vùng đó. `samples` giữ một ví dụ mỗi vùng.
- `boss` và `quota` phân biệt hạ trùm cuối và đủ số địch. `lossByWave` đếm lượt mất thành theo đợt. Những đợt không có lượt thua sẽ vắng trong bảng. `medianSeconds` là trung vị giây chiến đấu. `longestGap` gồm cả đoạn đầu và cuối trận không tăng số địch hạ được.
- `sequences` đếm các chuỗi mã hiệu ứng khác nhau đã được tiết lộ, tính theo thứ tự và độ dài, bỏ chuỗi rỗng. Hai vùng có cùng mã hiệu ứng vẫn có thể dùng quân và cảnh báo khác nhau. `noEvents` đếm trận không có sự kiện nào. `effectCounts` đếm từng mã. `repeatPct` là tỷ lệ cặp liên tiếp có cùng mã trong một trận, không nối hai trận.
- `adaptations` đếm số trận từng ghi nhận mỗi phản ứng của bộ điều phối. Một trận có thể góp vào nhiều nhóm. `peakTier` là bậc tiến hóa cao nhất quan sát được trong trận. `treasureSeen` đếm số trận xuất hiện mục tiêu kho báu, không phải số lần nhận thưởng.
- `exceptions` giữ tối đa 25 ví dụ lỗi, quá 600 giây chiến đấu hoặc lặp hiệu ứng liền kề. Kịch bản trả mã lỗi nếu phát hiện các trường hợp này hoặc nếu không có hiệu ứng nào trên toàn bộ mẫu P31. Các trận bất thường vẫn được tính trong mẫu và không tự đổi hạt giống.
