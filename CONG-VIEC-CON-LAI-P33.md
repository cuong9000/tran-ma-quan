# Trấn Ma Quan · Việc còn mở và các mốc đã bỏ qua đến P33

Đối chiếu ngày 28/12/2026, giờ Việt Nam. [Chơi trên máy](http://127.0.0.1:5173/) · [Mã nguồn P33](https://github.com/cuong9000/tran-ma-quan/commit/55b78d6df883e4f2d24e324686d08080e567fff9) · [Phiên bản công khai](https://game2.cuongnm.click/game2-version.txt) · [Danh sách P9 gốc](CONG-VIEC-CON-LAI.md)

**Kết luận** — P33 chạy được trên máy. Trang game2 vẫn công bố P29. Nhật ký ghi bốn mốc bỏ qua theo yêu cầu và một mốc chưa triển khai. Việc cần ưu tiên trước khi phát hành là xác minh đường triển khai, thử tương thích bản lưu và kiểm tra trên thiết bị thật. Trong giao diện, người chơi vào trận mới chỉ được giới thiệu hai trong bốn phép.

Các mức ưu tiên và tiêu chí hoàn thành dưới đây là đề xuất cho lần rà soát này. Chỉ những mốc có ghi nhận trực tiếp mới được xếp vào nhóm bỏ qua. Một bài thử chưa có bằng chứng không đồng nghĩa tính năng bị lỗi.

## 1. Mốc chưa làm và mốc đã bỏ qua

| Mốc | Trạng thái | Bằng chứng và ý nghĩa thực tế |
|---|---|---|
| P10 | **Bỏ qua theo yêu cầu** | [Nhật ký P11–P12](artifacts/game-progress.md#L63-L64) ghi rõ chuyển qua P11. [Đề xuất D01](CONG-VIEC-CON-LAI.md#L64) từng xếp đường không vào P10. P12 đã có Huyết Ưng, Lôi Ưng, bổ nhào, lõi yếu và cảnh báo hướng. Không mở lại việc làm địch bay chỉ vì thiếu số P10. |
| P23 | **Bỏ qua theo yêu cầu** | Sau P22.7 đi tới P24. [Nhật ký P24](artifacts/game-progress.md#L11) và [thiết kế P24](artifacts/p24/design.md#L3) đều xác nhận. Thời tiết, xây dựng và phòng tuyến đã thuộc P24. |
| P26 | **Chưa triển khai** | [Tài liệu P29](artifacts/p29/README.md#L5) ghi rõ P29 bắt đầu từ P25. Không có ghi nhận hủy P26. Muốn mở lại cần tìm bản mô tả đầu việc và tiêu chí nghiệm thu gốc. |
| P27 | **Bỏ qua theo yêu cầu** | [Tài liệu P29](artifacts/p29/README.md#L5) xác nhận. Chưa tìm thấy mô tả riêng cho P27 trong các tài liệu đã rà. |
| P28 | **Bỏ qua theo yêu cầu** | Cùng [ghi nhận P29](artifacts/p29/README.md#L5). Chưa tìm thấy mô tả riêng cho P28. Phần ánh sáng và địa hình đã có ở P29. |
| P2 | **Chưa đủ căn cứ phân loại** | [Nhật ký P1 → P3](artifacts/game-progress.md#L49-L51) có công việc chuyển động chiến đấu cùng P1 nhưng thiếu nhãn P2 riêng. Chưa có bằng chứng P2 bị bỏ. |

Không có căn cứ gán trang bị, nhiệm vụ, sinh tồn hoặc tính năng trực tuyến vào P23, P26, P27 hay P28. Các đề xuất này được theo dõi riêng tại mục 5.

## 2. Đã làm trên máy nhưng chưa thấy trên game2

Khi kiểm tra, [game2](https://game2.cuongnm.click/) trả về tệp chính `index--PgYmWek.js` và `index-BjNVyXkd.css`. Mã phiên bản công khai là [f879eb7 · P29](https://github.com/cuong9000/tran-ma-quan/commit/f879eb77af4fc0f6bf8f9921f0aaf0c0e6f1d3ec). Bản dựng trên máy dùng `index-466lxeEl.js` và `index-BheKlrtl.css`. Nhánh main đã có thêm hai commit [dcf4623](https://github.com/cuong9000/tran-ma-quan/commit/dcf4623) và [55b78d6](https://github.com/cuong9000/tran-ma-quan/commit/55b78d6).

| Mốc | Nội dung có trên máy | Cần kiểm tra khi phát hành |
|---|---|---|
| [P30 · Quân địch](artifacts/p30/README.md) | Giáp, hoạt ảnh đánh và ngã, phản ứng trúng đòn, thú cưỡi, chi tiết năm trùm và giảm chi tiết theo khoảng cách. | Độ rõ khi ngắm và số khung hình lúc đông quân ở Sơn Môn, bãi biển và khi trùm xuất hiện. |
| [P31 · Biến cố](artifacts/p31/README.md) | 14 loại biến cố, cảnh báo, song tướng, cứu trợ và điều chỉnh theo lối chơi. Lưu lịch sử biến cố khi vào trại. | Kiểm tra cảnh báo, tạm dừng, tiếp tục từ trại và tính nhất quán của lịch sử khi tải lại. |
| [P32 · Độ khó](artifacts/p32/README.md) | Thường, Ác Mộng, Thiên Kiếp. Có trợ lực, tinh anh, chiến thuật trùm, hướng dẫn phép, mốc lưu và kỷ lục theo vùng và độ khó. | Kiểm tra mốc cũ, chuyển độ khó, thua liên tiếp, trợ lực và không ghi đè mốc khác. |
| [P33 · Thần Thú Hộ Thành](artifacts/p33/README.md) | Bảng Chỉ huy mới, chân dung, xoay mô hình 3D và hiệu ứng cho Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ, Kiếm Tiên. Cơ chế gọi trợ thủ đã có từ P25. | Kiểm tra xem và gọi riêng, phí Ma Hồn, khóa trong lúc tập kết, thời gian trợ chiến 10 giây và hồi chiêu 16 giây. |

## 3. Việc vận hành cần làm trước khi đưa P33 lên web

| Mã cũ | Ưu tiên đề xuất | Hiện trạng và cách nghiệm thu |
|---|---|---|
| C01 | Cao | **Xác minh luồng phát hành thực tế.** [Workflow GitHub](.github/workflows/game2.yml) xuất bản nhánh game2-build. [Script cục bộ](ops/game2-main.sh) đọc thẳng main, còn [nhật ký](artifacts/game-progress.md#L5) ghi P29 phát hành thủ công. README có sửa cục bộ và script game2-main.sh chưa được Git theo dõi. Đối chiếu cron, bản script đã cài và log cPanel rồi thống nhất tài liệu và mã được quản lý. |
| C01 · Tệp giấy phép | Cao | **Đã tái hiện chênh lệch trên máy.** Trong 54 tệp của bản dựng chỉ [pixelfx-LICENSE.txt](public/pixelfx-LICENSE.txt) bị quy tắc ở [game2-main.sh](ops/game2-main.sh#L35-L39) loại. [Bộ kiểm tra phát hành](ops/check-release.mjs#L17-L30) yêu cầu tệp đó. Nếu máy chủ dùng cùng quy tắc, script sẽ dừng trước khi chép. Giữ giấy phép, đồng bộ danh sách tệp cho phép và thử toàn bộ bản dựng trên môi trường thử. Chưa xác định nguyên nhân game2 đang ở P29. |
| C02 | Cao | **Thử cập nhật và quay lại bản trước bằng bản sao dữ liệu.** [Mã lưu](src/save.ts#L83-L124) nhận v1/v2, 2 hoặc 4 thời gian hồi chiêu. P33 có thêm lịch sử biến cố, độ khó và khóa theo độ khó. Thử P29 → P33 → P29 trên cùng nguồn trang thử, bảo toàn trại 3/6/9, máu, tiền, thẻ, vũ khí và kỷ lục. Nếu vẫn giữ P7 làm bản dự phòng thì phải kiểm tra thêm trường hợp P7 chỉ đọc hai phép. |
| C03 | Cao | **Thử gián đoạn phát hành.** Trên môi trường thử, mô phỏng lỗi build và dừng lúc chép tệp. Kiểm tra trang cũ tải được, lần thử sau tự phục hồi, HTML và mã phiên bản chỉ đổi sau khi đủ tài nguyên. |
| C04 | Vừa | **Giám sát sau phát hành.** [Nhánh bỏ qua khi mã khớp](ops/game2-main.sh#L18-L22) chỉ kiểm tra HTML và phiên bản. Cần kiểm tra cả JS, CSS, hình, âm thanh và giấy phép. Đặt cảnh báo lỗi lặp, chính sách giữ log và bản dự phòng. |

## 4. Giao diện, dữ liệu và luật chơi cần thống nhất

| Mã | Hiện trạng quan sát được | Việc còn lại |
|---|---|---|
| A01 · Cao | [Màn chuẩn bị](src/briefing.ts#L84-L86) chỉ lấy hai phép đầu. [Ảnh chuẩn bị](artifacts/audit-p33-1228/mobile-briefing.png) có Băng và Lôi, [ảnh trong trận](artifacts/audit-p33-1228/mobile-active-play.png) có đủ bốn. | Hiện Băng Q 35, Lôi E 50, Hỏa F 65 và Kiếm G 80. Ghi rõ Kiếm miễn phí khi đầy Tuyệt kỹ. Kiểm tra cả màn nhỏ, dọc, ngang và lúc có nút Tiếp tục. [Hướng dẫn trong trận](src/tutor.ts#L4-L28) đã có. |
| A02 · Cần quyết định | [Đặc tả sảnh](tran-ma-quan-spec/docs/05-ui-ux-specification.md#L10-L20) có Nâng cấp. [Sảnh hiện tại](src/portal.ts#L43-L50) dẫn tới bản đồ, kho và thiết lập. Nâng cấp đã dùng được khi chơi. | Chốt cho phép xem hay nâng ngay từ sảnh với bản lưu tương ứng, hoặc cập nhật thiết kế để chỉ nâng từ trại. Nếu mở từ sảnh, thử trừ tiền đúng và tránh nhận lại thưởng. |
| A05 · Cần quyết định | [Chuyển động tàu](src/game.ts#L133-L150) và [đổ bộ](src/landing.ts) dùng công thức và các trạng thái. [Thiết kế ban đầu](tran-ma-quan-spec/docs/01-game-design-document.md) mô tả đường qua mốc. | Kiểm tra khoảng cách giữa tàu, vị trí cập bến, hướng quay và khả năng bắn tới. Chỉ cần đổi sang đường cấu hình nếu muốn biên tập tuyến hoặc kết quả hiện tại không đạt. |
| Đội hình và đợt 8 | [Mô tả cũ](tran-ma-quan-spec/docs/02-gameplay-specification.md) nêu tàu bọc giáp và đơn vị công thành. [Cấu hình vũ khí](tran-ma-quan-spec/specs/weapons.json) nhắc armored_warship nhưng [danh mục địch](tran-ma-quan-spec/specs/enemies.json) chưa có mã này. [Kế hoạch Hải Long Quan hiện nay](src/pass.ts#L35-L43) tập trung kỵ binh và đổ bộ. | Chốt giữ đội hình hiện tại hay thêm tàu bọc giáp. Sửa tham chiếu dữ liệu nếu bỏ loại tàu này. |
| Điều kiện thắng và nghỉ trại | Bản gốc yêu cầu hạ trùm cùng quân bắt buộc. [Liên chiến](README.md#L134) giữ địch qua đợt, chỉ nghỉ sau 3/6/9 và cho thắng đợt 10 bằng hạ trùm **hoặc** đủ chỉ tiêu. | Đồng bộ tài liệu và tiêu chí kiểm thử cho từng chế độ. Giữ hai đường thắng đã thiết kế nếu chưa có quyết định thay luật. |
| Dữ liệu phép và chiến dịch | [skills.json](tran-ma-quan-spec/specs/skills.json) nêu tối đa 8 địch, còn [Kiếm Liên chiến](src/swordRain.ts#L9-L16) chọn 24 tại Sơn Môn hoặc 12 ở vùng khác. Chỉ tiêu và quân mới còn nằm ở [pass.ts](src/pass.ts) và [regionalAssault.ts](src/regionalAssault.ts). | Ghi rõ nguồn dữ liệu của chế độ cũ và Liên chiến. Sửa riêng cấu hình JSON chưa đủ để chỉnh trận mới. |
| Hình ảnh · Tùy chọn | [Tự đánh giá P33](artifacts/p33/README.md) lưu ý Sơn Môn đông và dễ rối, đòn cào và kết giới có vùng sáng gắt, lông và tóc trợ thủ còn cách điệu. | Kiểm tra khả năng nhìn tâm ngắm, lõi yếu, cảnh báo và mức chói trên máy thật trước khi quyết định đầu tư thêm vào tạo hình. |

## 5. Đề xuất mở rộng còn thiếu

Đây là các ý tưởng trong [danh sách P9](CONG-VIEC-CON-LAI.md#L56) và [thiết kế gốc](tran-ma-quan-spec/docs/01-game-design-document.md#L78-L83). Chưa có căn cứ coi chúng là điều kiện phải hoàn thành để phát hành P33.

| Mã cũ | Đã có | Phần chưa thấy triển khai và tiêu chí đề xuất |
|---|---|---|
| D03 · Trang bị | Ba vũ khí, bậc I–V, chọn vũ khí khởi đầu, thẻ và rèn. | Phẩm chất, vật phẩm rơi, túi đồ và trang bị hiếm. Cần định nghĩa chỉ số, nguồn nhận, so sánh, thay đồ và lưu lại sau khi tải trang. |
| D08 · Nhiệm vụ | Có chỉ tiêu chiến đấu từng đợt. | Chưa thấy danh sách nhiệm vụ độc lập, tiến độ xuyên trận và nút nhận thưởng một lần. |
| D08 · Thành tựu | [Chiến tích cá nhân](src/honours.ts#L42-L72) có sao, thời gian và độ chính xác theo vùng, độ khó. | Chưa thấy bộ thành tựu có điều kiện mở, trạng thái đã nhận thưởng và trang tra cứu riêng. |
| D08 · Thưởng ngày | Có thưởng chiến đấu, tinh anh và trùm. | Chưa thấy điểm danh, lịch đặt lại hay điều kiện chống nhận lặp. Cần chốt chính sách thời gian trước khi phát triển. |
| D09 · Sinh tồn | Năm vùng có chiến dịch 10 đợt và ba mức khó. | Chưa có vòng chơi vô tận. Nếu mở, cần tăng áp lực theo đợt, quy tắc kết thúc, kỷ lục riêng và thử độ ổn định khi chơi lâu. |
| D10 · Trực tuyến | Tiến độ trong IndexedDB, thiết lập và kỷ lục trên trình duyệt. | Chưa có tài khoản, đồng bộ đám mây, bảng xếp hạng chung, xác thực điểm và xử lý xung đột tiến độ. [Thiết kế](tran-ma-quan-spec/docs/01-game-design-document.md#L23-L24) loại dịch vụ tài khoản, nhiều người chơi và thương mại hóa khỏi bản đầu. |

## 6. Các việc còn thiếu bằng chứng kiểm thử

| Mã cũ | Đã có bằng chứng gì | Việc cần làm tiếp |
|---|---|---|
| B01 · Cao | [P33](artifacts/p33/README.md#L38-L40) ghi 107–186 lượt vẽ khi chơi trên máy tính, 68–124 ở mức thấp. Hải Long Quan có cảnh đạt 618.069 và 311.884 tam giác tương ứng. | Đo FPS, thời gian mỗi khung và bộ nhớ trên máy tính, Android và iPhone thật. Ghi cấu hình máy, chất lượng, đợt 4, đợt 10, cảnh quân đông và khi dùng F/G cùng trợ thủ. [Mục tiêu](tran-ma-quan-spec/docs/03-technical-architecture.md) là 60 FPS máy tính, ít nhất 30 FPS trên điện thoại hỗ trợ. |
| B02 · Cao | Có Chrome máy tính và cảm ứng giả lập. [P20](artifacts/p20/README.md) thử hai ngón, đổi hướng, mất tiêu điểm và khôi phục WebGL. | Kiểm tra P33 trên Edge, Firefox, Safari, Chrome Android và Safari iOS. Thử mở âm thanh, giữ bắn trong lúc vuốt, xoay, đổi tab, mất mạng, tiếp tục từ trại. |
| B03 · Cao | [P30](artifacts/final-evidence.md#L41) dùng tăng sát thương để kiểm tra chiến dịch. [P32](artifacts/p32/README.md#L42) có ba trận tự động ở Hải Long Quan, gồm hai kiểu thắng và một lần thua rồi thử lại. | Chơi đủ 10 đợt trên bản dựng P33 bằng thao tác bình thường ở năm vùng. Ghi lần thắng bằng hạ trùm và đủ chỉ tiêu, thua, thử lại, tải lại và tiếp tục. Không tua thời gian hoặc gọi trực tiếp hàm sát thương. |
| B04 · Cao | [Mô phỏng P32](artifacts/p32/README.md#L32-L42) có 10.000 trận ở lượt cuối. Thắng 77,95% Thường, 38,95% Ác Mộng và 9% Thiên Kiếp. | Thử với người mới và người đã quen. Đo thời gian qua vùng đầu so với 8–15 phút dự kiến, điểm thua, máu còn lại, cách dùng F/G, nâng cấp và việc hiểu cảnh báo. Đặc biệt xem Sơn Môn có quá khó và Thiên Tiên Đài có quá dễ hay không. |
| B05 · Vừa | Có [khôi phục khi mất WebGL](artifacts/p20/README.md#L26-L34) và kiểm tra tái sử dụng hiệu ứng. | Chạy lặp trận, chuyển vùng, mở đóng Chỉ huy, đổi chất lượng, thử lại và về sảnh. So sánh bộ nhớ, hình học, kết cấu, nguồn âm trước và sau. Lặp mất WebGL khi có trợ thủ và khi qua trại. |
| B06 · Vừa | [Vite](vite.config.ts) đã tách gói. Tệp JS chính lần này 495,45 kB, gzip 197,64 kB. Hai lượt Chrome ghi nhận khoảng 1,47 MB tài nguyên đã nhận khi sảnh hiện ra, chưa tính các tải về sau. | Đo lại lúc chưa có bộ nhớ đệm, thời gian tới khung chơi đầu, bộ nhớ đồ họa và chi phí cùng một cảnh ở cả ba mức chất lượng. Chưa có ngân sách tải và bộ nhớ được chốt cho từng nhóm máy. |
| B07 · Vừa | Các thử nghiệm [Kiếm](src/swordRain.test.ts) và [Hỏa](src/meteor.test.ts) đã kiểm tra mục tiêu ẩn, chết hoặc đổi ID, vùng cháy và dừng khi thắng. | Kiểm tra cụ thể F/G đang chạy khi vào trại 3/6/9, sau khi tiếp tục không gây sát thương hay nhận thưởng lần nữa. Nếu duy trì chế độ cũ, thêm trường hợp trên 8 mục tiêu cho [bài thử P9](src/p9.test.ts). |

**Điểm cân bằng cần theo dõi** — Nhóm bot mới thắng 615/1.500 trận Thường, tức 41%. Riêng Sơn Môn là 17,33%, Hải Long Quan 48,67%. Tại Thiên Tiên Đài, nhóm nỏ và nhóm chỉ huy mỗi nhóm thắng 300/300 ở mức Thường. Đây là kết quả mô phỏng với bốn kiểu chơi, chưa đại diện cho người chơi thật.

### Tư liệu và độ phủ kiểm thử

- **Danh mục ảnh P33** — [Kết quả](artifacts/p33/qa.json) có 33 cảnh. [Danh mục](artifacts/p33/manifest.json) khai báo 29. Bổ sung hai trạng thái xoay mô hình và giảm chuyển động cho cả máy tính lẫn cảm ứng vào [đoạn tạo danh mục](p33-qa.mjs#L14-L16). Bốn cảnh đã có kết quả.
- **Liên kết cũ** — Trong bản trên máy, 57/126 liên kết tệp ở README và 338/690 ở báo cáo tổng hợp thiếu tệp đích. Gộp lại có 333 đường dẫn khác nhau, gồm video đổ bộ và tư liệu các mốc cũ. [Danh sách đường dẫn](artifacts/audit-p33-1228/references.json). Khôi phục từ bản lưu hoặc đánh dấu tư liệu chỉ có ở máy tạo. Kiểm tra riêng README P29–P33 không có liên kết tệp bị thiếu.
- **Phạm vi kiểm thử tự động** — Lệnh npm test chỉ quét src. [Bài thử mô hình boong tàu](ops/deck-proof.test.ts) ở ngoài bộ này và có ghi ảnh, nên không được tính vào con số 571. Khi sửa phần thuyền, chạy riêng và lưu ảnh vào thư mục dành cho lượt đó.

## 7. Những việc có thể gỡ khỏi danh sách tồn P9

| Mã | Đã triển khai | Giới hạn còn lại |
|---|---|---|
| A03, A04 | [Năm nhánh tu luyện](src/balance.json#L27-L33), mỗi nhánh ba bậc. Mỗi bậc tăng 150 máu tối đa, 75 hiệu quả sửa, 20 trần linh lực, 15% sát thương phép hoặc giảm 10 điểm phần trăm thời gian hồi tính theo mốc gốc. [Bài thử](src/training.test.ts). | Duy trì kiểm tra bản lưu và giới hạn chỉ số khi thay đổi cân bằng. |
| D01 | [Đường không P12](artifacts/game-progress.md#L64), địch bay và bổ nhào, cảnh báo hướng, thử nghiệm [địch bay](src/flight.test.ts). | Còn xác minh trên điện thoại thật. |
| D02 | Đồ họa, chuyển động, hiệu ứng quân địch và trợ thủ đã qua nhiều đợt nâng cấp, gồm [P29](artifacts/p29/README.md), [P30](artifacts/p30/README.md), [P33](artifacts/p33/README.md). | Chưa kết luận hiệu năng thiết bị thật. |
| D04 · Sơn Môn | [Đường núi, Ma Trảo, xe đá và Thiết Giáp Vương](src/pass.ts#L13-L25). | Kiểm tra độ khó cho người mới và độ rõ khi đông quân. |
| D05 · U Minh Cốc | [Rừng độc, Ảnh Quỷ, Độc Hoa và Mộc Yêu Vương](src/pass.ts#L43-L47). | Kiểm tra cảnh báo hai cánh và khả năng nhận diện vùng độc trên màn hình nhỏ. |
| D06 · Thiên Tiên Đài | [Quân bay, kiếm trận và Thiên Hỏa Phượng](src/pass.ts#L48-L53). | So sánh mức Thường với hai nhóm bot thắng toàn bộ ở mục B04. |
| D07 · Ma Vực | [Hắc Vệ, Ma Ấn, Huyết Tướng và Ma Đế](src/pass.ts#L54-L59). | Thử hai đường thắng cuối trận và kiểm tra kỷ lục lưu theo độ khó. |

[Bản đồ](src/portal.ts#L26-L33) cho chọn trực tiếp cả năm vùng, gồm Hải Long Quan. Nếu muốn mở tuần tự theo chiến thắng như đề xuất P9, cần quy tắc riêng và xử lý người đã có tiến độ.

## 8. Kiểm tra đã chạy trong lượt rà soát này

| Hạng mục | Kết quả |
|---|---|
| Máy chủ | Vite trên 127.0.0.1 cổng 5173 trả HTTP 200. Đã mở Chrome bình thường. |
| Kiểm thử mã | `npm.cmd test -- --maxWorkers=3` đạt 571/571 trong 64 tệp. |
| Bản dựng | `npm.cmd run build -- --outDir dist/audit-p33-1228` qua TypeScript và Vite. Đã chuyển riêng bản dựng vào thư mục kiểm tra. Dùng quy tắc của [check-release](ops/check-release.mjs) với đường dẫn public điều chỉnh cho thư mục này, đạt 54 tệp, không có công cụ thử trong JS bản dựng. |
| Chuột và bàn phím | [Chrome 1280 × 720](artifacts/audit-p33-1228/desktop.json). Chọn Hải Long Quan từ bản đồ, vào đợt 1, bắn 30 → 29 viên, mở Chỉ huy bằng C, chọn Chu Tước, kiểm tra nút gọi bị khóa khi tập kết, đóng bảng, Esc và tiếp tục. [Chuẩn bị](artifacts/audit-p33-1228/desktop-briefing.png) · [Bắn](artifacts/audit-p33-1228/desktop-active-play.png) · [Chỉ huy](artifacts/audit-p33-1228/desktop-command.png). |
| Cảm ứng giả lập | [Chrome 844 × 390](artifacts/audit-p33-1228/mobile.json). Dùng các nút chạm, bắn 30 → 29 viên, xem Chu Tước, đóng bảng, tạm dừng và tiếp tục. [Chuẩn bị](artifacts/audit-p33-1228/mobile-briefing.png) · [Bắn](artifacts/audit-p33-1228/mobile-active-play.png) · [Chỉ huy](artifacts/audit-p33-1228/mobile-command.png). |
| Phạm vi | Hai lượt dùng hồ sơ Chrome riêng trên bản dựng, không ghi tiến độ của người dùng. Không ghi nhận lỗi trang, console hay phản hồi HTTP từ 400 trở lên. [Kịch bản kiểm tra](artifacts/audit-p33-1228/check.mjs) và [sáu cảnh](artifacts/audit-p33-1228/manifest.json) lưu cục bộ. Chưa chơi hết 10 đợt, chưa gọi trợ thủ thành công trong lượt này, chưa thử điện thoại thật hoặc trình duyệt khác. |

**Thứ tự đề xuất** — Sửa hướng dẫn bốn phép và xác minh luồng phát hành trước. Sau đó thử dữ liệu P29 ↔ P33 và chơi đủ chiến dịch trên thiết bị mục tiêu. Dùng kết quả người chơi thật để chỉnh cân bằng. Chỉ mở lại P26 hoặc các đề xuất D03, D08–D10 khi có mô tả phạm vi phù hợp.
