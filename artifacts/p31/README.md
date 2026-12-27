# P31 · Chiến trường biến ảo

[Ảnh đối chiếu và video](index.html) · [Thiết kế](design.md) · [Chơi trên máy](http://127.0.0.1:5190/)

## Cách chơi

Ở mỗi vùng, xuất trận mới từ bản đồ để rút chuỗi biến cố mới. Đợi quân tập kết 8 giây hoặc khai hỏa ngay. Khi hạ đủ một nhóm quân, nhìn phía dưới thanh máu thành. Manh mối, hướng và thời gian chuẩn bị xuất hiện trước tên biến cố. Đổi vũ khí bằng 1–3 hoặc chạm biểu tượng, xoay camera về phía cảnh báo và nhắm mục tiêu. Hai cách thắng và điểm lưu ở đợt 3, 6, 9 được giữ nguyên.

| Mục | Cơ chế đã tích hợp |
|---|---|
| P31.1 | Bộ điều phối dùng hạt giống cho mỗi lượt, rút riêng ngưỡng hạ địch, nhóm và hướng. Tối đa một biến cố mỗi đợt. Thời gian nghỉ sau hiệu ứng 2,5–7 giây. |
| P31.2 | Bọc sườn, tiếp viện theo đàn, quân nặng và tập kích trên không. Các đơn vị gia nhập trận từ xa, dùng đường đi, máu, đòn tấn công và cách chặn hiện có. |
| P31.3 | Cảnh báo 2–5 giây, báo hiệu bằng âm thanh của game, tia sáng trên địa hình và chỉ dẫn khi lộ diện. Giảm chuyển động giữ thông báo và dấu mục tiêu, ẩn vệt động. |
| P31.4 | Vật chủ dấu tím lớn lên ở 5, 15, 30 hồn. Thưởng thêm 25, 65, 105 hoặc 145 Kim Nguyên theo bậc và thêm 1 Linh Thạch ở bậc cuối, ngoài phần thưởng hạ địch. |
| P31.5 | Tiểu tướng có thể xuất hiện từ đợt 2, tướng viễn cổ từ đợt 4, song tướng từ đợt 7. Tiểu tướng đợt 5 và trùm đợt 10 vẫn có mặt. Hạ tướng phụ có thể tăng chỉ tiêu nhưng không được tính là hạ trùm cuối. |
| P31.6 | Mục tiêu vàng thưởng thêm 100 Kim Nguyên và 1 Linh Thạch trong 12 giây. Linh tuyền, kết giới hoặc Kiếm Tiên hỗ trợ 8 giây. Phép miễn linh lực vẫn có thời gian hồi. |
| P31.7 | Xét tỷ lệ dùng nỏ hoặc pháo, số lần dùng Băng, tốc độ qua đợt và máu thành. Thay đổi giáp, hướng tiếp cận và quân kháng Băng. Khi thành còn tối đa 38% máu hoặc thua hai lần cùng vùng trong phiên, giãn tiếp viện, kéo dài báo trước và giảm sức đánh của quân biến cố. |
| P31.8 | Năm vùng có chung 14 loại biến cố, mỗi vùng có đội hình, tên tướng và dấu hiệu riêng. Đợt 10 chỉ rút cứu trợ để nhường điểm nhấn cho trùm. |
| P31.9 | Lưu hạt giống, lịch sử và thói quen chiến đấu trong trường tùy chọn của bản lưu v2. Bỏ qua loại vừa xảy ra khi rút lượt kế tiếp. Tạm dừng và mở thẻ giữ đồng hồ biến cố. Vào trại kết thúc cửa sổ thưởng, hiệu ứng và cảnh báo đang chờ. |
| P31.10 | [Kết quả 10.000 trận](sim/summary.json) và [cách mô phỏng](sim/README.md). |

Từ đợt 4 đến 9, xác suất rút nhóm lần lượt là 60% tấn công, 20% chiến thuật, 15% hỗ trợ và 5% hiếm. Đợt đầu giới hạn loại địch. Biến cố có thể được bỏ qua khi vượt đợt nhanh hoặc vào trại trong lúc có cảnh báo. Thống kê chỉ tính lần đã lộ diện. Mốc lưu tái tạo lựa chọn theo hạt giống và lịch sử. Thời điểm, quân còn sống và kết quả có thể khác khi thay đổi chiến thuật. Số lần thua được tính trong phiên trang hiện tại, đặt lại khi thắng hoặc tải lại trang.

## Dấu hiệu từng vùng

| Vùng | Ví dụ | Đối phó |
|---|---|---|
| Sơn Môn | [Hồn tím hội tụ](field/desktop-mountain-evolve-souls.png), Lang Kỵ và Ngưu Ma | Diệt vật chủ sớm hoặc đánh đổi lấy phần thưởng. |
| Hải Long Quan | [Bọt sóng](field/mobile-coast-heavy-clue.png), hải yêu, hạm đội tiếp viện | Bắn lõi lúc trồi lên hoặc đánh thuyền trước lúc hạ ván. Bộ binh theo thuyền vào bờ. |
| U Minh Cốc | [Kim quang](field/mobile-grove-treasure-reveal.png), Ảnh Quỷ, Độc Hoa | Tìm dấu vàng, canh kẻ địch hiện hình. |
| Thiên Tiên Đài | [Song tướng](field/mobile-heaven-twins-reveal.png), Kiếm trận, Vân Hồ | Tập trung bắn một tướng, chặn phi kiếm. |
| Ma Vực | [Huyết Tướng Viễn Cổ](field/mobile-abyss-ancient-reveal.png), kỵ thú, Hắc Vệ | Phá Ma Ấn rồi bắn tướng. |

## Mô phỏng

Mỗi vùng có 2.000 trận, chia đều bốn hồ sơ. Game tính sát thương, nhịp bắn, nạp đạn và hồi chiêu. Bot sử dụng tọa độ và xác suất trúng thay cho điều khiển tay. Mỗi hạt giống được dùng một lần, không tính lại các lô đã hoàn tất. Đây là thử nghiệm luật chiến đấu, không đo tỷ lệ người thật quay lại.

| Vùng | Thắng | Tỷ lệ | Chuỗi khác nhau |
|---|---:|---:|---:|
| Sơn Môn | 1.433 | 71,65% | 1.946 |
| Hải Long Quan | 1.333 | 66,65% | 1.981 |
| U Minh Cốc | 1.524 | 76,20% | 1.915 |
| Thiên Tiên Đài | 1.569 | 78,45% | 2.000 |
| Ma Vực | 1.494 | 74,70% | 1.879 |

80.568 biến cố, 9.497 chuỗi khác nhau tính theo thứ tự loại trong toàn bộ mẫu, 0 lần trùng liền nhau trên 70.568 cặp. 2.381 trận hạ trùm, 4.972 trận đủ chỉ tiêu, 2.647 trận thua, không có lỗi hoặc trận quá 600 giây. Có 602 trận quan sát được tiến hóa bậc 3.

Nhóm mới thắng 106/2.500 (4,24%), nhóm nỏ 2.434/2.500, pháo 2.314/2.500 và chỉ huy 2.499/2.500. Khoảng cách còn lớn. Nhóm mới chủ yếu dùng nỏ, Lôi và nâng cấp cơ bản. Nhóm giỏi chọn mục tiêu bằng dữ liệu game. Mô phỏng từng trận độc lập nên chưa đo tác dụng của trợ lực sau hai lần thua liên tiếp ở người thật.

## Kiểm tra lại

Chạy từ thư mục dự án. Các bài trình duyệt dùng Chrome và hồ sơ riêng. Chạy máy chủ phát triển ở cổng 5190 trước các bài thử trong game.

| Lệnh | Bằng chứng |
|---|---|
| `npm.cmd test -- --maxWorkers=2` | 549 kiểm thử trong 61 tệp, gồm 18 bài kiểm tra mới. |
| `npm.cmd run build` và `node ops/check-release.mjs` | Thành công, 53 tệp bản phát hành. |
| `node p31-sim.mjs` | [Tổng hợp theo vùng và lối chơi](sim/summary.json). |
| `node p31-qa.mjs` | [32 ảnh](field/manifest.json) ở 1280 × 720, 844 × 390 và 568 × 320, kiểm tra combo và dấu hiệu. Dùng công cụ phát triển để dựng mốc giao chiến và hạ quân. |
| `node p31-motion.mjs` | [Đoạn quay](motion/souls.webm) và [nhật ký](motion/qa.json) ba mốc hút hồn. Kịch bản chủ động hạ quân xen giữa những đoạn cập nhật theo thời gian thực. |
| `node p31-save.mjs` | [Trại Sơn Môn](checkpoint.json), dựng một phần đợt 2, tăng tốc hạ địch, ghi lịch sử vào IndexedDB, tải lại và so sánh hai lần rút biến cố. Xuất trận mới kiểm tra thay hạt giống. |
| `node beach-playtest.mjs --p31` | [Hai trận thắng và một lần thất thủ rồi thử lại](landing/qa.json). Ngắm theo tọa độ và tiến đồng hồ từng bước, giữ sát thương gốc. |
| `node p22-production.mjs --p31` | [Chuột và cảm ứng giả lập](production/results.json), vào từ bản đồ, ghép Băng Lôi, mở chỉ huy và ra lệnh, không có công cụ thử nghiệm trong bản dựng. |

Bản làm việc cục bộ. Chưa đo hiệu năng trên thiết bị di động thật. Các biến cố dùng lại mô hình và âm thanh của game, kết hợp thay đổi kích thước, đội hình và hiệu ứng 3D.
