# P41 · Khóa trùm và hiệu năng đợt 10

[So sánh năm trận trên máy](http://127.0.0.1:5173/artifacts/p41/index.html) · [Chỉ huy](lock-desktop-mountain.png) · [Trùm đã khóa](target-mobile-mountain.png) · [Màn hình ngang](lock-568.png) · [Màn hình dọc](lock-390.png)

## Ra lệnh khi địch đứng chắn

Khi trùm ở trong khung hình, mở Chỉ huy bằng C rồi nhấn B hoặc chạm **Khóa trùm**. Vương miện chuyển sang nền xanh, thanh máu trùm thêm dấu ◎. Phím T vẫn chọn mục tiêu theo tâm ngắm. Tại Sơn Môn, T chọn Ngưu Ma còn B chọn Thiết Giáp Vương ở phía sau. Lệnh dùng mã mục tiêu hiện tại, tự trở về Giữ thành khi mục tiêu mất hiệu lực hoặc đến trại. Người chơi vẫn dùng được Thu hồi khi đã triệu hồi.

## So sánh đồ họa

Cảnh thử trong bản phát triển bắt đầu ở đợt 10 Thiên Kiếp, hạt giống 41. Giữ cổng đến khi trùm xuất hiện rồi đặt trùm còn 32% máu, cổng và năng lượng đầy, tháp cấp 2, trận pháp cấp 1. Ra lệnh Tiến công, gọi Kiếm Tiên, dùng F và G. Lấy chín mẫu từ 0 đến 3,15 giây mỗi trận. Sau khi đo, chuyển sang Khóa trùm, kiểm tra đòn thứ ba trúng đúng mục tiêu, mở bảng và thu hồi.

| Chiến trường | Tam giác trước | Tam giác sau | Giảm | Lượt vẽ trước → sau | FPS khi khóa trùm |
|---|---:|---:|---:|---:|---:|
| Hải Long Quan | 360.908 | 279.532 | 22,5% | 175 → 137 | 44,7 |
| Sơn Môn | 435.873 | 291.885 | 33,0% | 150 → 150 | 40,6 |
| U Minh Cốc | 274.398 | 254.408 | 7,3% | 103 → 101 | 52,0 |
| Thiên Tiên Đài | 281.163 | 281.163 | 0% | 122 → 122 | 67,9 |
| Ma Vực | 359.335 | 272.572 | 24,1% | 153 → 138 | 50,0 |

- Tam giác và lượt vẽ là cực đại trong các mẫu cố định trên Chrome, cấu hình thấp, 844 × 390, hệ số điểm ảnh tối đa 0,65. Máu trùm, máu Kiếm Tiên, số địch, số đòn, lệnh và hai hồi chiêu khớp giữa [trước](profile-before.json) và [sau](profile-after.json) ở cả 45 mốc. Kiểm tra riêng 45 mốc tại 1440 × 810 cấu hình trung bình, cao nhất 665.503 tam giác và 185 lượt vẽ.
- Cột FPS lấy từ [lượt chạy liên tục](profile-live.json) riêng, khóa trùm trước khi triệu hồi. Mỗi vùng đo khoảng 3,15 giây, tổng cộng 806 khung hình, cao nhất 296.597 tam giác tại Sơn Môn. Số liệu trên máy tính Intel UHD 770 với cảm ứng giả lập, chưa đo Android hay iPhone thật. Chưa thể kết luận mức tăng FPS hoặc bảo đảm mọi khung hình dưới 300.000 tam giác.
- Tối ưu độ chi tiết của quân ở xa, khớp chân kỵ thú và cảnh vật ở cấu hình thấp. Gộp lượt vẽ chiến thuyền cùng thủy quân, giữ mô hình riêng để ngắm bắn. [Kiểm tra hai loại tàu](convoy.json) khi bị hạ, sau một giây và sau 2,4 giây.
- [Kiểm tra bản dựng](production.json) gồm vào Thiên Kiếp, bắn từ 30 xuống 29 viên, mở Chỉ huy, nhấn B khi chưa có trùm, phóng to mặt Kiếm Tiên và quay lại trận. [Kiểm tra thư viện](gallery.json) đối chiếu 45 ảnh và dữ liệu theo mã lượt chạy.

## 240 chiến dịch Thiên Kiếp

Mỗi phương án dùng cùng 12 hạt giống trên từng vùng với bộ điều khiển tự động, có thẻ, xây dựng và kỹ năng. [Kết quả theo vùng](summary.json) · [Từng chiến dịch](campaigns.json)

| Chiến thuật | Thắng trên 60 | Thời gian mỗi lần gọi | Số lần bị hạ / số lần gọi |
|---|---:|---:|---:|
| Không triệu hồi | 9 | — | — |
| Giữ thành | 32 | 18,29 giây | 494 / 692 |
| Tiến công | 35 | 19,24 giây | 558 / 733 |
| Giữ thành rồi khóa trùm | 32 | 18,30 giây | 492 / 692 |

Nhóm cuối chuyển sang tập trung khi trùm xuất hiện và Kiếm Tiên đang trợ chiến. Cả 108 lượt thắng đều đạt chỉ tiêu diệt địch, chưa có lượt hạ trùm. Trong 132 lượt thua, 45 dừng ở đợt 6 và 82 dừng ở đợt 9. Hải Long Quan có 0/48 lượt thắng, Sơn Môn có 1/48. Cần thử thêm lối chơi chủ động nhắm trùm và xem xét đợt 6, 9 trước khi đổi độ khó. Kết quả mô phỏng không đại diện cho tỷ lệ thắng của người chơi thật.

## Chạy lại

Bật `npm run dev` ở cổng 5173 cho các phép thử ảnh. Giữ số liệu gốc `profile-before.json` để đối chiếu. Cảnh dựng sẵn chỉ có trong bản phát triển.

```sh
npm test -- --maxWorkers=3
npm run build
node ops/check-release.mjs
node p41-verify.mjs --release
node p41-sim.mjs
node p41-qa.mjs
node p41-qa.mjs --live
node p41-gallery.mjs
```
