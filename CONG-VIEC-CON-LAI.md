# Trấn Ma Quan · Công việc còn mở sau P9

Cập nhật ngày 25/12/2026, giờ Việt Nam · [Mã nguồn 3470820](https://github.com/cuong9000/tran-ma-quan/commit/34708204b802d3ada39b6ca9f0e8618909e69cb5) · [Game đang chạy](https://game2.cuongnm.click/)

**Nên sửa hướng dẫn kỹ năng ở màn chuẩn bị trước khi thêm đường không.** Người chơi đang được giới thiệu Q và E dù trong trận đã có cả F và G. Trước khi cân nhắc khôi phục bản P7, cần xử lý tương thích dữ liệu lưu.

## Thống kê

| Nhóm | Cao | Vừa | Thấp | Cộng |
|---|---:|---:|---:|---:|
| A. Chênh lệch giao diện và thiết kế | 1 | 3 | 1 | 5 |
| B. Kiểm thử và nghiệm thu | 4 | 3 | 0 | 7 |
| C. Vận hành và phát hành | 2 | 2 | 0 | 4 |
| **Tổng cần xử lý hoặc xác minh** | **7** | **8** | **1** | **16** |

Ngoài ra có **10 đề xuất mở rộng** trong nhóm D, chưa tính vào 16 việc trên. Mỗi dòng có mã là một đầu việc. Ưu tiên do người rà soát đề xuất. Nhóm B ghi những chỗ còn thiếu bằng chứng, chưa kết luận game gặp lỗi. Không quy đổi các đầu việc khác quy mô thành phần trăm hoàn thành.

## Đã xác nhận

- Lúc 16:38, GitHub `main`, máy làm việc và [phiên bản hosting](https://game2.cuongnm.click/game2-version.txt) cùng mã `34708204b802d3ada39b6ca9f0e8618909e69cb5`. Trang chủ tham chiếu đúng JS và CSS của bản build. Cron đọc trực tiếp `main` mỗi 5 phút. Không cần gỡ chặn GitHub Actions để đồng bộ game2.
- Chạy lại `npm test` đạt 41/41 kiểm thử trong 7 tệp. `npm run build` thành công. Kiểm tra [danh sách bằng chứng P9](artifacts/p9.json) đạt 11/11 mục.
- [Báo cáo P9](artifacts/p9b/qa.json) có 4 lượt dùng F/G bằng bàn phím và cảm ứng giả lập. [Hồi quy](artifacts/p9b/regression.json) ghi nhận 58 lượt kiểm tra bố cục. Đây là dữ liệu đã lưu từ P9, không phải 58 thiết bị thật.
- Đã có 1/5 vùng chơi được, 10 đợt tại Hải Long Quan, 3 vũ khí, 4/4 kỹ năng, liên trảm, thanh tuyệt kỹ, đòn chí mạng và kết liễu rồng. Đã có âm thanh, thiết lập, tạm dừng và lưu cục bộ. [Chi tiết P8 và P9](artifacts/final-evidence.md).

## A. Chênh lệch giao diện và thiết kế

| Mã | Ưu tiên | Hiện trạng | Tiêu chí đóng việc |
|---|---|---|---|
| A01 | Cao | [Màn chuẩn bị](src/briefing.ts#L42) lấy hai kỹ năng đầu bằng `slice(0,2)`. [HUD](src/battleHud.ts) có bốn. | Hiện đủ Q/E/F/G, tên và chi phí 35/50/65/80, giải thích Kiếm miễn phí khi đầy thanh. Kiểm tra cả ngang và dọc ở màn nhỏ. |
| A02 | Vừa | [Trang chủ](src/portal.ts) chưa có lối vào Nâng cấp như [đặc tả UI mục 2](tran-ma-quan-spec/docs/05-ui-ux-specification.md). Đã nâng cấp được giữa các đợt. | Thêm đường vào phù hợp với trạng thái bản lưu hoặc cập nhật đặc tả nếu chỉ cho phép nâng cấp giữa đợt. Không cho nhận thưởng hai lần. |
| A03 | Vừa | Trong [luật chơi](src/game.ts), máu tối đa và mức sửa thành cố định ở 1.000 và 150. Chưa có nâng cấp hai chỉ số này. | Chốt phạm vi, giá và giới hạn. Nếu triển khai, cập nhật thanh máu, bản lưu và kiểm thử sửa không vượt trần. |
| A04 | Vừa | [Thẻ Linh Tuyền](src/progression.ts) tăng tốc hồi linh lực. Chưa có nâng trần linh lực, sát thương phép và giảm hồi chiêu như [thiết kế mục 8](tran-ma-quan-spec/docs/01-game-design-document.md). | Chốt các nâng cấp được giữ lại, đồng bộ giá trị hiển thị, lưu và tính sát thương. Kiểm tra tương tác với Kiếm miễn phí. |
| A05 | Thấp | Hàm `sea()` trong [game.ts](src/game.ts) tính vị trí tàu bằng công thức. Thiết kế mô tả đường đi qua các mốc. | Xác nhận đường hiện tại đáp ứng thiết kế hoặc chuyển sang mốc cấu hình. Kiểm tra tàu không chồng nhau, đổ bộ đúng điểm. |

## B. Kiểm thử và nghiệm thu

Đối chiếu [mục tiêu kỹ thuật](tran-ma-quan-spec/docs/03-technical-architecture.md) và [tiêu chí mốc M5](tran-ma-quan-spec/docs/06-production-roadmap-and-acceptance.md).

| Mã | Ưu tiên | Việc còn mở | Tiêu chí đóng việc |
|---|---|---|---|
| B01 | Cao | Đo hiệu năng trên máy thật. | Ghi cấu hình, FPS và thời gian dựng khung ở đợt 4, đợt 10 và khi tung F/G. Đối chiếu mục tiêu 60 FPS máy tính, tối thiểu 30 FPS điện thoại được hỗ trợ. |
| B02 | Cao | Kiểm tra trình duyệt và điện thoại thật. | Lập bảng kết quả Chrome, Edge, Firefox, Safari, Android và iOS. Thử mở âm thanh, vừa vuốt vừa bắn, xoay màn hình, đổi tab và tải lại bản lưu. |
| B03 | Cao | Chơi trọn 10 đợt trên bản phát hành bằng thao tác thông thường. [Kịch bản chiến dịch](campaign.mjs) có can thiệp mô phỏng. | Ghi kết quả thắng, thua, thử lại và tiếp tục. Không dùng lệnh gây sát thương trực tiếp. Ghi lỗi trình duyệt nếu có. |
| B04 | Cao | Đánh giá cân bằng sau P9 với người chơi. | Ghi thời gian qua đợt, tỷ lệ thua, máu còn lại, vàng từ liên trảm và số lần dùng Kiếm miễn phí. Đánh giá khả năng hiểu cảnh báo, độ khó boss và khả năng bỏ qua nâng cấp. |
| B05 | Vừa | Đo độ ổn định khi chơi lặp lại. | So sánh bộ nhớ, số mô hình, hiệu ứng và nguồn âm sau nhiều vòng chơi lại. Thử mất WebGL rồi tải lại và tiếp tục từ mốc lưu. |
| B06 | Vừa | Đo chi phí tải ban đầu và hiệu quả ba mức đồ họa. | Ghi lượng tải khi chưa tương tác, bộ nhớ texture và chi phí GPU ở cùng một cảnh. Điều tra cảnh báo JS 870,96 kB trước gzip, 257,18 kB sau gzip. Chỉ tách gói nếu có lợi ích đo được. |
| B07 | Vừa | Bổ sung [kiểm thử P9](src/p9.test.ts) cho các trường hợp biên. | Thử hơn 8 địch, mục tiêu ẩn hoặc bị tái sử dụng trước khi kiếm trúng, hai nhóm ở trong và ngoài bán kính lửa, đổi đợt khi còn hiệu ứng. Không gây sát thương nhầm hoặc cộng thưởng lặp. |

## C. Vận hành và phát hành

| Mã | Ưu tiên | Hiện trạng | Tiêu chí đóng việc |
|---|---|---|---|
| C01 | Cao | `git status` còn [README.md](README.md) đã sửa và [ops/game2-main.sh](ops/game2-main.sh) chưa được Git theo dõi. Cron thực tế đã chạy. | Đưa đúng hai thay đổi vào Git, kiểm tra bản script đã cài trên cPanel và đối chiếu mã phiên bản sau chu kỳ Cron. Không đưa khóa, nhật ký hoặc bản sao lưu lên Git. |
| C02 | Cao | [Bản lưu P9](src/save.ts) vẫn là v2 nhưng có 4 thời gian hồi chiêu. [Bản trước P9](https://github.com/cuong9000/tran-ma-quan/blob/8556c9b/src/save.ts) chỉ nhận 2. Khôi phục P7 có thể khiến người chơi không thấy nút Tiếp tục. | Chuẩn bị bản khôi phục đọc được dữ liệu P9 hoặc quy trình chuyển đổi giữ tiến độ. Thử trên bản sao dữ liệu, kiểm tra đợt, vàng, thẻ và trang bị trước và sau. |
| C03 | Vừa | [Script Cron](ops/game2-main.sh) cài từng tệp và cập nhật HTML cuối cùng. Chưa chứng minh khả năng phục hồi khi gián đoạn trong lúc chép. | Thử build lỗi và ngắt lúc chép trên môi trường thử. Xác nhận bản cũ chơi được, lần chạy tiếp tự phục hồi và mã phiên bản đúng. |
| C04 | Vừa | Script ghi nhật ký, giữ tài nguyên cũ và bỏ qua khi mã phiên bản khớp cùng HTML tồn tại. Chưa có kiểm tra đủ tệp tĩnh trong nhánh bỏ qua. | Đặt chính sách giữ log và tài nguyên, kiểm tra tệp JS/CSS/âm thanh còn truy cập được, cảnh báo khi thiếu hoặc đồng bộ thất bại liên tiếp. |

## D. Đề xuất mở rộng chờ quyết định

[Thiết kế mục 9](tran-ma-quan-spec/docs/01-game-design-document.md) và [cấu hình đường không](tran-ma-quan-spec/specs/battlefield-hai-long-quan.json) đặt các nội dung mở rộng ngoài phạm vi bản chơi đầu tiên. Nhãn P10–P15 dưới đây theo lộ trình đề xuất trong trao đổi.

| Mã | Mốc đề xuất | Phạm vi | Khi nào có thể nghiệm thu |
|---|---|---|---|
| D01 | P10 | Địch bay, bổ nhào và đợt hỗn hợp ba hướng | Ngắm tới mọi mục tiêu, có cảnh báo ngoài màn hình và vượt được đợt bằng cảm ứng. |
| D02 | P11 | Nâng chất lượng mô hình, chuyển động và hiệu ứng | So sánh ảnh cùng góc máy và đo FPS trước, sau. |
| D03 | P12 | Trang bị, phẩm chất và vật phẩm hiếm | Nhận, trang bị, đổi và lưu được vật phẩm. |
| D04 | P13 | Sơn Môn | Có trận đường núi chơi được, boss và mốc mở khóa. |
| D05 | P13 | U Minh Cốc | Có trận trong rừng độc, boss và mốc mở khóa. |
| D06 | P13 | Thiên Tiên Đài | Có trận trên không, boss và mốc mở khóa. |
| D07 | P13 | Ma Vực | Có trận cuối, boss và kết quả chiến dịch. |
| D08 | P14 | Nhiệm vụ, thành tựu và thưởng ngày | Theo dõi tiến độ và chống nhận thưởng lặp. |
| D09 | P15 | Chế độ sinh tồn vô tận | Độ khó tăng theo đợt và lưu được kỷ lục cá nhân. |
| D10 | Sau khi chốt nhu cầu trực tuyến | Tài khoản, lưu đám mây và bảng xếp hạng | Chốt dịch vụ máy chủ, quy tắc đồng bộ, xác thực điểm và xử lý xung đột bản lưu. |

**Thứ tự đề xuất** — Sửa A01, lưu cấu hình triển khai C01, chuẩn bị phương án quay lại phiên bản cũ C02. Sau đó thực hiện B01–B04 để có số liệu trước khi quyết định mở đường không D01.
