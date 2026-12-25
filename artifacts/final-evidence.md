# Trấn Ma Quan · P9 · Tuyệt kỹ và liên trảm

[Thiên Hỏa](p9b/desktop-meteor.png) · [Vạn Kiếm](p9b/mobile-blades.png) · [Liên trảm](p9b/mobile-combo.png) · [Chí mạng](p9b/mobile-critical.png) · [Hải Long Vương](p9b/desktop-boss.png) · [Kiểm tra bản build](p9b/qa.json)

Hai kỹ năng dùng chi phí và hồi chiêu từ `skills.json`. Các thông số cân bằng mới là lựa chọn cho bản thử. Thiên Hỏa khóa vùng bán kính 12 đơn vị, gây 105 sát thương sau 0,55 giây rồi đốt thêm 3 lần, mỗi lần 22 sát thương. Vạn Kiếm gây 180 sát thương mỗi mục tiêu. Mã định danh địch giúp kiếm không đánh nhầm lính mới khi tái sử dụng mô hình. Liên trảm kéo dài 4 giây từ lần hạ địch gần nhất và cộng tối đa 5 vàng mỗi mạng. Năng lượng tích từ sát thương vũ khí và điểm yếu, được lưu cùng thời gian hồi cả bốn chiêu. Bản lưu cũ khởi tạo hai chiêu mới ở trạng thái sẵn sàng.

Agent magic9 dựng hiệu ứng Three.js, hud9 làm giao diện, phần tích hợp xử lý luật chiến đấu, nhập liệu, lưu và kiểm thử. Đã chạy `npm test` với 41 kiểm thử, `npm run build`, `node p9-qa.mjs` trên Chrome với phím F/G và chạm Hỏa/Kiếm. Cả bốn lượt đều có liên trảm và trừ linh lực. Bộ `artifacts/p9.json` xác nhận 10 ảnh kèm báo cáo WebGL và 1 báo cáo tương tác. Bản ZIP cục bộ có 26 tệp khớp dist. Vite cảnh báo gói JS 870,96 kB trước gzip. Chưa thử máy di động thật hoặc phát hành. Không quay video.

# Trấn Ma Quan · P8 · Âm thanh và thiết lập

[Chơi trên máy](http://127.0.0.1:5190/) · [Đợt 4](http://127.0.0.1:5190/?preview=4) · [Đợt 10](http://127.0.0.1:5190/?preview=10) · [Danh sách bằng chứng](p8.json) · [Kiểm tra âm thanh](p8b/qa.json) · [Hồi quy P7](p8b/regression.json) · [Hồi quy P6](p8b/p6-regression.json)

**Đạt trên Chrome cục bộ.** Kho dự án chưa định nghĩa mốc P8. Phạm vi lựa chọn dựa trên mục 6 và 10 của [đặc tả gameplay](../tran-ma-quan-spec/docs/02-gameplay-specification.md) và mục 6 của [đặc tả giao diện](../tran-ma-quan-spec/docs/05-ui-ux-specification.md). Giữ nguyên hai kỹ năng, luật chiến đấu và bản lưu chiến dịch v2.

| Màn hình | Máy tính | Cảm ứng giả lập |
|---|---|---|
| Trang chủ | [Nút loa](p8b/desktop-home.png) | [Sảnh](p8b/mobile-home.png) |
| Thiết lập | [Bật tiếng](p8b/desktop-settings.png) · [Tắt tiếng](p8b/muted.png) | [Dọc](p8b/mobile-settings.png) · [320 × 568](p8b/small-settings.png) · [667 × 375](p8b/landscape-settings.png) |
| Thiết lập khi tạm dừng | [Máy tính](p8b/desktop-paused-settings.png) | [Điện thoại](p8b/mobile-paused-settings.png) |
| Hai hướng địch | [Đợt 4](p8b/desktop-active-play.png) | [Đợt 4](p8b/mobile-active-play.png) |
| Hải Long Vương | [Cảnh báo](p8b/desktop-boss.png) | [Cảnh báo](p8b/mobile-boss.png) |

## Cách thử P8

1. Bấm loa ở sảnh. Trong **Thiết lập**, kéo từng thanh, bấm **Nghe thử**, sau đó nhấn **M**. Trình duyệt ghi lựa chọn vào `tmqSettings`. Đặt lại mặc định chỉ ảnh hưởng đến tùy chọn.
2. Vào đợt 4 với tai nghe. Vó ngựa và tiếng tàu phát ở hai phía tùy hướng nhìn. Đổi vũ khí bằng **1–3**, bắn, nạp bằng **R**, thử **Q** và **E**. Nhấn **Esc** để nghe nhạc nhỏ lại. Khi vào Thiết lập, nhạc trở về mức chơi để nghe thử.
3. Ở đợt 10, nghe tiếng rồng khi vào trận và cảnh báo trước sóng thần. Lúc bắn pháo hoặc khi thành trúng đòn, camera nghiêng nhẹ quanh tâm ngắm. Chế độ giảm hiệu ứng và tùy chọn giảm chuyển động của thiết bị đều tạm ngắt rung. Trở về chế độ thường sẽ khôi phục lựa chọn trước đó.

## Âm thanh và giao diện

- Agent options thực hiện bảng Thiết lập. Agent foley thực hiện nhóm tiếng động ngắn. Phần tích hợp gồm phím tắt, tiếng bật lẫy nỏ, nhạc, Web Audio, phản hồi khi trúng đòn, lưu lựa chọn, kiểm tra tự động và thử trực tiếp.
- Sound tạo một bản nhạc gốc không lời dài 96 giây. Phần đầu dùng sáo và dây gảy, phần giữa chuyển sang trống chiến, phần cuối tăng cường bè đồng và tiết tấu cho cảnh giông bão. Đã nghe bản gốc, đoạn nối và chuỗi tiếng động. [Công cụ cắt và nối](../ops/prepare-score.mjs) tạo ba vòng PCM mono 24 kHz từ bản gốc stereo 48 kHz lưu cục bộ. Game chỉ cần các tệp đã xử lý trong `public`.
- [Sảnh](../public/lanterns.wav) dài 30,8 giây, [giao chiến](../public/siege.wav) dài 32 giây và [trận rồng](../public/tempest.wav) dài 30 giây. Tổng cộng 4.454.532 byte. Trình duyệt chỉ tải bản cần dùng sau tương tác. Mỗi lần đổi nhạc, bản cũ nhỏ dần trong 0,6 giây. Trình duyệt ngừng xử lý âm thanh khi ẩn trang.
- [Bộ trộn](../src/sound.ts) giữ tối đa 12 tiếng động đang hoạt động, giới hạn đỉnh âm lượng, dùng 4 mẫu âm thanh cũ và [17 tiếng động tạo tại chỗ](../src/foley.ts). Tệp `bolt.wav` cũ rất nhỏ tiếng nên P8 dùng tiếng nỏ mới. Các cảnh báo bằng chữ và hình vẫn hiển thị khi tắt tiếng.

## Đo trên bản P8

- Build và 36 kiểm thử đạt. Ảnh tĩnh dùng cùng trạng thái cố định với P6 và P7 để so sánh sảnh, bảng mới và HUD. Cả 10 lần kiểm tra WebGL đều trong giới hạn tài nguyên trên Intel UHD 770. Đợt 4 trên máy tính có 75 lệnh vẽ và 215.198 tam giác. Đợt 10 có 78 lệnh vẽ và 203.645 tam giác. Đây là số liệu từng khung hình, chưa đo FPS điện thoại thật.
- [Kịch bản Chrome](../p8-qa.mjs) dùng thao tác bàn phím, chuột và chạm. Trên bản build, đo tín hiệu Web Audio sau bộ nén bằng `AnalyserNode`. Không tải WAV trước tương tác. Tắt tiếng khi nghe thử và sau khi tiếp tục đều cho RMS bằng 0. Khi tạm dừng, hệ số nhạc giảm từ 0,374 xuống 0,0825. Tiếp tục trận vẫn dùng vòng nhạc cũ. Tệp nhạc sảnh cố ý làm hỏng trong kiểm thử tạo thông báo và người chơi vẫn vào trận được.
- Kiểm tra riêng trên máy chủ phát triển dùng đợt 4 và 10. Hệ số trái và phải lúc vào đợt 4 lần lượt là −0,609 và +0,611. Đã kiểm tra tín hiệu cảnh báo, thành bị đánh, phát cuối vào lõi rồng, hai âm thanh kết trận, dừng nhạc và chơi lại. Thử ẩn trang dùng sự kiện mô phỏng. Bản build loại bỏ các hàm dựng tình huống kiểm thử.
- 15 lượt kiểm tra giao diện P8, 58 lượt P7 và 23 lượt P6 đạt. Đã thử vùng chạm từ 44 px, xoay màn hình, tiêu điểm bàn phím, giảm chuyển động, lưu tùy chọn và tiếp tục chiến dịch. Không quay video. Kiểm tra trên Chrome máy tính và thiết bị giả lập, chưa nghe qua loa điện thoại thật.

## Tái kiểm tra và đóng gói

Chạy `npm run dev -- --host 127.0.0.1 --port 5190` trong cửa sổ riêng. Các kịch bản tự mở máy chủ xem trước bản build trên các cổng 5193–5195. Khi chụp cho phiên bản mới, đổi mã lượt chạy và đường dẫn tương ứng trong `artifacts/p8.json`.

```powershell
npm test
npm run build
node artifacts/inspect.mjs --manifest artifacts/p8.json --url http://127.0.0.1:5190
node p8-qa.mjs
node p7-qa.mjs artifacts/p8-source/p7
node p6-qa.mjs artifacts/p8-source/p6
$run = (Get-Content artifacts/p8.json -Raw | ConvertFrom-Json).runId
Copy-Item artifacts/p8-source/p7/qa.json "artifacts/$run/regression.json"
Copy-Item artifacts/p8-source/p6/qa.json "artifacts/$run/p6-regression.json"
python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p8.json
```

Đã xác nhận 16 mục bằng chứng. [Gói web cục bộ](http://127.0.0.1:5190/tran-ma-quan-p8-web.zip) có 26 tệp trùng từng byte với `dist`, dung lượng 11.003.953 byte. SHA-256 `98f750be2723d92d1c4a0b7084ec1328c712439f9d2bf710fa9bf9ff1d01292a`. Phục vụ nội dung `dist` qua HTTP tại thư mục gốc. Vite cảnh báo gói JavaScript 862,27 kB trước gzip, 253,82 kB sau gzip. Bản P8 chưa phát hành. Tại lần kiểm tra này GitHub Actions đang bị vô hiệu hóa trên tài khoản và chưa có nhánh phát hành.

---

# Trấn Ma Quan · P7 · Từ chuẩn bị đến kết trận

[Chơi trên máy](http://127.0.0.1:5190/) · [Đợt 4](http://127.0.0.1:5190/?preview=4) · [Đợt 10](http://127.0.0.1:5190/?preview=10) · [Danh sách bằng chứng](p7.json) · [Kiểm tra tương tác](p7b/qa.json) · [Kiểm tra lại P6](p7b/p6-regression.json)

| Tình huống | Máy tính | Điện thoại giả lập |
|---|---|---|
| Trước P7 | [Đợt 4](p6e/desktop-active-play.png) | [Đợt 4](p6e/mobile-active-play.png) |
| Chuẩn bị với vũ khí 3D | [Nỏ](p7b/desktop-preparation.png) · [Cung](p7b/desktop-boss-brief.png) | [Dọc](p7b/mobile-preparation.png) · [Ngang, 6 thẻ](p7b/landscape-briefing.png) · [320 × 568](p7b/touch-small-boss-brief.png) |
| HUD đợt 4 | [Giao chiến](p7b/desktop-active-play.png) · [Thành yếu, nạp đạn](p7b/desktop-low-health.png) | [Giao chiến](p7b/mobile-active-play.png) · [Hồi phép, thiếu linh lực](p7b/mobile-low-health.png) |
| Hải Long Vương | [Cảnh báo sóng thần](p7b/desktop-boss.png) | [Dọc](p7b/mobile-boss.png) · [Ngang](p7b/landscape-combat.png) · [320 × 568](p7b/touch-small-boss.png) |
| Tạm dừng | [Thẻ đã nhận](p7b/desktop-pause.png) | [Dọc](p7b/mobile-pause.png) · [Ngang](p7b/landscape-six-cards.png) |
| Kết quả | [Đại thắng](p7b/desktop-victory.png) · [Thất thủ](p7b/desktop-defeat.png) | [Đại thắng](p7b/mobile-victory.png) · [Thất thủ](p7b/mobile-defeat.png) · [Sau phát cuối](p7b/landscape-victory.png) |

## Phạm vi và cách kiểm tra

- Bố cục theo [tranh 02](../assets/concepts/p0-hai-long-quan/02-gameplay.png) và [đặc tả giao diện](../tran-ma-quan-spec/docs/05-ui-ux-specification.md). Màn chuẩn bị dùng lại mô hình, ánh sáng và điều khiển xoay của kho P6. Agent briefing thực hiện màn này. Agent outcome thực hiện huy hiệu và kết quả. Agent chính xây HUD, tạm dừng, tích hợp, sửa bố cục và kiểm tra.
- HUD dùng lại insignia.webp và các biểu tượng trong treasure.ts. Khung đợt mới ở [wave.svg](../public/wave.svg). Ưu tiên báo nguy ở rìa màn hình, báo thành yếu từ 30% trở xuống, cập nhật nạp đạn theo thời gian thực của vũ khí sau nâng cấp. Chế độ giảm hiệu ứng dừng nhịp sáng và xoay biểu tượng nạp. Giữ hai phép Q và E cùng luật chiến dịch và dữ liệu v1/v2.
- Build thành công, 29/29 kiểm thử qua. 58 lượt kiểm tra bố cục trên Chrome ở 8 kích thước từ 320 × 568 đến 1280 × 720, gồm cả dọc và ngang. Các nút được kiểm tra có kích thước tối thiểu 44 × 44 CSS px. Không ghi nhận lỗi trình duyệt, nút bị che, tràn khung hay chồng lấn giữa các cụm HUD được đo. Bản đầu bị khuất nút Vào trận, nhãn đợt bị thanh boss che và dấu địch sát mép tràn 3 px. Đã sửa và kiểm tra lại.
- Trên bản build, kiểm tra chuột, bàn phím, cảm ứng, đổi vũ khí, bắn, nạp, hai kỹ năng, phóng to bằng cảm ứng, tạm dừng, thiết lập và trở lại trận. Từ bản lưu thử nghiệm có 1 máu thành ở đợt 10, để địch đánh sập thành rồi thử lại. Cung III, sáu thẻ và dữ liệu lưu được bảo toàn. Trên Vite, từ tình huống cuối trận đã chuẩn bị, bắn vào lõi rồng bằng chuột và cảm ứng để kiểm tra Đại thắng và chơi lại. Chưa chơi thủ công trọn mười đợt trong lượt này.
- Kiểm tra hồi quy P6 qua 23 lượt bố cục gồm bản đồ, kho và khôi phục bản lưu. Kịch bản P6 dùng thư mục đầu ra riêng để giữ bộ ảnh gốc. Bộ P7 có 32 ảnh tĩnh, gồm 16 ảnh có báo cáo dựng hình. Trình xác minh xác nhận đủ 24 mục trong p7.json. Không quay video.

| Cảnh | Máy tính, lệnh vẽ / tam giác | Dọc giả lập, lệnh vẽ / tam giác |
|---|---:|---:|
| Chuẩn bị | 16 / 52.054 | 16 / 52.054 |
| Đợt 4 | 75 / 215.198 | 73 / 215.196 |
| Thành yếu | 74 / 216.582 | 72 / 216.580 |
| Sóng thần | 78 / 203.645 | 46 / 196.610 |

Tất cả 16 báo cáo nằm trong giới hạn dựng hình của công cụ. Tự đánh giá theo thang P6, giao diện và tương tác giữ mức 3. Căn cứ là bảng điều khiển đồng bộ, hiển thị rõ trạng thái nạp và hồi phép, vùng ngắm thoáng và các luồng thao tác đã chạy. Chưa có đánh giá người chơi hoặc đo FPS trên điện thoại thật. Vite cảnh báo gói JS 848,66 kB trước gzip. Gói tran-ma-quan-p7-web.zip khớp từng byte với 23 tệp trong dist. Chưa phát hành.

Để kiểm tra lại, chạy Vite ở cổng 5190. Đổi runId cùng các đường dẫn trong p7.json trước khi chạy nếu muốn giữ bộ ảnh cũ.

```powershell
npm.cmd run build
npm.cmd test
node artifacts/inspect.mjs --manifest artifacts/p7.json --url http://127.0.0.1:5190
node p7-qa.mjs
python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p7.json
```

# Trấn Ma Quan · P6 · Cổng thành, bản đồ và kho vũ khí

[Chơi trên máy](http://127.0.0.1:5190/) · [Video 18,56 giây](p6e/p6.webm) · [Danh sách ảnh và tệp](p6.json) · [Kết quả tương tác trên bản build](p6e/qa.json)

| Màn hình | Máy tính | Điện thoại giả lập |
|---|---|---|
| Trước P6 | [Trang chủ cũ](p6baseline/menu1280.png) | [Trang chủ cũ](p6baseline/menu390.png) |
| Trang chủ | [Mới](p6e/desktop-home.png) · [Có bản lưu](p6e/desktop-home-save.png) | [Mới](p6e/mobile-home.png) · [Có bản lưu](p6e/mobile-home-save.png) |
| Bản đồ | [Hải Long Quan](p6e/desktop-world-map.png) · [Vùng chưa mở](p6e/desktop-other-region.png) | [Dọc](p6e/mobile-world-map.png) · [Vùng chưa mở](p6e/mobile-other-region.png) |
| Kho vũ khí | [Nỏ](p6e/desktop-arsenal.png) · [Pháo](p6e/desktop-arsenal-cannon.png) · [Cung](p6e/desktop-arsenal-bow.png) | [Nỏ](p6e/mobile-arsenal.png) · [Pháo](p6e/mobile-arsenal-cannon.png) · [Cung](p6e/mobile-arsenal-bow.png) · [Ngang](p6e/touch-arsenal.png) |
| Thiết lập | [Máy tính](p6e/desktop-settings.png) | [Dọc](p6e/mobile-settings.png) |
| Xác nhận chơi mới | [Máy tính](p6e/desktop-confirm.png) | [Ngang](p6e/touch-confirm.png) |
| Vào trận | [Lượt mới](p6e/desktop-start.png) · [Khôi phục](p6e/desktop-restored.png) · [Đợt 4](p6e/desktop-active-play.png) | [Lượt mới](p6e/touch-start.png) · [Khôi phục](p6e/touch-restored.png) · [Đợt 4](p6e/mobile-active-play.png) |

## Phạm vi và quyết định

- [Concept 01](../assets/concepts/p0-hai-long-quan/01-main-menu.png) định hướng bố cục. Tranh hậu cảnh gồm thành lũy và nhân vật. Đèn lồng, họa tiết sóng và lá ở tiền cảnh dựng bằng Three.js trong gate.ts. Ở màn dọc, phần tiền cảnh thu gọn để ưu tiên nhân vật và nút bấm. Chế độ giảm hiệu ứng tắt chuyển động tự động.
- Agent atlas phụ trách atlas.ts và atlasLand.ts. Địa hình sa bàn, vùng nước, công trình và mây có lớp riêng. Chọn bằng cách bấm công trình, tên vùng hoặc dùng mũi tên trái và phải. Theo [tài liệu thiết kế](../tran-ma-quan-spec/docs/01-game-design-document.md), chỉ Hải Long Quan có nội dung chiến đấu. Sơn Môn, U Minh Cốc, Thiên Tiên Đài và Ma Vực cho xem thông tin.
- Agent armory làm arsenal.ts và arsenal.css. Kho dùng chung mô hình và camera xoay của lò rèn. Thông số lấy từ weaponStats ở cấp 1, chưa có thẻ. Bậc I–V là mức xem trước. Trình duyệt lưu lựa chọn loại vũ khí cho lượt mới trong tmqStartingWeapon. Tiếp tục dùng trang bị của chiến dịch, độc lập với lựa chọn này.
- Agent chính tích hợp portal.ts, portal.css, main.ts và showcase.ts. Giữ bản lưu v1/v2, không thêm kinh tế ngoài chiến dịch. Chơi mới có bước xác nhận, vào trận đầu tiên mới thay thế mốc cũ. Esc quay về, phím 1–3 đổi vũ khí, kéo hoặc dùng phím mũi tên khi tập trung vào mô hình để xoay, Home đặt lại.
- Dùng threejs-game-director với evidence-manifest và asset-recovery, threejs-aaa-graphics-builder với authoring-recipes, technical-art, visual-scorecard, threejs-game-ui-designer với ui-patterns và threejs-qa-release với release-checks, visual-test-harness. Đã tham khảo threejs-image-generator. Máy thiếu khóa Gemini và Tripo. Hai ảnh ImageGen có mã 5f972275-c1cc-4346-9545-7cccfd65de21 cho [cảnh](../assets/p6/gate.png) và e9047e78-c5a2-4937-a8d2-2fa2f437797e cho [logo](../assets/p6/title.png). Bản chạy dùng gate.webp và title.webp.

## Kiểm tra và giới hạn

Build đạt, 29/29 kiểm thử đạt. Đã kiểm tra 18 ảnh của chín trạng thái ở 1280 × 720 và 390 × 664. Trình kiểm tra xác nhận đủ 24 mục. Kịch bản Chrome trên bản build kiểm tra 23 bố cục, gồm cả chuyển từ dọc sang ngang 812 × 375. Không ghi nhận lỗi trình duyệt, tải tài nguyên, nút bị che hoặc tràn khung trong lượt đó. Kiểm tra bổ sung ở tám kích thước từ 320 × 568 đến 1280 × 720 giúp phát hiện và sửa nút Trở lại ở màn ngang thấp.

Kịch bản chuột và cảm ứng đã thử cả 15 mẫu, chuyển vùng, bật giảm hiệu ứng, tải lại và kiểm tra cả hủy và xác nhận chơi mới. Khi xem cung V rồi chọn cung khởi đầu, lượt mới nhận cung I. Sau khi đổi lựa chọn sang pháo và quay lại chiến dịch cũ, đợt 2 vẫn dùng nỏ II. Video Chrome 1280 × 720 không âm thanh cho thấy chuyển vùng, xoay pháo, chọn cung và xuất trận.

| Cảnh | Máy tính, lệnh vẽ / tam giác | Dọc giả lập, lệnh vẽ / tam giác |
|---|---:|---:|
| Trang chủ | [19 / 38.814](p6e/desktop-home.json) | [3 / 454](p6e/mobile-home.json) |
| Bản đồ | [58 / 213.454](p6e/desktop-world-map.json) | [58 / 213.454](p6e/mobile-world-map.json) |
| Kho, pháo V | [18 / 65.762](p6e/desktop-arsenal-cannon.json) | [18 / 65.762](p6e/mobile-arsenal-cannon.json) |
| Đợt 4 | [75 / 215.198](p6e/desktop-active-play.json) | [73 / 215.196](p6e/mobile-active-play.json) |

Các mục renderBudget đều trong giới hạn. Số lệnh và tam giác đợt 4 bằng P5.1. Trong metrics của 18 ảnh, entropy màu 3,54–8,24 bit, mật độ cạnh 0,139–0,724, tỷ lệ màu trội tối đa 0,446. Độ tương phản toàn ảnh Thiết lập trên máy tính là 54 do làm tối hậu cảnh, chữ và thanh chỉnh vẫn phân biệt rõ. Vite cảnh báo JavaScript chính 835,57 kB trước gzip, 243,04 kB sau gzip. Chưa đo FPS điện thoại thật, chưa thử Safari hay phát hành công khai.

Theo visual-scorecard, tự đánh giá P5.1 → P6 trên thang 3. Giao diện 2,5 → 3 nhờ trang chủ, sa bàn, trạng thái bản lưu và kho cùng ngôn ngữ tạo hình. Tương tác giữ 3. Mỹ thuật, vũ khí, đối thủ, môi trường, vật liệu, ánh sáng, hiệu ứng và bằng chứng hiệu năng giữ 2,5 theo bảng P5.1 bên dưới. Trung bình 2,55 → 2,60. Các trận không đổi và chưa có kết quả đánh giá từ người chơi.

Để kiểm tra lại, chạy Vite trên cổng 5190 và thay mã lượt cùng đường dẫn trong p6.json nếu cần giữ bộ ảnh này.

```powershell
npm.cmd run build
npm.cmd test
node artifacts/inspect.mjs --manifest artifacts/p6.json --url http://127.0.0.1:5190
node p6-qa.mjs
node p6-video.mjs
python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p6.json
```

# Hải Long Quan · P5.1 · Thẻ 3D và lò rèn

[Chơi thử sau đợt 5](http://127.0.0.1:5190/?preview=forge) · [Video 25,52 giây](p51e/p51.webm) · [Kết quả kiểm tra tương tác](p51e/p51-qa.json) · [Thiết kế và luật P5](p5-design.md)

Chọn một thẻ bằng chuột, cảm ứng hoặc phím 1–3. Sau khi xác nhận, mở **Tiến hóa vũ khí** và kéo trên mô hình. Dùng **Tab** để chọn vùng vũ khí rồi nhấn các phím mũi tên để xoay, **Home** hoặc **↺** để đặt lại. Chọn một trong năm bậc để so sánh với bậc đang dùng. **Esc** quay lại màn thẻ. Lượt thử trên Vite giữ nguyên bản lưu chiến dịch.

| Trạng thái | Máy tính | Điện thoại giả lập |
|---|---|---|
| Thẻ tấn công | [Sau đợt 5](p51e/desktop-rewards.png) | [Dọc](p51e/mobile-rewards.png) · [Ngang](p51e/touch-reward.png) |
| Thẻ hỗ trợ | [Sau đợt 2](p51e/desktop-second-draw.png) | [Dọc](p51e/mobile-second-draw.png) |
| Nỏ Liên Châu | [Bậc III lên IV](p51e/desktop-evolution.png) | [Dọc](p51e/mobile-evolution.png) · [Ngang](p51e/touch-forge.png) |
| Pháo Linh Lực | [Bậc V](p51e/desktop-forge-cannon.png) · [Xoay](p51e/orbit.png) | [Bậc V](p51e/mobile-forge-cannon.png) |
| Cung Thiên Long | [Bậc V](p51e/desktop-forge-bow.png) | [Bậc V](p51e/mobile-forge-bow.png) |
| Đã nhận thẻ | [Máy tính](p51e/desktop-received.png) | [Điện thoại](p51e/mobile-received.png) |
| Đã tiến hóa | [Máy tính](p51e/desktop-forged.png) | [Điện thoại](p51e/mobile-forged.png) |
| Chiến đấu | [Đợt 4](p51e/desktop-active-play.png) · [Bản build](p51e/build-desktop.png) | [Đợt 4](p51e/mobile-active-play.png) · [Bản build](p51e/build-touch.png) |

## Thiết kế và triển khai

- Dựa trên hai concept 04–05 và tranh P5 hiện có trong `public` gồm cards.webp, forge.webp, reward.webp và insignia.webp. Khung đồng, viền vàng vát cạnh và ngọc có hình khối trong Three.js. Phần chữ, vùng bấm và tiêu điểm bàn phím nằm trên lớp HTML. Điện thoại dọc dùng ba hàng để giữ chỗ cho chữ tiếng Việt.
- Agent forge_polish làm mô hình xem trước, vật liệu và camera phối cảnh trong `src/evolution.ts` và `src/forgeDetails.ts`. Agent treasure vẽ biểu tượng trong `src/treasure.ts`. Phần tích hợp gồm bộ thẻ `src/blessingDeck.ts`, điều khiển `src/showcase.ts`, vòng khắc, hai họa tiết inlay.svg và seal.svg cùng bố cục trong workshop.ts và workshop.css. Không có tác vụ tạo tài nguyên bên ngoài.
- Dùng chung WebGL với trò chơi. Trong lúc nghỉ, ngừng vẽ chiến trường phía sau thẻ. Lò rèn chỉ đọc lại ảnh thu nhỏ khi cần, lưu theo vũ khí và bậc. Chế độ giảm chuyển động tắt nghiêng tự động và chớp sáng, vẫn cho xoay trực tiếp. Giữ nguyên giá, sức mạnh và định dạng bản lưu.
- Dùng threejs-game-director với evidence-manifest, threejs-game-ui-designer với ui-patterns, threejs-aaa-graphics-builder với authoring-recipes, technical-art, visual-scorecard cùng ba ảnh chuẩn, threejs-qa-release với release-checks và visual-test-harness.

## Kiểm tra trên Chrome

- Build thành công. Vitest đạt 29/29. Vite cảnh báo gói JavaScript chính 802,09 kB trước gzip, 230,03 kB sau gzip. Chưa đo FPS trên điện thoại thật hoặc thử Safari.
- [Danh sách kiểm tra](p51.json) gồm tám trạng thái trên hai kích thước 1280 × 720 và 390 × 664. Cả 16 báo cáo đều đạt giới hạn vẽ. Trình kiểm tra xác nhận đủ 26 mục. Bản build trên 1366 × 768 và 812 × 375 không tràn theo chiều ngang hay dọc ở màn chọn thẻ và lò rèn. Không có lỗi JavaScript hay WebGL trong bài kiểm tra tương tác.
- Với chế độ giảm chuyển động, kéo chuột làm đổi 37,5% điểm ảnh trong vùng đo, kéo cảm ứng làm đổi 29,7%. So sánh kênh đỏ với ngưỡng 30 mức. Sau khi đặt lại và sau phím Home, tỷ lệ khác ảnh đầu dưới 1%. Đã sửa lỗi Chrome có thể bỏ qua lần nhấp đầu sau khi vuốt nhanh. Xem [ban đầu](p51e/touch-initial.png), [sau vuốt](p51e/orbit-touch.png), [sau khi đặt lại](p51e/touch-reset.png).
- Bản build đọc bản lưu v1, ghi v2, giữ trạng thái đã nhận khi tải lại, trừ đúng 90 từ 104 Kim Nguyên và vào đợt 2 với Nỏ II. Phát bắn đầu gây 21 sát thương và có tên phụ. Video lượt thử cho thấy nhận Lôi Điện, xoay nỏ, đổi vũ khí, ánh sáng khi lên bậc IV và vào đợt 6. Kịch bản hỗ trợ ngắm trong đoạn chiến đấu. Video ghi từ Chrome ở 1280 × 720, không dùng để đo FPS.

### Số liệu một khung hình

Mỗi ô ghi số lần gọi vẽ / số tam giác. Nguồn là các mục `renderBudget` của [P5](p5.json) và [P5.1](p51.json).

| Cảnh | P5 máy tính | P5.1 máy tính | P5 điện thoại | P5.1 điện thoại |
|---|---:|---:|---:|---:|
| Thẻ | 13 / 115.054 | [18 / 5.388](p51e/desktop-rewards.json) | 11 / 115.052 | [18 / 5.388](p51e/mobile-rewards.json) |
| Nỏ IV | 19 / 33.768 | [22 / 65.718](p51e/desktop-evolution.json) | 19 / 33.768 | [22 / 65.718](p51e/mobile-evolution.json) |
| Đợt 4 | 75 / 215.198 | [75 / 215.198](p51e/desktop-active-play.json) | 73 / 215.196 | [73 / 215.196](p51e/mobile-active-play.json) |

Chi tiết mới làm tăng số tam giác khi xem nỏ. Số liệu trận đợt 4 giữ nguyên. Trong 16 ảnh, mục `metrics` ghi entropy màu 5,12–8,20 bit, mật độ cạnh 0,387–0,720, tỷ lệ màu trội 0,026–0,295 và độ tương phản 128,9–208,4.

### Tự đánh giá theo visual-scorecard

Đối chiếu [điểm P5](p5-evidence.md), hai ảnh chiến đấu và các thao tác giữa đợt. Điểm phản ánh đánh giá nội bộ trên thang 3.

| Hạng mục | P5 | P5.1 | Quan sát |
|---|---:|---:|---|
| Mỹ thuật | 2,5 | 2,5 | Họa tiết sóng, đồng và ngọc nối màn chọn thẻ với lò rèn |
| Vũ khí | 2,5 | 2,5 | Nỏ có cánh và khảm ngọc, các bậc đầu còn gần nhau về hình dáng |
| Đối thủ | 2,5 | 2,5 | Kỵ binh và thuyền phân biệt rõ, bộ binh ở xa còn nhỏ |
| Tương tác | 3 | 3 | Chọn, xác nhận, xoay, so sánh, khóa bậc và báo chi phí |
| Môi trường | 2,5 | 2,5 | Hai tuyến dễ nhận biết, phông xa dùng ảnh |
| Vật liệu | 2,5 | 2,5 | Phản xạ trên viền nổi và ngọc, vài cạnh vũ khí vẫn gãy khúc |
| Ánh sáng | 2,5 | 2,5 | Vũ khí tách nền, có viền sáng và bóng tiếp xúc |
| Hiệu ứng | 2,5 | 2,5 | Ánh sáng gắn với lúc mua, tên phụ và sét khi trở lại trận |
| Giao diện | 2,5 | 2,5 | Cấp bậc, chỉ số và nút chính rõ hơn, dòng phụ còn nhỏ ở màn ngang thấp |
| Hiệu năng | 2 | 2,5 | Có đối chiếu trước và sau, thiếu số đo thiết bị thật |
| Trung bình | 2,50 | 2,55 | Chưa có đánh giá từ người chơi |

Để chạy lại, mở Vite ở cổng 5190 và chọn mã lượt mới trong p51.json nếu cần giữ nguyên bộ ảnh này.

```powershell
npm.cmd run build
npm.cmd test
node artifacts/inspect.mjs --manifest artifacts/p51.json --url http://127.0.0.1:5190
node p5-qa.mjs --p51
node p5-video.mjs --p51
python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p51.json
```

## Các bản trước

[P5 · Thẻ nâng cấp và tiến hóa vũ khí](p5-evidence.md) · [Thiết kế](p5-design.md) · [Ảnh chọn thẻ](p5b/desktop-rewards.png) · [Lò rèn](p5b/desktop-evolution.png) · [Video](p5b/p5.webm)

Xem [trận Hải Long Vương P4](p4-evidence.md), [bản P3](p3-evidence.md) và [bản P1](p1-evidence.md). Báo cáo bên dưới lưu kết quả ban đầu.

# Hải Long Quan · Phase 1 · coast2

Mục tiêu theo docs/04 là tách rõ vũ khí cận cảnh, hai tuyến chiến đấu và nền núi trong ban ngày. Giữ nguyên game.ts, JSON, điều khiển và trạng thái lưu. Chưa triển khai lên máy chủ.

- Điều phối bằng threejs-game-director. Agent landscape dùng threejs-aaa-graphics-builder cho src/world.ts. Agent art dùng threejs-3d-generator cho src/models.ts. Cảnh và mô hình dựng bằng Three.js. Không có khóa Tripo và Gemini. Đã tham khảo threejs-image-generator và dùng ImageGen tạo public/sky.png. Nền ảnh chiếu theo góc nhìn trong src/atmosphere.ts.
- Theo threejs-aaa-vfx-builder, hiệu ứng dùng chung 480 phần tử instanced. Vệt nỏ xanh và cung vàng 0,14 giây. Tia lửa tại va chạm 0,23–0,455 giây. Băng xếp 10 mũi quanh chân cách nhau 24 ms và mờ trong 1,4 giây. Sét tím trắng đi xuống từng đoạn cách nhau 9 ms rồi tắt trong 0,38 giây. Mức giảm hiệu ứng tắt lớp phép và tia lửa. Có bóng tiếp xúc, mức Cao bật PCF. Chưa có HDR bloom, depth prepass hay hậu kỳ va chạm.
- Kiểm tra theo threejs-qa-release. Chạy npm ci, npm run dev -- --host 127.0.0.1 --port 5190. Dùng Chrome cục bộ qua bản sao inspector đổi kênh do thiếu Chromium 1260. Chạy node artifacts/inspect.mjs --manifest artifacts/evidence.json --url http://127.0.0.1:5190 rồi node effects.mjs. Hook dev đặt đợt và thời gian để so sánh ổn định. Không có hook trong production.
- [Desktop](coast2/desktop-active-play.png) 27 lần gọi vẽ, 194242 tam giác. [Mobile giả lập](coast2/mobile-active-play.png) 25 lần, 192730 tam giác. [Pháo](coast2/desktop-harbor.png) và [Cung](coast2/desktop-boss.png) đều đạt giới hạn mặc định. [Video](coast2/effects.webm) dùng Q và E, tạm dừng và chơi lại. [Số liệu mức Cao](coast2/effects.json) trước, băng, sét, sau lần lượt 47, 48, 48, 47 lần gọi vẽ. Chưa đo FPS phần cứng thật. check_evidence.py xác nhận 6 tệp.
- npm test đạt 7/7. npm run build đạt, cảnh báo JS 624 kB trước gzip. node smoke.mjs đạt bắn trúng 18 sát thương, pause/resume và tải lại trên desktop và touch giả lập. node campaign.mjs thắng 10 đợt bằng mô phỏng tăng tốc gọi fire/hit trực tiếp. Không dùng kết quả này để kết luận về độ khó khi chơi tay.
- Tự đánh giá theo visual-scorecard, thang 3. Mỹ thuật 2,5, vũ khí 2,5, địch 2, tương tác 2, cảnh 2,5, vật liệu 2, ánh sáng 2, hiệu ứng 2, HUD 1,5, bằng chứng hiệu năng 2. Trung bình 2,1. Chưa đạt mức premium 2,3. Cây và đá gần còn góc cạnh, UI chủ yếu dạng thẻ, hoạt ảnh nhân vật và thuyền chìm chưa thuộc đợt nâng cấp này.
