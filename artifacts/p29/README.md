# P29 · Ánh sáng chiến trường

[Chơi trên máy](http://127.0.0.1:5190/) · [Kéo để so sánh](index.html) · [Video ba vũ khí](motion/weapons.webm) · [Phim chiến thắng](mountain/victory.webm)

Nhánh `p29-cinematic`, mã nguồn `b80f579`, xuất phát từ bản P25 `88241d7`. Giữ nguyên năm chiến dịch, luật chiến đấu, mốc trại và dữ liệu người chơi. Bản này tập trung vào đồ họa và chuyển động. P26 chưa triển khai. Bỏ qua P27 và P28 theo yêu cầu.

## Năm chiến trường

| Vùng | Điểm nhấn | Ảnh |
| --- | --- | --- |
| Sơn Môn | Trụ rồng, đèn, lá phong. Đường đá có mép vỡ, viền đồng và vệt nắng. | [Trước](before/desktop-mountain.png) · [Sau](after/desktop-mountain.png) |
| Hải Long Quan | Tháp dẫn đường ngoài cầu tàu, đàn chim sau đoàn thuyền, rãnh bánh xe và ánh vàng trên sóng. | [Trước](before/desktop-coast.png) · [Sau](after/desktop-coast.png) |
| U Minh Cốc | Miếu đèn giữa rễ cây, bướm, phản chiếu ánh trăng trên suối và rêu. | [Trước](before/desktop-grove.png) · [Sau](after/desktop-grove.png) |
| Thiên Tiên Đài | Đài sen ngọc, cánh hoa, vệt mây cao và nền trời xanh đậm để tách quân bay. | [Trước](before/desktop-heaven.png) · [Sau](after/desktop-heaven.png) |
| Ma Vực | Dây xích, trụ hắc thạch, tàn lửa, ánh dung nham trên các khe đá. Lõi nhật thực giữ sắc tối. | [Trước](before/desktop-abyss.png) · [Sau](after/desktop-abyss.png) |

Trên trang so sánh, chọn cảnh và cấu hình rồi kéo vạch hoặc dùng phím mũi tên. Hai bên dùng cùng góc máy, thời điểm, đợt và số quân trong mỗi cặp. Số quân có thể khác giữa máy tính và cấu hình thấp. Trang này cũng mở được trực tiếp từ tệp nếu giữ nguyên các thư mục ảnh và video.

## Ánh sáng và chuyển động

- Bầu trời, mặt đất và nguồn sáng viền có màu riêng theo vùng, thay đổi theo ngày đêm. Vị trí vùng sáng được chiếu từ hướng mặt trời hoặc mặt trăng theo camera. Bản HDR lấy sáu mẫu độ sâu hướng về nguồn sáng để ước lượng mức che khuất, cân chỉnh vùng tối và giảm sáng nhẹ ở rìa. Phim kết trận dùng viền đậm hơn.
- Nguồn sáng điểm dùng lại giữa nòng vũ khí, địa điểm pháo nổ, thiên thạch và cộng hưởng. Hạ chất lượng xuống thấp hoặc bật giảm hiệu ứng sẽ tắt nguồn này. Hiệu ứng nòng súng dùng chung sáu vị trí lưu, mỗi lần cập nhật tối đa hai nhóm vẽ.
- Vật thể nhỏ được tạo từ cánh gập và chuyển động theo đồng hồ trận. Số lượng giảm còn khoảng 45% trên chất lượng thấp. Khi sương mưa dày, chuyển động này mờ dần. Giảm hiệu ứng hoặc thiết lập giảm chuyển động của hệ điều hành tắt lớp gió và các vệt mới.
- Bộ xử lý HDR chỉ bật khi thiết bị hỗ trợ, con trỏ chính chính xác, chất lượng trên mức thấp và game không bật giảm hiệu ứng. Bộ xử lý dùng màu half-float, độ sâu từ cảnh chính, bloom có ngưỡng 1,35 và khúc xạ cục bộ sẵn có. Điều chỉnh màu và tia sáng nằm trong lượt ghép cảnh hiện có. Cảm ứng vẫn có cảnh vật 3D và vệt vũ khí tự rút gọn khi chọn chất lượng thấp.

| Vũ khí | Cảnh kiểm tra | Thời gian từ lúc bắn |
| --- | --- | --- |
| Nỏ | [Hai vệt ngọc](motion/desktop-repeater.png) thu về đường tên, màu vàng khi cường hóa | 0,27 giây |
| Pháo | [Tia xanh](motion/desktop-cannon.png) mở sang hai bên, [khói tách khỏi tâm](motion/desktop-smoke.png), tàn lửa rơi | 0,78 giây |
| Cung | [Cánh tên vàng](motion/desktop-bow.png) tỏa thành quạt, co lại theo hướng bay | 0,44 giây |

Hoạt ảnh giữ nhịp ngắm và khai hỏa gốc. Lúc bóp cò, lấy vị trí nòng trong không gian 3D, mở vệt theo hướng bắn, phát sáng, tách hạt và tắt dần. Không thêm thời gian chờ trước khi trúng. [Chín khung hình](motion/frames.jpg) lấy từ video trận chạy liên tục. Thời lượng phát lại 6,56 giây, 5 phát bắn, Chrome hiển thị 126 khung hình khi phát lại.

## Kiểm tra

Chạy `npm.cmd run dev -- --host 127.0.0.1 --port 5190` từ thư mục dự án. Trong cửa sổ khác, dùng các lệnh dưới đây. Kiểm tra trình duyệt cần Chrome cài trên máy. Hồ sơ tạm tách biệt với dữ liệu đang chơi.

| Lệnh | Phạm vi đã kiểm tra |
| --- | --- |
| `npm.cmd test -- --maxWorkers=2` | Đạt 500 bài trong 57 tệp, gồm 17 bài mới về hình học, chiều sâu, chuyển động, chế độ thấp, tạm dừng và giải phóng tài nguyên. |
| `node p29-qa.mjs` | [16 ảnh P29](after/qa.json) so với [16 ảnh gốc](before/qa.json). Giữ nguyên bản gốc. Tùy chọn `--before` chỉ dùng để tạo dữ liệu gốc trên phiên bản P25 trước khi sửa. |
| `node p29-motion.mjs` | [14 trạng thái](motion/qa.json) qua thao tác bắn, đổi vũ khí, giảm chuyển động, kiểm tra vệt tắt và phát lại video. |
| `node p29-inspect.mjs` | [Bốn mẫu canvas](inspection/manifest.json) trên Chrome, yêu cầu bộ công cụ `threejs-qa-release` cục bộ. |
| `node pass-qa.mjs --p29` | [Sơn Môn](mountain/qa.json) trên hai cấu hình. Thử lưu, tải, thua, chơi lại, chiến thắng và phim 8,25 giây khi phát lại. |
| `node regions-qa.mjs --p29` | [8 lượt trên 4 vùng](regions/qa.json), đánh trùm và đạt chỉ tiêu, giữ trại, bỏ qua phim. Hai bộ kiểm tra chiến dịch dùng tăng tốc sát thương để rút ngắn thời gian chạy. |
| `node beach-playtest.mjs --p29` | [Hải Long Quan](landing/qa.json) với ngắm bắn tự động theo bước thời gian. Máy tính thắng sau 187 mạng, còn 938 máu. Cảm ứng giả lập thắng sau 186 mạng, còn 876 máu. Lượt chơi chậm thua ở đợt 9 sau 150 mạng và khởi động lại được. |
| `npm.cmd run build`, `node ops/check-release.mjs`, `node p22-production.mjs --p29` | 51 tệp đã kiểm tra. [Hai lượt Chrome chạy bản dựng](production/results.json) vào trận, ghép Băng Lôi và ra lệnh Tiến công. Các công cụ thử nghiệm được loại khỏi bản dựng. |

Kiểm thử đồ họa dùng hai cấu hình trình duyệt 1280×720 và 844×390. Trang so sánh đã kiểm tra thêm ở 390×844. Xem [số liệu và đánh giá](../final-evidence.md). Ảnh chụp tự động chỉ cho biết tình trạng khung hình và lượng tài nguyên tại thời điểm chụp. Chưa đo tốc độ khung hình liên tục, chưa kiểm tra trên điện thoại vật lý hoặc triển khai công khai.
