# Trấn Ma Quan · Báo cáo P20

[Chơi có lưu](http://127.0.0.1:5190/) · [Thử Ma Vực](http://127.0.0.1:5190/?pass=ma-vuc) · [Phim hậu chiến](regions/abyss.webm) · [Mốc so sánh P19](../p19/README.md)

## P20.1 · Giảm số lượt vẽ Ma Vực

![Ma Đế và hai Ma Ấn](regions/desktop-abyss-boss.png)

[Vệ binh và kỵ binh](../../src/unitRanks.ts) dùng chung lượt vẽ cho các phần cơ thể giống nhau. Game vẫn dùng từng mô hình riêng để xác định điểm trúng và diễn hoạt khi ngã. [Kiểm thử](../../src/unitRanks.test.ts) đối chiếu ma trận, giao điểm tia ngắm và quá trình thu hồi mô hình.

| Cảnh | Lượt vẽ P19 → P20 | Quân trong trận | Tam giác P19 → P20 |
| --- | ---: | ---: | ---: |
| [Mở trận](regions/desktop-abyss-open.json) | 176 → 43 | 95 | 193.354 → 197.786 |
| [Trùm phụ](regions/desktop-abyss-mini.json) | 254 → 148 | 93 | 278.253 → 278.253 |
| [Ma Đế trên máy tính](regions/desktop-abyss-boss.json) | 327 → 229 | 74 | 360.933 → 360.933 |
| [Ma Đế ở cấu hình thấp](regions/mobile-abyss-boss.json) | 170 → 121 | 74 | 224.526 → 224.526 |

Đối chiếu với các tệp cùng tên trong [bộ ảnh P19](../p19/regions). Tại đợt 10 trên máy tính, số lượt vẽ giảm 30%. Ở cảnh mở trận, nhóm mô hình được vẽ chung có thêm 4.432 tam giác vì game không loại từng chân tay nằm ngoài góc nhìn. Bài kiểm tra trùm yêu cầu Ma Đế xuất hiện, có ít nhất 60 quân và dưới 300 lượt vẽ.

[Phép đo bản web](profile/results.json) dùng Chrome với NVIDIA Quadro 2000, từ giây 15,5 đến 19,7 ở đợt 1 Ma Vực. Máy tính 1280 × 720 và màn hình cảm ứng giả lập 844 × 390 đều đạt trung bình 60 FPS, mỗi lượt 252 khung hình. Phân vị 95 của thời gian khung hình là 16,8 ms. Bộ đệm của chế độ thấp là 548 × 253. Số FPS này chỉ áp dụng cho đoạn mở trận trên máy đo. Chưa đo FPS trận trùm hay điện thoại thật.

## P20.2 · Cảm ứng

[Màn hình dọc](recovery/mobile-portrait.png) · [Kết quả](recovery/qa.json) · [Kiểm thử thao tác](../../src/touchInput.test.ts)

Một ngón giữ Bắn, ngón kia kéo tâm ngắm. Thả ngón ngắm vẫn bắn được. Thao tác bị hủy trước khung hình tiếp theo không làm mất đạn. Trong lượt kiểm tra, giữ bắn làm số đạn giảm từ 30 xuống 26. Xoay màn hình và tiếp tục kéo bằng ngón cũ giữ nguyên 26 viên và góc ngắm. Mất tiêu điểm ngắt bắn. Kịch bản giả lập ẩn trang đã tạm dừng trận và kiểm tra game không tự bắn khi quay lại.

## P20.3 · Khôi phục sau khi mất WebGL

![Thông báo mốc có thể khôi phục](recovery/mobile-lost.png)

Trên hai hồ sơ Chrome riêng, [kịch bản](../../p20-recovery.mjs) nâng thành lên cấp 1, rèn vũ khí lên bậc 2, vào đợt 4 rồi gọi `WEBGL_lose_context`. Game dừng vẽ và đọc mốc có thật trong IndexedDB. Bấm **Tải lại**, chọn Hải Long Quan trên bản đồ rồi bấm **Tiếp tục** để [về trại 3](recovery/mobile-restored.png). Cả hai lượt giữ đúng số quân đã hạ, nâng cấp và mốc lưu, sau đó cùng vào được đợt 4. Phần giao chiến sau mốc lưu sẽ chơi lại. [Lượt chơi thử](recovery/mobile-preview.png) giữ nguyên ô chiến dịch.

Ở bản web, kịch bản còn giả lập lần mở đầu không có WebGL 2, bấm Tải lại để vào game, sau đó ngắt WebGL khi Ma Vực chưa có mốc. Game báo đúng trạng thái trống. Không có công cụ điều khiển thử trận trong bản web.

## P20.4 · Hồi quy và đóng gói

- [Sơn Môn](mountain/qa.json) và [bốn vùng còn lại](regions/qa.json) hoàn thành 10 lượt có hỗ trợ tăng tốc đòn đánh. Mỗi vùng thắng bằng hạ trùm trên máy tính và bằng đủ số quân trên cảm ứng giả lập. Phim hậu chiến cho bỏ qua sau khoảng 3 giây.
- [Hải Long Quan](landing/qa.json) có thêm ba lượt tự chọn mục tiêu và bắn qua điều khiển game. Chuột trúng 56/56, thắng với 934 máu thành. Cảm ứng trúng 47/61, thắng với 845 máu. Lượt bắn chậm thất thủ đợt 9 và chơi lại được. Chưa đánh giá độ khó bằng người tự ngắm.
- Đạt 371 kiểm thử trong 43 tệp. Dựng riêng từ commit `aead4942a951554bd7fb07c76c054ce4ca1b1556` theo thư mục mã nguồn của CI, dùng thư viện hiện có trên máy. Cả 47 tệp khớp từng byte với bản đã chạy thử. Đã kiểm tra năm bộ ảnh và các tệp đính kèm.
- Gói cục bộ `artifacts/p20/tran-ma-quan-P20.zip` có 47 tệp web và `game2-version.txt`. Giải nén và phục vụ thư mục chứa `index.html` tại gốc máy chủ HTTP. Đã kiểm tra CRC, tên và nội dung từng tệp. SHA-256 của gói là `dec0e95150143482c20333bd3997f54ba129c80ff54bf33087c6c036ecd42fda`.

### Chạy lại trên máy phát triển

Dùng Chrome đã cài. Chạy `npm ci` khi cài đặt lần đầu. Mở máy chủ với `npm run dev -- --host 127.0.0.1 --port 5190 --strictPort`. Từ cửa sổ dòng lệnh khác, chạy lần lượt các lệnh dưới đây. Bài đo cuối mở máy chủ tạm ở cổng 4196.

```sh
npm test -- --maxWorkers=2
npm run build
node ops/check-release.mjs
node p20-recovery.mjs
node beach-playtest.mjs --p20
node regions-qa.mjs --p20
node pass-qa.mjs --p20
node p19-profile.mjs --p20
```

### Việc tiếp theo

1. Đo tốc độ khung hình, nhiệt độ và bộ nhớ qua nhiều trận trên Android và iOS thật. Thử xoay máy và chuyển ứng dụng khi đang kéo ngắm, giữ bắn.
2. Chơi thử bằng tay tại trại 6 và 9, ghi nguyên nhân thất thủ để đánh giá độ khó.
3. Kiểm tra kết quả GitHub Actions và cấu hình đồng bộ cPanel trước bước phát hành riêng. Nhánh kiểm thử không tự cập nhật bản công khai.
