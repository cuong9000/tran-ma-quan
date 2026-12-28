# Trấn Ma Quan · Công việc còn mở đến P37

**Cập nhật [P41](artifacts/p41/README.md)** — Mục 06–07 có 240 chiến dịch Thiên Kiếp với bốn chiến thuật, thêm lệnh Khóa trùm. Mục 11 đã đo năm trận đợt 10 khi dùng Kiếm Tiên và F, G, gồm 45 mốc cố định ở cấu hình thấp và năm lượt chạy liên tục. Còn đo trên điện thoại thật, phân tích sức ép đợt 6 và 9 tại Hải Long Quan, Sơn Môn và thử lối chơi chủ động hạ trùm.

**Cập nhật [P40](artifacts/p40/README.md)** — Mục 06–07 đã có thêm 720 tình huống đợt 6 và 180 chiến dịch trên ba độ khó cho mỗi phiên bản, gồm nhóm không gọi. Mục 10 đã chỉnh chân dung Kiếm Tiên. Mục 11 đã đo năm cảnh cấu hình thấp và kiểm tra bản dựng trên máy tính. Còn thử trên điện thoại thật, theo dõi Thiên Kiếp và các trận trùm đông quân.

**Cập nhật [P39](artifacts/p39/README.md)** — Mục 08 có video ghi đủ năm tuyệt kỹ từ trước khi kích hoạt đến sau khi kết thúc. Mục 10 đã có nút xem riêng, chuyển động và hiệu ứng, âm báo dùng lại âm thanh trong game. Mục 06–07 đã bổ sung 25 lượt ở đợt 6 theo luật chiến dịch mới. Còn thiếu thử nhiều độ khó, có hỗ trợ và đo trên thiết bị thật.

**Cập nhật [P38](artifacts/p38/README.md)** — Đã xử lý mục 01, 02 và 04 trên máy. Mục 05 đã thử 60 lượt chuyển trại P29/P33 qua P38 và đọc lại cùng dữ liệu trại P36 giả lập. Chưa xác minh khôi phục toàn bộ phiên bản phát hành. Mục 09 đã bổ sung điều kiện kích hoạt tuyệt kỹ. Các bảng dưới đây giữ nguyên kết quả rà soát trước khi sửa.

Rà soát ngày 28/12/2026. Phạm vi gồm game trên máy, mã nguồn, kết quả kiểm thử đã lưu, đầu nhánh GitHub và phiên bản công khai. Ưu tiên dưới đây là đề xuất. Báo cáo không thay đổi luật chơi, dữ liệu người chơi, GitHub hoặc hosting.

**Nên làm trước** — Sửa gợi ý Ma Hồn, xác minh đường phát hành và chốt cách chuyển bản lưu cũ. Sau đó thử đủ chiến dịch với năm thần thú trên bản dựng và thiết bị thật.

| Nơi kiểm tra | Trạng thái |
|---|---|
| Máy làm việc | [P34](artifacts/p34/README.md) kéo dài đợt, [P35](artifacts/p35/README.md) làm lại điện, [P36](artifacts/p36/README.md) nâng mô hình, [P37](artifacts/p37/README.md) thêm máu, chiến thuật và tuyệt kỹ. Các thay đổi này chưa được commit. |
| [GitHub main](https://github.com/cuong9000/tran-ma-quan/commit/55b78d6df883e4f2d24e324686d08080e567fff9) | Đọc trực tiếp bằng git ls-remote, đầu nhánh là 55b78d6, P33. Nhánh game2-build có mã riêng 90e6374. |
| [game2](https://game2.cuongnm.click/) | [Tệp phiên bản](https://game2.cuongnm.click/game2-version.txt) trả về f879eb7, P29. Trang nạp index--PgYmWek.js và index-BjNVyXkd.css. Cần đưa P30–P37 lên web khi phát hành bản mới. |

## 1. Vấn đề đã xác minh

### 01 · Cao · Sửa số địch còn phải hạ trong điện thần thú

[Bảng triệu hồi](src/commandPanel.ts#L39) dùng tỷ lệ Ma Hồn của chế độ cũ. [Số dư thật](src/command.ts#L46) ở chiến dịch mới tính theo vùng và làm tròn xuống trên tổng số địch hợp lệ đã hạ. Phần sai đã xác nhận là lời hướng dẫn. Nút triệu hồi vẫn dựa vào số dư thật.

Mỗi ô là **số hiển thị → số hạ cần thiết**. Điểm bắt đầu là 0 địch, 0 Ma Hồn, chưa chi tiêu và đã hết tập kết.

| Vùng | Thanh Long | Bạch Hổ | Chu Tước | Huyền Vũ | Kiếm Tiên |
|---|---:|---:|---:|---:|---:|
| Sơn Môn | 32 → 92 | 26 → 75 | 30 → 86 | 22 → 63 | 20 → 58 |
| Hải Long Quan | 8 → 27 | 7 → 22 | 8 → 25 | 6 → 19 | 5 → 17 |
| U Minh Cốc | 11 → 24 | 9 → 20 | 10 → 23 | 8 → 17 | 7 → 15 |
| Thiên Tiên Đài | 8 → 18 | 7 → 15 | 8 → 17 | 6 → 13 | 5 → 12 |
| Ma Vực | 11 → 23 | 9 → 18 | 10 → 21 | 8 → 16 | 7 → 14 |

- Đã chạy mã trò chơi trong bộ nhớ, gọi selectGuardian để đọc gợi ý, tăng bộ đếm hạ địch hợp lệ đến khi đủ tiền và gọi thử summon. Kết quả sai 25/25 trường hợp startCampaign và khớp 25/25 trường hợp đối chứng startPass. Phép thử này kiểm tra công thức, không thay cho 50 trận chơi bằng tay.
- **Cần làm** — Tìm số địch ít nhất để phần Ma Hồn kiếm thêm theo soulIncome bù đủ số còn thiếu. Kiểm tra lại cả hai chế độ khi đã có số dư lẻ theo tỷ lệ tích lũy, vừa mua nâng cấp, đã gọi một lần và sau khi tải trại.

### 02 · Cao · Hoàn thiện hướng dẫn trước trận

[Màn chuẩn bị](src/briefing.ts#L86) chỉ lấy hai phép đầu. Khi có nút Tiếp tục, cả khối phép được thay bằng nút đó. Bổ sung Băng Q, Lôi E, Hỏa F, Kiếm G cùng chi phí và điều kiện dùng Kiếm miễn phí khi đầy Tuyệt kỹ. Kiểm tra màn hình ngang, dọc và cả trường hợp đã có trại. Bốn phép đã dùng được trong trận.

### 03 · Cao · Thống nhất đường phát hành và giữ tệp giấy phép

- Đối chiếu 59 tệp của bản dựng P37 trên máy. Chỉ pixelfx-LICENSE.txt bị [quy tắc chép từ main](ops/game2-main.sh#L35) loại. [Bộ kiểm tra](ops/check-release.mjs#L30) bắt buộc có tệp này và [script đồng bộ game2-build](ops/game2-sync.sh) chấp nhận nó. Nếu máy chủ chạy đúng bản script main trên máy thì phát hành sẽ dừng trước bước chép. Chưa có nhật ký cPanel để xác nhận nguyên nhân game2 ở P29.
- Xác nhận cron, script thực tế và log cPanel. README mô tả cron lấy main, [workflow](.github/workflows/game2.yml) lại tạo nhánh game2-build. Script game2-main.sh trên máy chưa được Git theo dõi. Đồng bộ quy tắc kiểm tra, thử trên môi trường riêng, giữ giấy phép và cập nhật hướng dẫn vận hành.
- Kiểm tra lỗi giữa quá trình dựng và chép, phục hồi bản cũ, tải đủ JS, CSS, WebP, âm thanh, giấy phép. Xác minh HTML và mã phiên bản chỉ đổi khi tài nguyên đã sẵn sàng. Thêm cảnh báo khi lỗi lặp và kiểm tra cả tệp tĩnh khi mã phiên bản trùng.
- Khi phát hành, rà tệp mới P34–P37, đưa đúng nguồn và tài nguyên lên GitHub, đối chiếu mã phiên bản, tệp JS/CSS và chạy thử game2. Kiểm tra cron trước khi đẩy main vì có thể kích hoạt phát hành.

## 2. Thần thú và dữ liệu cần hoàn thiện hoặc kiểm chứng

| Mức | Công việc | Cách xác nhận hoàn tất |
|---|---|---|
| Cao | 04 · Chốt chuyển đổi thời gian của trại cũ | [Khôi phục](src/command.ts#L159) áp dụng 30/45 giây cho dữ liệu cũ 10/16 giây. Đã thử trực tiếp bản ghi thiếu HP. Gọi cách đó 5 giây thì còn 25 giây trợ chiến, hồi chiêu còn 40. Sau 12 giây, thần thú đã rời nhưng còn chờ 33 giây thay vì 4 theo luật cũ. Chọn giữ thời gian cũ cho lần gọi dở hay chuyển ngay sang luật mới, ghi rõ và thêm kiểm thử. |
| Cao | 05 · Thử cập nhật và quay lui bằng bản sao trại | Thử P29, P33, P36 lên P37 và quay lại bản dự phòng trên cùng địa chỉ thử. Xác minh trại 3/6/9, vùng, độ khó, máu thành, thẻ, tiền, nâng cấp, kỷ lục, Ma Hồn, HP và khiên thần thú, hồi chiêu, tuyệt kỹ đã dùng. Không để thần thú bị hạ hoặc thu hồi xuất hiện lại. |
| Cao | 06 · Kiểm tra cân bằng năm thần thú trong chiến dịch mới | [Mô phỏng P37](artifacts/p37/sim.json) có 69 lần gọi trong 5 chiến dịch Thường cùng hạt giống 37. Chỉ có 55 Chu Tước và 14 Bạch Hổ. Thêm Thanh Long, Huyền Vũ, Kiếm Tiên, nhiều hạt giống, ba độ khó, các lệnh và nhóm không triệu hồi. Đo thời gian sống, lần kích hoạt, sát thương, máu thành và tỷ lệ thắng. |
| Vừa | 07 · Kiểm tra độ bền ở tình huống bất lợi | Trong 25 cảnh [đợt 6 theo luật cũ](p37-sim.mjs), không bắn hỗ trợ, 17 lần bị hạ, 7 lần hết đợt khi còn sống, 1 lần trụ hết 30 giây. Kiếm Tiên bị hạ sau 8,3–16,4 giây, Bạch Hổ sau 12,97–19,9 giây. So sánh với trận mới có người hỗ trợ trước khi chỉnh HP, giáp hay chi phí. |
| Vừa | 08 · Bổ sung bằng chứng hình ảnh cho bốn tuyệt kỹ | [Dữ liệu video](artifacts/p37/motion/qa.json) ghi nhận cả năm bị thương. Chỉ Chu Tước sử dụng Niết Bàn trong clip. Quay thêm Lôi Đình Hộ Thể, Cuồng Nộ, Kim Cang Bất Hoại, Vạn Kiếm Quy Tông lúc bắt đầu, trong lúc hiệu lực và khi kết thúc. Có thể kèm giao diện để thấy số máu và khiên. |
| Vừa | 09 · Giải thích điều kiện dùng tuyệt kỹ | [Mô tả hiện tại](src/guardianCombat.ts#L6) cho biết tác dụng. Nên hiện rõ kích hoạt tự động một lần ở 30% HP nếu sống sót, ngoại lệ Chu Tước khi trúng đòn chí mạng và việc thu hồi không hoàn phí. Kiểm tra khả năng đọc trên cảm ứng, nơi khó xem chú thích khi rê chuột. |
| Tùy chọn | 10 · Tăng độ chân thực | Nút [Xem kỹ năng](src/guardianPreview.ts#L144) đang diễn đòn tấn công. Có thể thêm xem riêng tuyệt kỹ sinh tồn, hoạt cảnh và âm thanh riêng từng loài. Hiện có hiệu ứng trúng đòn, nứt giáp và tan biến. Cự ly đánh dựa trên điểm tuần tra, chưa mô phỏng va chạm từng chi. Kiểm tra chuyển động khi đổi mục tiêu giữa cú vồ và lúc địch quay về tuyến. |

## 3. Kiểm thử toàn game và tối ưu

| Mức | Công việc | Phạm vi còn thiếu |
|---|---|---|
| Cao | 11 · Hiệu năng thiết bị thật | [P37](artifacts/p37/README.md) ghi nhận Hải Long Quan với Chu Tước đạt 315.771 tam giác toàn cảnh ở cấu hình thấp, cao hơn mốc tham khảo 300.000 khoảng 5,3%. Đo FPS, thời gian khung hình và bộ nhớ trên máy tính, Android và iPhone khi đông quân, gặp trùm và dùng F/G cùng thần thú. Mục tiêu theo [đặc tả](tran-ma-quan-spec/docs/03-technical-architecture.md) là 60 FPS máy tính và ít nhất 30 FPS điện thoại hỗ trợ. Chưa có kết luận máy thật bị giật. |
| Cao | 12 · Chơi đủ 10 đợt ở năm vùng | Thử bản dựng ở tốc độ bình thường, không dựng sẵn cảnh, bằng bàn phím, chuột và cảm ứng. Ghi nhận hai đường thắng, thất thủ, thử lại, tải lại trại, đổi độ khó. Năm trận mô phỏng P37 đều thắng theo chỉ tiêu. |
| Cao | 13 · Kiểm tra nhiều trình duyệt | Chrome Android, Safari iOS, Safari máy tính, Edge, Firefox. Thử vuốt ngắm khi giữ bắn, mở Chỉ huy, xoay màn hình, đổi tab, mất tiêu điểm và mở lại âm thanh. |
| Cao | 14 · Cân bằng đợt và trùm với người thật | Thử người mới và người quen ở ba độ khó, ghi thời gian, điểm thua, cách dùng phép và tỷ lệ hạ trùm. [P34](artifacts/p34/README.md) có 13 lần hạ trùm trong 100 trận Thường mô phỏng, đều ở Hải Long Quan. Cần thử chủ động săn trùm ở bốn vùng khác. |
| Vừa | 15 · Độ ổn định khi chơi lâu | Lặp nhiều trận, đổi vùng và chất lượng, mở đóng điện, thu hồi và triệu hồi nhiều lần. Đo bộ nhớ, số mô hình, texture và nguồn âm. Thử mất rồi khôi phục WebGL khi thần thú đang đánh hoặc vào trại. Đo thời gian tải lần đầu ở ba mức đồ họa. |
| Vừa | 16 · Chuyển đợt khi hiệu ứng đang chạy | Thử Hỏa, Kiếm, đòn thần thú và phản kích đúng lúc qua trại 3/6/9. Khi tải lại, không được gây sát thương, nhận thưởng hay hồi sinh thêm lần nữa. |

## 4. Tài liệu, quyết định thiết kế và mốc lịch sử

- **17 · Tư liệu.** Rà đường dẫn tệp Markdown trên máy. [README](README.md) có 57 liên kết thiếu đích và [báo cáo tổng hợp](artifacts/final-evidence.md) có 338, tổng cộng 333 đường dẫn khác nhau sau khi bỏ trùng. Khôi phục hoặc ghi chú tư liệu lưu riêng. README P34–P37 không thiếu đích tệp. Danh mục P37 đã khớp 53/53 cảnh.
- **18 · Đồng bộ luật chơi.** Chốt có mở nâng cấp từ [sảnh](src/portal.ts#L49) hay chỉ trong trại. Xác nhận tuyến tàu, giữ hoặc bỏ tham chiếu [armored_warship](tran-ma-quan-spec/specs/weapons.json#L30) chưa có trong danh mục địch. Tách rõ luật cũ và Liên chiến về số mục tiêu [Kiếm](src/swordRain.ts#L16), chỉ tiêu, hai đường thắng, 40 lượt và trại 3/6/9.
- **19 · P26.** [Nhật ký P29](artifacts/p29/README.md) ghi chưa triển khai. Chưa xác định được phạm vi và tiêu chí nghiệm thu gốc. P2 thiếu nhãn riêng nên chưa đủ căn cứ coi là việc bỏ dở.
- **Đã chủ động bỏ qua.** [Nhật ký](artifacts/game-progress.md) và [P29](artifacts/p29/README.md) ghi P10, P23, P27, P28. Không tự động đưa lại vào kế hoạch. Địch bay đã có ở P12, phòng tuyến và thời tiết có ở P24.
- **Đề xuất mở rộng, chưa cam kết.** Trang bị rơi và túi đồ, nhiệm vụ xuyên trận, thành tựu có thưởng, điểm danh, sinh tồn vô tận, tài khoản, đồng bộ đám mây và bảng xếp hạng trực tuyến. Chiến tích cá nhân và chiến dịch 10 đợt đã có. Xem [danh sách P33](CONG-VIEC-CON-LAI-P33.md).

## 5. Phạm vi xác minh

Trong lượt rà soát này đã đọc mã, đối chiếu GitHub và game2, kiểm tra quy tắc nhận tệp bản dựng, đường dẫn tài liệu, danh mục cảnh, số liệu mô phỏng và mốc kỹ năng trong video. Đã chạy riêng phép thử gợi ý Ma Hồn và khôi phục bản ghi cũ trong bộ nhớ. [613 kiểm thử, 53 cảnh Chrome, 5 video và bản dựng](artifacts/p37/README.md) là kết quả lượt triển khai P37 đã lưu. Không chạy lại toàn bộ hay thử trên thiết bị thật trong lượt lập danh sách.
