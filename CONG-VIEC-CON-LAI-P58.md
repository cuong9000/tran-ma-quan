# Trấn Ma Quan · Công việc còn mở sau P58

Báo cáo ghi nhận trạng thái ngày 30/12/2026 trước khi đẩy P53–P58 lên GitHub và hosting. Các số liệu phiên bản và tình trạng chưa phát hành bên dưới thuộc thời điểm kiểm tra. Xem [mã phiên bản đang chạy](https://game2.cuongnm.click/game2-version.txt) để đối chiếu sau khi triển khai.

Có **12 đầu việc** gồm 1 việc phát hành, 7 việc kiểm thử và cân bằng, 1 việc giao diện, 2 việc tài liệu và 1 mốc chưa rõ phạm vi. Các mức ưu tiên là đề xuất. Phần đã chủ động bỏ qua và ý tưởng chưa duyệt được liệt kê riêng.

[Bằng chứng kiểm tra và 240 lần mô phỏng](artifacts/p58-audit.json) · [Nhật ký mốc](artifacts/game-progress.md) · [Ảnh và video trùm](artifacts/p58/index.html)

## 1. Năm mốc đã làm nhưng chưa phát hành

Xác minh đầu nhánh GitHub bằng `git ls-remote`. HEAD trên máy, [GitHub main](https://github.com/cuong9000/tran-ma-quan/commit/1414dd0db86e2737c0d69d6a80f53d94875c7168) và [mã phiên bản hosting](https://game2.cuongnm.click/game2-version.txt) cùng là `1414dd0db86e2737c0d69d6a80f53d94875c7168`. Mã này đứng sau commit P47–P52 và chỉ thay cách chạy kiểm thử. Trang đang chạy tải `index-BLuAhqAv.js`, bản P58 vừa dựng có `index-BkUx3Ohc.js`.

| Mốc | Đã có trên máy | Trạng thái |
|---|---|---|
| [P53](artifacts/p53/README.md) | Nội thành 3D, cảnh riêng năm quan, cư dân và liên thông Phòng tuyến | Chưa lên main và hosting |
| [P55](artifacts/p55/README.md) | Sáu thẻ pháp bảo 3D, xem trước và nhận hiệu ứng | Chưa lên main và hosting |
| [P56](artifacts/p56/README.md) | Bản đồ thế giới 3D của năm quan | Chưa lên main và hosting |
| [P57](artifacts/p57/README.md) | Camera bay từ bản đồ vào chiến trường | Chưa lên main và hosting |
| [P58](artifacts/p58/README.md) | Mô hình, tụ lực, ra đòn và phá chiêu của năm trùm | Chưa lên main và hosting |

**01 · Phát hành, ưu tiên cao.** Rà soát cả tệp chưa được Git theo dõi, chạy thử từ bản checkout sạch, sau đó phát hành khi có yêu cầu. Đối chiếu mã phiên bản, JS/CSS và vào trận trên trang công khai. Kiểm tra quy trình khôi phục nếu phát hành dở dang. [Hướng dẫn hosting](README.md#L462) mô tả cron đọc main trực tiếp. Đẩy main có thể làm hosting cập nhật.

## 2. Kiểm thử và cân bằng

| Mã | Ưu tiên | Phần còn mở | Điều kiện để khép lại |
|---|---|---|---|
| 02 | Cao | Phép đối chiếu trong [p41-sim.mjs](p41-sim.mjs#L63) dừng ở dòng 67 vì dữ liệu hiện tại khác P40 | Đối chiếu các thay đổi luật từ P45, phân loại chênh lệch dự kiến và bất thường. Giữ dữ liệu P40/P41 để tham khảo và lập bộ kết quả chuẩn mới sau khi xác minh. |
| 03 | Cao | Thiên Kiếp tập trung thất bại ở đợt 6 và 9. Chưa có chiến thắng bằng hạ trùm trong 240 lượt vừa chạy | Đo theo quan, đợt và cách chơi. Thử ưu tiên trùm so với dọn quân, đổi vũ khí và thần thú. Kiểm tra thêm người mới và người chơi quen trước khi điều chỉnh chỉ số. |
| 04 | Cao | Chưa có bằng chứng chơi tay xuyên suốt đợt 1–10 trên bản hiện tại ở cả năm quan | Thử chiến dịch đúng tốc độ, ghi cả hai đường thắng, thất thủ, chơi lại và tiếp tục từ trại. Chú ý lúc Cự trảo hoặc quái bay che lõi ở cự ly gần. |
| 05 | Cao | Chưa đo trên Android và iPhone thật, thiếu kiểm tra chéo trình duyệt cho bản mới | Đo FPS, độ trễ khung hình, bộ nhớ, nhiệt độ khi đông quân và khi đồng thời dùng F/G, thần thú và trùm. Thử Chrome Android, Safari iOS/macOS, Edge và Firefox. Kiểm tra giữ bắn kết hợp vuốt, đổi hướng, mất tiêu điểm, âm thanh. [Mục tiêu dự án](tran-ma-quan-spec/docs/03-technical-architecture.md#L106) là 60 FPS máy tính, tối thiểu 30 FPS trên điện thoại hỗ trợ. |
| 06 | Cao | Chưa xác minh toàn bộ quá trình chuyển bản lưu rồi quay lui sau khi chơi tiếp | Dùng bản sao trại đợt 3/6/9. Thử tệp P36 thực và bản đã lưu lại sau thay đổi ở P53–P58. Đối chiếu tiền, thẻ, công trình, tiến trình, máu và hồi chiêu thần thú. [P38](artifacts/p38/README.md#L28) đã thử 60 lượt P29/P33, còn P36 là dữ liệu mô phỏng. |
| 07 | Vừa | Thiếu kiểm tra kết hợp khi qua trại lúc hiệu ứng đang chạy | Thử Hỏa, Kiếm, triệu hồi và phản kích sát cuối đợt 3/6/9, vào trại rồi tải lại. Không được cộng thưởng hoặc gây sát thương hai lần, không hồi sinh thần thú đã mất. |
| 08 | Vừa | Chưa kiểm tra phiên dài sau khi bổ sung các cảnh và mô hình 3D | Lặp đổi quan, đổi chất lượng, mở nội thành, gọi và thu hồi thần thú. Theo dõi số đối tượng, texture, âm thanh và bộ nhớ. Gây mất WebGL ở nhiều thời điểm, kiểm tra [màn phục hồi](src/contextRecovery.ts) và đọc đúng mốc sau khi tải lại. |

### Kết quả chạy lại ngày 30/12

- `npm test -- --maxWorkers=1` đạt 901/901 trong 105 tệp. `npm run build` và `node ops/check-release.mjs` đạt, 75 tệp được kiểm tra. Bộ mô phỏng lịch sử bên dưới chạy riêng ngoài Vitest.
- Kiểm tra P58 ban đầu dùng [startPass](src/main.ts#L1876) hoặc [mốc cũ không có battle](p58-release.mjs#L35). Lần này đã chạy thêm 10 lượt trên Chrome 1280 × 720 bằng [p41Boss](src/main.ts#L1736) với chiến dịch có BattlePlan, Thiên Kiếp, seed 41. Năm lượt để trùm tung chiêu đều ghi nhận phát chiêu. Năm lượt giữ chuột bắn nỏ đều phá chiêu thành công, mỗi lượt 13 phát. Không dùng hàm gán trúng đạn của P58. Cảnh thử đặt sẵn đợt 10 và 32% HP, tự căn tâm ban đầu và chạy nhanh đồng hồ. Chưa thay thế kiểm tra chơi tay cả chiến dịch.
- Chạy lại bộ P41 trên mã hiện tại, chỉ đổi nơi ghi kết quả để bảo toàn dữ liệu cũ. Các tiến trình đã ghi đủ 240 lượt trước khi kiểm tra khớp dữ liệu cũ bị dừng. Dưới đây là thống kê trực tiếp từ 240 bản ghi. Mỗi quan dùng 12 seed và 4 chiến thuật, gồm không gọi thần thú và ba phương án dùng Kiếm Tiên.

| Quan | Thắng theo chỉ tiêu | Hạ trùm để thắng | Thua đợt 6 | Thua đợt 9 | Tổng thua |
|---|---:|---:|---:|---:|---:|
| Sơn Môn | 8/48 | 0 | 13 | 27 | 40 |
| Hải Long Quan | 1/48 | 0 | 3 | 37 | 47 |
| U Minh Cốc | 33/48 | 0 | 14 | 0 | 15 |
| Thiên Tiên Đài | 42/48 | 0 | 2 | 4 | 6 |
| Ma Vực | 22/48 | 0 | 25 | 0 | 26 |
| **Tổng** | **106/240** | **0** | **57** | **68** | **134** |

125/134 lượt thua tập trung ở đợt 6 và 9. Cả 106 trận gặp trùm đều thắng theo chỉ tiêu. Đây là kết quả của một cách điều khiển tự động. Không suy ra người chơi không thể hạ trùm.

Phép so sánh kiểm tra sáu trường gồm kết quả, máu, đợt, số hạ địch, số lần bắn trúng và tổng số phát bắn. Cả 20 trường hợp chung với P40 có ít nhất một trường khác, trong đó 1 trường hợp khác kết quả trận. So với [P41](artifacts/p41/campaigns.json), 24/240 lượt đổi kết quả trận. Đã chạy lại trường hợp đầu tiên ở Sơn Môn, seed 39, không triệu hồi. Mã P41, P42–P43 và P44 cùng ghi 1.451 địch. Từ commit P45–P46 `e1926af` tới bản trên máy đều ghi 1.416 địch. Trường hợp này đều thua đợt 9. Chưa xác định nguyên nhân cho toàn bộ các chênh lệch.

## 3. Giao diện, tài liệu và phạm vi

| Mã | Ưu tiên | Việc còn mở |
|---|---|---|
| 09 | Vừa | [Nút Thu hồi](src/commandPanel.ts#L75) chỉ giải thích về phí và hồi chiêu qua thuộc tính title. Cần dòng giải thích đọc được bằng cảm ứng ở cả VI và EN. |
| 10 | Vừa | [README](README.md) dừng ở P46 tại thời điểm rà soát. Mục lục P53–P58 đã được thêm khi chuẩn bị phát hành. Còn bổ sung P47–P52, cập nhật hướng dẫn và xử lý đường dẫn cũ. Có 57 liên kết thiếu đích trong README và 340 trong [báo cáo tổng hợp](artifacts/final-evidence.md), trỏ tới 334 đường dẫn khác nhau trong thư mục hiện tại. Các README của P53 và P55–P58 đều có đủ đích liên kết cục bộ được kiểm tra. |
| 11 | Vừa | Đồng bộ tài liệu với thiết kế đang dùng. [Đặc tả sảnh](tran-ma-quan-spec/docs/05-ui-ux-specification.md#L10) có mục nâng cấp nhưng [trang chủ](src/portal.ts#L57) đặt luồng này trong trại. Mục tiêu [armored_warship](tran-ma-quan-spec/specs/weapons.json#L30) chưa có trong danh mục địch. [Mô tả Kiếm](tran-ma-quan-spec/specs/skills.json#L7) nêu 8 mục tiêu, còn [Liên chiến](src/swordRain.ts#L16) chọn 24 ở Sơn Môn và 12 ở các quan khác. Cần phân biệt luật theo chế độ trước khi sửa. |
| 12 | Chờ xác định | [P26](artifacts/p29/README.md#L5) được ghi là chưa triển khai. Chưa tìm thấy phạm vi và tiêu chí gốc, không tự gán cho tính năng mới. P2 chỉ thiếu nhãn riêng, chưa đủ căn cứ ghi là bỏ dở. |

## 4. Bỏ qua và chưa cam kết

- **Bỏ qua theo yêu cầu** gồm [P10](artifacts/game-progress.md#L113), [P23](artifacts/game-progress.md#L61), [P27 và P28](artifacts/p29/README.md#L5), [P54](artifacts/game-progress.md#L9). P54 là phương án Lò rèn thần binh 3D riêng. Tiệm rèn trong nội thành và luồng nâng cấp hiện có vẫn hoạt động.
- **Chưa chốt** tên và phạm vi P59. Các ý tưởng như túi đồ, trang bị rơi, nhiệm vụ, thành tựu có thưởng, điểm danh, sinh tồn vô tận, tài khoản, đồng bộ đám mây và bảng xếp hạng trực tuyến vẫn là [đề xuất](CONG-VIEC-CON-LAI-P37.md#L80).
- **Có thể gỡ khỏi danh sách cũ** gồm gợi ý Ma Hồn, đủ bốn phép khi chuẩn bị, thời lượng lần gọi cũ, xem tuyệt kỹ năm thần thú và nút VI/EN chỉ ở trang chủ. Giấy phép Pixelfx hiện [nhúng vào HTML](vite.config.ts#L14) và [được kiểm tra khi build](ops/check-release.mjs#L30). Đã thấy dấu giấy phép trên trang công khai.

**Thứ tự đề xuất** là phân tích sai khác mô phỏng, kiểm tra đợt 6/9 và hai đường thắng, kiểm tra trại cũ cùng thiết bị thật, sau đó chốt phát hành. Lượt rà soát này không sửa mã game, không thay đổi cân bằng, không đẩy Git hoặc triển khai hosting.
