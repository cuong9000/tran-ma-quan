# P24 · Phòng tuyến biến động

[Mở game](http://127.0.0.1:5190/) · [Ảnh xây dựng](qa/mobile-construction.png) · [Cự trảo](qa/siege.webm) · [Cảnh thắng Sơn Môn](mountain/victory.webm) · [Cảnh thất thủ](qa/desktop-defeat.png)

## Cách chơi

Vào **Liên chiến 10 đợt** tại Sơn Môn, Hải Long Quan, U Minh Cốc, Thiên Tiên Đài hoặc Ma Vực. Các trận cũ vẫn dùng luật cũ.

| Phần | Thay đổi |
| --- | --- |
| P24.1 | Một vòng ngày, hoàng hôn, đêm và bình minh kéo dài 112 giây chiến đấu. Đồng hồ dừng khi tạm dừng, chọn thẻ và nghỉ trong trại. |
| P24.2 | Tuyết ở Sơn Môn và Thiên Tiên Đài. Mưa, sương và giông xuất hiện theo vùng. Thời tiết thay đổi tầm nhìn, không gây sát thương. Giảm chuyển động tắt lớp hạt và chớp của P24. |
| P24.3 | Cung thủ tự tìm địch trong tầm 35 m và bắn 9 sát thương mỗi 2,8 giây. Quân áp thành được ưu tiên. Mạng do đồng minh hạ được tính vào chỉ tiêu, tên đồng minh không tính vào độ chính xác cá nhân. |
| P24.4 | Mở **Xây dựng** trong trại sau đợt 3, 6 hoặc 9. Mỗi trại cấp 1 lệnh, có thể để dành. Phím **1** xây Tháp Linh Tiễn, **2** dựng Trận Hộ Thành, **Esc** trở về. Trên cảm ứng, chạm nút dưới công trình. |
| P24.5 | Từ đợt 4, nhìn hướng cảnh báo và bắn vào lõi đỏ trước khi hết giờ. Nếu bỏ qua quái leo thành hoặc xe phá môn, địch có thể lọt vào trong. Cổng vỡ cho phép các toán tiếp theo đột nhập ngay cho đến trại kế tiếp. |
| P24.6 | Trong đợt 10, trùm tung cự trảo lần lượt từ trái, phải và phía trên. Bấm **Q** hoặc chạm **Băng** để giữ mục tiêu tại chỗ. Bắn vỡ lõi ngắt đòn. Các mục tiêu đột kích là đòn đánh riêng, không cộng mạng hoặc vàng. |
| P24.7 | Hạ trùm hoặc đủ chỉ tiêu để xem cảnh chiến thắng 8 giây. Khi thất thủ, máy quay lướt qua cổng vỡ trong 6 giây. Sau 3 giây có thể chạm, nhấp chuột, nhấn **Esc**, **Enter** hoặc **Space** để bỏ qua. |

### Dùng ba lệnh xây dựng

| Công trình | Bậc I | Bậc II | Bậc III |
| --- | ---: | ---: | ---: |
| Tháp Linh Tiễn · 65 m, mỗi 2 giây | 18 sát thương | 36 sát thương | 54 sát thương |
| Trận Hộ Thành | 24 khiên | 48 khiên | 72 khiên |

Khiên là vạch xanh lam phía trên thanh máu, hồi đầy 14 giây sau lần đầu chịu sát thương. Lệnh và cấp công trình tính riêng theo từng chiến dịch, được lưu ở trại. Ô lưu liên chiến trước P24 có thể dùng số lệnh ứng với các trại đã qua.

## Kiểm tra cục bộ

Mã nguồn `fc4475f` trên nhánh `p24-battlefield`. Các ảnh kiểm tra P24 nằm trong [qa](qa/). Hai bộ kiểm tra chiến dịch tạo lại ảnh từng đợt và video của từng vùng khi chạy. Kho mã giữ báo cáo tổng hợp và đoạn phim thắng Sơn Môn.

Chạy `npm.cmd run dev -- --host 127.0.0.1 --port 5190` rồi dùng các lệnh bên dưới trong PowerShell. Kịch bản trình duyệt tạo hồ sơ riêng và ghi kết quả trong `artifacts/p24/`.

| Lệnh | Phạm vi |
| --- | --- |
| `npm.cmd test -- --maxWorkers=2` | 451 kiểm thử, 51 tệp. Có 28 bài P24. |
| `node p24-qa.mjs` | [26 cảnh](qa/qa.json) tại 1280×720 và 844×390. Kiểm tra giao diện, thời tiết, xây hết lệnh, bắn lõi đóng băng và thời gian bỏ qua cảnh thất thủ. |
| `node pass-qa.mjs --p24` | [Sơn Môn](mountain/qa.json) có lưu công trình, tải lại trang, thất thủ, trở về trại và kiểm tra hai điều kiện thắng. |
| `node regions-qa.mjs --p24` | [Bốn vùng còn lại](regions/qa.json) kiểm tra hai điều kiện thắng, mốc lưu và cảnh kết trận. |
| `node beach-playtest.mjs --p24` | [Ba lượt chơi tự động](landing/qa.json) đi qua các nút điều khiển của game. |
| `npm.cmd run build` rồi `node ops/check-release.mjs` | Kiểm tra kiểu, đóng gói, kiểm tra 49 tệp đầu ra và xác nhận bản phát hành không có công cụ điều khiển thử nghiệm. |
| `node p22-production.mjs --p24` | [Thử bản dựng](production/results.json) qua menu thật, chọn Hải Long Quan, xuất trận và ghép Băng Lôi. |

Kiểm tra chiến dịch dùng công cụ phát triển để rút ngắn giao tranh. Ba lượt tự động ở Hải Long Quan dùng ngắm, bắn, chọn thẻ và nâng cấp qua thao tác chơi, bước thời gian cố định. Hai lượt thắng với 184 và 182 mạng. Lượt bắn chậm mất thành với 150 mạng ở đợt 9, sau đó đã chơi lại từ đợt 1. Cảm ứng được mô phỏng bằng Chrome, chưa đo hiệu năng trên điện thoại thật.
