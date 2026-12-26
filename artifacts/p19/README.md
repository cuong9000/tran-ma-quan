# Trấn Ma Quan · Báo cáo P19

Mã game đã kiểm tra nằm ở [10d46d4](https://github.com/cuong9000/tran-ma-quan/commit/10d46d42010e3cef303d000f479227a85fe5cdf0). Bản web trong thư mục làm việc là `artifacts/p19/tran-ma-quan-P19.zip`. Giải nén và phục vụ thư mục chứa `index.html` tại gốc máy chủ HTTP. Để chơi có lưu trên máy phát triển, mở [trang chủ](http://127.0.0.1:5190/) và chọn vùng từ bản đồ.

## P19.1 và P19.2 · Hải Long Quan

[Video chơi trong trận](motion/landing.webm) · [Thuyền chìm](motion/thuyen-chim.webm) · [Kỵ binh](motion/do-bo.webm) · [Cung thủ](motion/cung-thu.webm) · [Demo có nút quay chậm](../beach/shipwreck.html)

![Các cảnh đổ bộ](assault.jpg)

Năm thuyền chở 40 quân trong đợt đầu. Khi thuyền đảo chiều, bọt nước đổi hướng. Tàu dừng thì vệt nước tắt. Dấu chân và móng ngựa mờ dần trên cát. Mảnh gỗ cháy dở bốc hơi sau khi chạm nước rồi chìm. Mô phỏng kiểm tra vị trí cầu ván, khoảng cách giữa các đơn vị, cú nhảy khi thuyền chìm, động tác kéo dây lúc đóng băng và điểm trúng của kỵ binh hai bên. Đã kiểm tra các mô hình và hiệu ứng trên WebGL ở 1280 × 720 và 390 × 844, bao gồm tạm dừng và quay chậm trên bố cục dọc.

| Lượt [chơi tự động](landing/qa.json) | Phát trúng / số phát | Kết quả | Máu thành |
| --- | ---: | --- | ---: |
| Chuột, chọn lại mục tiêu mỗi 0,5 giây | 56 / 56 | Hạ Hải Long Vương, 172 mạng | 934 |
| Cảm ứng, ngắm lệch mỗi phát thứ năm | 47 / 61 | Hạ Hải Long Vương, 185 mạng | 845 |
| Cảm ứng, bắn chậm mỗi 4 giây | 33 / 33 | Thất thủ đợt 9, chơi lại từ đợt 1 | 0 trước khi chơi lại |

Kịch bản chọn mục tiêu bằng tọa độ do game cung cấp và điều khiển đồng hồ mô phỏng. Ngắm, bắn, tung phép, chọn thẻ và nâng cấp đều đi qua điều khiển của game. Cả hai lượt thắng đã qua trại 3, 6 và 9. Video trận đầu ghi trực tiếp lớp WebGL khi trận chạy, gồm một phát pháo và Băng Phong Trận. Ba video cận dùng mô hình, mô phỏng và góc máy riêng. Video không có âm thanh.

## P19.3 · Cân bằng năm vùng

[Chi tiết phương pháp và số đo](balance.md) · [Cấu hình](../../src/balance.json) · [Kiểm thử](../../src/p19Balance.test.ts)

Giữ nguyên chỉ tiêu và máu trùm, thay đổi lượng quân tiếp viện, tốc độ và sát thương ở chiến dịch liên tục. Khi để thành 1.000 máu tự chịu đòn tại đợt cuối, khoảng thời gian thất thủ giữa năm vùng chuyển từ 38–68 giây xuống 39–55 giây. Kịch bản có hỗ trợ chọn đích với 1/4 phát trượt vẫn qua năm vùng. Độ khó thủ công cần người chơi đánh giá thêm.

## P19.4 · Phim chiến thắng

| Vùng | Cảnh quay |
| --- | --- |
| [Sơn Môn](mountain/victory.webm) | Lướt xuống đầu xe phá thành giữa cờ rách |
| [Hải Long Quan](regions/coast.webm) | Từ bãi cát ra cột buồm gãy và đội thuyền chìm |
| [U Minh Cốc](regions/grove.webm) | Vòng qua đài sen ngọc giữa rừng độc |
| [Thiên Tiên Đài](regions/heaven.webm) | Bay qua vòng nhật quang trên thềm điện vỡ |
| [Ma Vực](regions/abyss.webm) | Hạ thấp qua Ma Ấn nứt và xích đứt |

![Năm cảnh hậu chiến và Hải Long Vương](victories.jpg)

Phim kéo dài 8 giây và cho phép chạm bỏ qua sau 3 giây hiển thị. Chế độ giảm chuyển động giữ góc nhìn cố định. Một số video bao gồm đoạn giao chiến ngắn trước phim. [Kết quả phát lại chín video](playback.json).

## P19.5 · Hiệu năng

So sánh [trước](profile-before/results.json) và [sau](profile-after/results.json) trên Chrome, NVIDIA Quadro 2000, cùng trận Hải Long Quan từ giây 15,5 đến 19,7 của bản build. Theo dõi lệnh vẽ WebGL, số tài nguyên tạo trừ số đã giải phóng và thời gian giữa hai khung hình. Bảng dùng số cao nhất của từng chỉ số trừ FPS là trung bình.

| Cấu hình | Lượt vẽ | Tam giác | Bộ đệm WebGL | Texture | FPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Máy tính 1280 × 720 | 78 → 78 | 204.045 → 204.687 | 493 → 487 | 35 → 35 | 59,3 → 58,6 |
| Cảm ứng giả lập 844 × 390, bộ đệm 548 × 253 | 63 → 56 | 204.030 → 163.216 | 491 → 475 | 20 → 20 | 59,3 → 59,3 |

Mức thấp dùng lưới buồm, dây và thân thuyền ít chi tiết hơn. Lính dùng chung hình học chân, tàn lửa và bọt nước có số lượng giới hạn. Phân vị 95 của thời gian khung hình là 16,8 ms ở cả bốn lượt. Đây là phép đo một cảnh trên máy tính. Số bộ đệm không đại diện cho dung lượng RAM hoặc VRAM. Cảnh trùm Ma Vực mức cao có 327 lượt vẽ, vượt mốc tham khảo 300. Giữ chi tiết trùm và quân hộ vệ ở mức này. Chưa đo trên điện thoại thật.

## P19.6 · Kiểm tra hồi quy

[Sơn Môn](mountain/qa.json) · [Bốn vùng còn lại](regions/qa.json) · [Hải Long Quan](landing/qa.json) · [Các cảnh cận](motion/qa.json)

Chrome dùng hồ sơ tạm riêng. Cả năm vùng thắng theo hai cách, kiểm tra trại 3/6/9, nâng cấp, lưu vùng độc lập, tải lại, thất thủ, thử lại, giữ ô lưu cũ, xóa mốc khi thắng và bỏ qua phim. Bài thử năm vùng dùng chức năng tăng tốc đòn đánh của bản phát triển. Các lượt chơi Hải Long Quan ở mục P19.1 dùng thao tác bắn riêng. Không ghi nhận lỗi trang hoặc console trong các lượt đạt.

Chạy `npm test -- --maxWorkers=2` và `npm run build`. Đã đạt 356 bài trong 40 tệp. Mở máy chủ phát triển ở cổng 5190. Chạy lần lượt `node beach-playtest.mjs --p19`, `node regions-qa.mjs --p19`, `node pass-qa.mjs --p19`, `node shipwreck-preview.mjs`, `node p19-motion.mjs` và `node p19-playback.mjs`. Chạy `node p19-profile.mjs` để đo bản build tại cổng 4196. Các kịch bản dùng Chrome đã cài. Sáu bộ ảnh và tệp đính kèm đã qua trình kiểm tra bằng chứng của dự án.

## P19.7 · Chuẩn bị phát hành

- [Workflow](../../.github/workflows/game2.yml) tải cả thư mục `ops`, kiểm thử nhánh P19 và pull request. Chỉ nhánh `main` có thể cập nhật `game2-build`. [Bộ đồng bộ](../../ops/game2-sync.sh) chấp nhận tệp giấy phép PixelFX.
- Dựng lại độc lập từ các tệp của commit game mà CI chọn, dùng bộ phụ thuộc hiện có trên Windows. Đã qua build, 356 kiểm thử và `node ops/check-release.mjs`. Gói JavaScript chính 485,60 kB. Bản ZIP có 47 tệp của build và `game2-version.txt`.
- Đã đối chiếu Git với nhánh [p19-release](https://github.com/cuong9000/tran-ma-quan/tree/p19-release). API đọc lịch sử Actions trả về HTTP 404. Chưa xác nhận kết quả CI từ xa, chưa cập nhật `main`, `game2-build` hay cPanel. Bản ZIP và các ảnh thử nghiệm cũ ngoài P19 được giữ ở máy làm việc.
