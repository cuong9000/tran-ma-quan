# Trấn Ma Quan · P38 · Ma Hồn, phép và trại cũ

[Chơi trên máy](http://127.0.0.1:5173/) · [Xem ảnh ở 8 kích thước](http://127.0.0.1:5173/artifacts/p38/index.html) · [Báo cáo Chrome](qa.json) · [Chuyển bản lưu](compat.json)

## Thay đổi người chơi thấy

- [Màn chuẩn bị](desktop-briefing.png) hiển thị Băng Q 35, Lôi E 50, Hỏa F 65, Kiếm G 80 và nhắc Kiếm miễn phí khi đầy Tuyệt kỹ. Nút [Tiếp tục](mobile-camp.png) không che các phép. Cảm ứng dùng tên và biểu tượng giống trong trận.
- Bấm **C** hoặc chạm tinh thể tím trong Liên chiến để xem số địch còn phải hạ. [Thần Thú Hộ Thành](desktop-command.png) tính theo tổng số địch hợp lệ, đúng chế độ và số Ma Hồn đã chi. Phần tích lũy chưa đủ 1 Ma Hồn được tính cả sau khi tải lại. Không đổi giá hoặc lượng thưởng.
- Điện hiển thị điều kiện dùng tuyệt kỹ một lần ở 30% HP trở xuống nếu còn sống. Chu Tước hồi sinh khi cạn HP.
- Với lần triệu hồi dở từ trước P37, [thời gian trợ chiến và hồi chiêu](small-revived.png) vẫn là 10 và 16 giây tính từ khi gọi. Sau 5 giây còn trợ chiến 5 giây và chờ 11 giây để gọi tiếp. Sau 12 giây không còn thần thú và chỉ chờ 4 giây. Sau 16 giây có thể gọi nếu đủ Ma Hồn. Từ lần gọi mới dùng 30 và 45 giây. Lưu lại khi đang ở trại giữ nguyên đồng hồ cũ cho đúng lần gọi đó.
- Dữ liệu P37 có HP hoặc có dấu hiệu rời trận rõ ràng tiếp tục dùng mốc 30/45. Trại cũ không lưu HP nên lần gọi cũ còn hiệu lực sẽ bắt đầu với HP đầy khi chuyển lần đầu. Từ đó, lượng HP đã lưu được dùng lại.

## Số địch cần hạ từ 0 Ma Hồn trong chiến dịch mới

| Vùng | Thanh Long | Bạch Hổ | Chu Tước | Huyền Vũ | Kiếm Tiên |
|---|---:|---:|---:|---:|---:|
| Sơn Môn | 92 | 75 | 86 | 63 | 58 |
| Hải Long Quan | 27 | 22 | 25 | 19 | 17 |
| U Minh Cốc | 24 | 20 | 23 | 17 | 15 |
| Thiên Tiên Đài | 18 | 15 | 17 | 13 | 12 |
| Ma Vực | 23 | 18 | 21 | 16 | 14 |

Mốc trên áp dụng từ đầu trận khi chưa chi tiêu. Nếu đã tích lũy một phần từ các địch trước đó, giao diện sẽ tính lại theo số dư.

## Phạm vi đã kiểm tra

- Bản dựng TypeScript và Vite thành công. 645 kiểm thử trong 67 tệp đạt, gồm [32 kiểm thử P38](../../src/p38.test.ts) về số dư, mua tháp, giá và lần gọi tiếp theo, bản lưu, tạm dừng và thu hồi. Đã kiểm tra 25 tổ hợp vùng và thần thú ở mỗi chế độ tại mốc vừa thiếu một địch và mốc vừa đủ tiền.
- [60 lượt chuyển đổi](compat.json) lấy mã gốc từ hai commit P29 và P33 trong Git cục bộ. Mỗi phiên bản có 5 vùng × 3 trại sau đợt 3, 6, 9 × 2 thời điểm sau khi gọi 5 và 12 giây. Dùng hàm lưu cũ tạo bản ghi trên dữ liệu thử, tải và lưu lại qua P38 hai lần, rồi dùng mã cũ đọc lại. Đối chiếu chỉ số, trang bị, tài nguyên, thời gian trợ chiến, hồi chiêu và Ma Hồn. Không chạm bản lưu người chơi.
- [25 cảnh Chrome](manifest.json) trên bản dựng ở 8 kích thước gồm 16 ảnh chuẩn bị có và không có trại, 3 ảnh bắn, 3 ảnh điện và 3 ảnh sau khi tải trại. Bắn bằng chuột và chạm làm đạn giảm 30 xuống 29. Thử chọn từng thần thú tại Hải Long Quan, chuyển độ khó, vào trại sau đợt 3 và ra trận. Xác nhận thông số 10/16 trên lần gọi cũ. Không phát hiện tràn ngang trong phần đo, lỗi trang, lỗi tải tài nguyên hay mã điều khiển thử nghiệm. Trang so sánh đã thử 16 lựa chọn ở chiều rộng 390 px.
- Kiểm tra cảm ứng dùng giả lập. Ở hai khổ dọc 320 × 568 và 768 × 1024, phần cuộn dọc dư lần lượt 2 và 1 px, các nút và nội dung đo được đều nằm trong khung nhìn. Chưa thử thiết bị thật hoặc hồ sơ người chơi. P36 dùng dữ liệu mô phỏng theo định dạng cũ. Kiểm tra đọc ngược chỉ áp dụng cho các trại gốc P29/P33 vừa chuyển, không bảo đảm phiên bản cũ đọc được mọi trận mới, mọi chỉ số P37 hay dữ liệu sau khi chơi thêm. Chưa đẩy Git hoặc triển khai hosting.

## Chạy lại

Từ thư mục dự án có npm, Chrome và hai commit lịch sử đã lưu. Bản dựng để kiểm thử đặt tại `artifacts/p38/dist`. Kịch bản Chrome khởi động máy chủ thử ở cổng 4288 và tự đóng.

```powershell
npm.cmd test -- --maxWorkers=3
npm.cmd run build -- --outDir artifacts/p38/dist
node p38-compat.mjs
node p38-qa.mjs
```
