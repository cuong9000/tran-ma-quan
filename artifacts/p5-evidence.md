# Trấn Ma Quan · P5 · Thẻ nâng cấp và lò rèn

[Chơi thử](http://127.0.0.1:5190/?preview=forge) · [Video 18,92 giây](p5b/p5.webm) · [Thiết kế](p5-design.md) · [Kết quả Chrome](p5b/p5-qa.json)

## Cách chơi

Sau mỗi đợt từ 1 đến 9, chọn một thẻ bằng chuột, cảm ứng hoặc phím 1–3. **Xác nhận** khóa lựa chọn đến đợt kế. **Bỏ qua thẻ** vào đợt tiếp theo mà không nhận thẻ. Màn nghỉ chờ người chơi chủ động tiếp tục. Các thẻ có hiệu lực cho cả ba vũ khí đến hết chiến dịch. Mở Tạm dừng để xem những thẻ đang có.

Trong lượt thử, bắt đầu sau đợt 5 với 337 Kim Nguyên, 1 Linh Thạch và nỏ bậc III. Chọn **Lôi Điện**, xác nhận và mở **Tiến hóa vũ khí**. Chọn bậc IV, xem sát thương từ 23,4 lên 26,1 trước khi trừ giáp. Tiến hóa để còn 97 Kim Nguyên và hết Linh Thạch. Chọn **Trở lại**, vào đợt 6 rồi ngắm đường bộ. Một phát vào bộ binh gây 26 sát thương trực tiếp, 9 từ Vạn Tiễn và 13 từ Lôi Điện khi còn mục tiêu phù hợp. Ở bản lưu thật, điểm dừng giữa đợt nay nhớ cả thẻ và số tiền đã tiêu.

| Cảnh | Máy tính | Điện thoại giả lập |
|---|---|---|
| Thẻ tấn công | [Sau đợt 5](p5b/desktop-rewards.png) | [Dọc](p5b/mobile-rewards.png) · [Ngang sau đợt 1](p5b/touch-reward.png) |
| Thẻ hỗ trợ | [Sau đợt 2](p5b/desktop-second-draw.png) | [Dọc](p5b/mobile-second-draw.png) |
| Lò rèn | [Nỏ](p5b/desktop-evolution.png) · [Pháo](p5b/cannon.png) · [Cung](p5b/bow.png) | [Dọc](p5b/mobile-evolution.png) · [Ngang](p5b/touch-forge.png) |
| Tải lại sau khi nhận | [Bản build](p5b/desktop-claimed.png) | [Bản build](p5b/touch-claimed.png) |
| Phát bắn kết hợp | [Nỏ IV](p5b/desktop-imbued.png) | [Nỏ IV](p5b/mobile-imbued.png) |
| Mốc so sánh | [Nỏ I](p5b/desktop-active-play.png) | [Nỏ I](p5b/mobile-active-play.png) |

## Thông số thử nghiệm

Ảnh 04 và 05 trong bộ concept định hướng mỹ thuật. Giá, chỉ số và thứ tự thẻ dưới đây do nhóm chọn để thử nghiệm trong src/progression.ts. Ba lựa chọn luân phiên theo đợt, loại thẻ đã đạt bậc III. Mỗi thẻ nhận nhiều lần sẽ tăng bậc.

| Thẻ | Bậc I / II / III |
|---|---|
| Vạn Tiễn | Đánh thêm 1 / 2 / 3 mục tiêu trong tầm, mỗi mục tiêu chịu 35% sát thương trước giáp |
| Lôi Điện | Lan 1 / 2 / 3 lần, mỗi lần 50% sát thương trong bán kính 16 đơn vị |
| Hỏa Tiễn | Gây 24 / 48 / 72 sát thương trong 2 giây. Bắn lặp lại làm mới thời gian |
| Thần Tốc | Giảm thời gian nạp 10 / 20 / 30% |
| Liên Kích | Tăng tốc độ bắn 10 / 20 / 30%. Vẫn cần chờ nạp xong |
| Linh Tuyền | Hồi thêm 1 / 2 / 3 linh lực mỗi giây |

Mỗi bậc vũ khí cộng 15% sát thương gốc, 5% tốc độ bắn và giảm 5% thời gian nạp gốc. Bậc II–V lần lượt tốn 90, 150, 240, 360 Kim Nguyên. Bậc IV cần thêm 1 Linh Thạch và bậc V cần thêm 2. Nếu dồn tài nguyên, có thể mở bậc V sau đợt 7. Sửa thành và tăng sát thương chung vẫn dùng Kim Nguyên. Thắng đợt 10 kết thúc chiến dịch.

## Phân công và tài nguyên

- Agent progression làm luật, chỉ số và kiểm thử trong src/game.ts, src/progression.ts, src/progression.test.ts. Bước mô phỏng tối đa 1/30 giây trong trận, tiếp tục dùng raycast và đạn pháo của game.
- Agent forge làm 15 tổ hợp hình dáng trong src/evolution.ts. Phần tích hợp dùng chung renderer, lưu hình thu nhỏ theo từng vũ khí khi xem lần đầu. Nỏ giữ đầu rồng có từ P1, thêm cánh, viền và ngọc theo bậc.
- Agent chính ghép thẻ, lò rèn, mô hình, hiệu ứng, lưu v2 và kiểm tra trên trình duyệt. Ba ảnh gốc trong assets/p5 được tạo bằng ImageGen dựa trên ảnh 04–05. Ảnh thẻ c89b082c-51e8-441a-9187-b22fab7f7a13, lò rèn ce793050-7101-4d16-93d5-b5ab7d53d8a6 và bờ thành e10a9126-6c80-47c2-aed1-d2985634c580. Bản chạy dùng WebP và khung vector public/card-edge.svg. Chữ, số và trạng thái khóa do game hiển thị.

## Kiểm tra

- 29 kiểm thử qua. Bao gồm các nhánh chọn và bỏ thẻ, sát thương phụ, tạm dừng, mục tiêu ẩn, giới hạn cấp, thưởng khi hạ rồng, bản lưu cũ và phục hồi giữa hai đợt.
- Build TypeScript và Vite qua. Gói JS 744,86 kB, gzip 210,46 kB. Vite cảnh báo vượt 500 kB trước gzip.
- Chrome dùng Playwright. Smoke kiểm tra bắn, tạm dừng, tiếp tục và tải lại. Campaign dùng mô phỏng tăng tốc để đi hết 10 đợt, bỏ thẻ và giữ cách sửa thành, tăng sát thương cũ. P5 QA thử riêng bản build 1366×768 và cảm ứng giả lập 812×375, nạp bản v1 và mốc v2 chuẩn bị sẵn, chọn thẻ, rèn nỏ, tải lại, bắn đợt 2 bằng chuột hoặc chạm. Nỏ II gây 21 sát thương và có đòn phụ. Không thấy lỗi console.
- 10 ảnh dùng hook trong bản phát triển, 5 trạng thái ở 1280×720 và 390×664. Video quay không tiếng từ bản thử, dùng thao tác tự động và trợ giúp ngắm theo tọa độ địch trong kịch bản quay. Đã kiểm tra lại các khung giây 1, 6, 11, 17 bằng Chrome. Bản build không có hook hay lối tắt thử đợt.
- Số đo một khung hình trong [trận đợt 6 trên máy tính](p5b/desktop-imbued.json) là 79 lệnh vẽ, 187.191 tam giác, 40 geometry và 23 texture. [Khung dọc](p5b/mobile-imbued.json) có 56 lệnh, 164.024 tam giác, 35 geometry và 7 texture. Cả hai dùng GPU máy tính. Chưa đo FPS trên điện thoại thật, chưa thử trình duyệt khác hoặc cân bằng bằng người chơi. Chưa phát hành.

## Tự đánh giá hình ảnh

Thang 0–3. Mốc trước lấy từ [P4](p4-evidence.md) với trận rồng. Mốc P5 xem cả hai khổ màn hình khi chiến đấu, các màn nghỉ và video. Hai đợt thử có lượng quân khác nhau.

| Hạng mục | P4 | P5 | Nhận xét |
|---|---:|---:|---|
| Mỹ thuật | 2,5 | 2,5 | Màu vàng và ngọc nhất quán, tranh thẻ dễ phân biệt |
| Vũ khí | 2,5 | 2,5 | Nỏ bậc IV đổi dáng rõ, các bậc thấp khác ít hơn |
| Đối thủ | 2,5 | 2,5 | Kỵ binh và thuyền dễ nhận, bộ binh còn nhỏ ở xa |
| Tương tác | 2,5 | 3 | So sánh trực tiếp, phản hồi nhận thẻ, giá và điều kiện mở khóa |
| Môi trường | 2,5 | 2,5 | Thêm phông rèn đêm, cảnh xa vẫn là ảnh |
| Vật liệu | 2,5 | 2,5 | Kim loại và ngọc trên vũ khí, thân nỏ còn góc cạnh |
| Ánh sáng | 2,5 | 2,5 | Đèn viền và phản chiếu trong lò rèn |
| Hiệu ứng | 2,5 | 2,5 | Tên phụ, sét và số sát thương riêng, khó thấy tia ngắn ở xa |
| Giao diện | 2,5 | 2,5 | Thẻ đổi sang hàng dọc trên điện thoại, chữ nhỏ ở màn ngang thấp |
| Hiệu năng | 2 | 2 | Số liệu trình duyệt, chưa đo trên thiết bị thật |
| Trung bình | 2,45 | 2,5 | Chưa có đánh giá người chơi |

## Chạy lại

Chạy npm ci bằng Node 24 và mở máy chủ phát triển ở cổng 5190. Dùng Chrome cài trên máy. Đổi runId và đường dẫn trong artifacts/p5.json nếu muốn giữ lại bộ ảnh cũ. Kịch bản video nhận đường dẫn FFmpeg có MJPEG và VP9 làm đối số, mặc định dùng bản cài cùng Playwright trên máy phát triển.

```powershell
npm.cmd test
npm.cmd run build
node artifacts/inspect.mjs --manifest artifacts/p5.json --url http://127.0.0.1:5190
node p5-qa.mjs
node p5-video.mjs
node smoke.mjs
node campaign.mjs
```
