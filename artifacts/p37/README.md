# P37 · Thần Thú Tham Chiến

[Chơi trên máy](http://127.0.0.1:5173/) · [Ảnh và video](http://127.0.0.1:5173/artifacts/p37/index.html) · [Video Chu Tước](motion/phoenix.webm) · [15 khung hình từ video](motion/contact.png)

## Cách chỉ huy

Trong Liên chiến, đợi hết tập kết và tích đủ Ma Hồn. Nhấn **C** hoặc chạm tinh thể tím để tạm dừng và vào điện. Chọn thẻ để xem chỉ số, tuyệt kỹ sinh tồn và diễn thử đòn đánh. Nhấn **Triệu hồi** hoặc **1–5** để gọi. Mở lại bảng để đổi lệnh trong lúc thần thú chiến đấu.

| Phím trong bảng | Tác dụng |
|---|---|
| D · Giữ thành | Trở về gần cổng, ưu tiên quân áp thành. Tối đa 3 địch cùng bám theo. |
| A · Tiến công | Tiến về phía địch, ưu tiên trùm và quân bay. Tối đa 4 địch cùng bám theo. |
| T · Tập trung | Ngắm địch trước khi mở bảng. Khóa mục tiêu dưới tâm ngắm hoặc gần tâm nhất đang nhìn thấy. Chuyển về Giữ thành khi mất mục tiêu. |
| R · Thu hồi | Cho thần thú rời trận, giải phóng địch đang bám và dừng hiệu ứng bảo vệ thành. Không hoàn Ma Hồn hoặc rút ngắn hồi chiêu. |

Thời gian trợ chiến tăng từ 10 lên **30 giây**. Hồi chiêu chung là **45 giây tính từ lần gọi**, kể cả khi bị hạ sớm. Ví dụ, nếu bị hạ sau 12 giây thì phải đợi thêm 33 giây. Dừng trận để ra lệnh không tiêu thời gian. Trại lưu HP, khiên, nhịp đánh và lần sử dụng tuyệt kỹ. Bản lưu P36 thiếu dữ liệu HP chỉ khôi phục thần thú còn trong 10 giây trợ chiến cũ.

## Tuyệt kỹ sinh tồn

Mỗi lần gọi có một lần kích hoạt tự động. Ngoại trừ Chu Tước, thần thú phải còn sống sau đòn đánh khiến HP xuống 30% hoặc thấp hơn.

| Phím | Thần thú | HP | Giáp | Ma Hồn | Tuyệt kỹ |
|---|---|---:|---:|---:|---|
| 1 | [Thanh Long](motion/dragon.webm) | 1.800 | 20% | 32 | Lôi Đình Hộ Thể tạo khiên 720 HP trong tối đa 6 giây. |
| 2 | [Bạch Hổ](motion/tiger.webm) | 2.500 | 30% | 26 | Cuồng Nộ giảm khoảng cách giữa hai đòn từ 1,45 xuống 0,86 giây và hút máu trong 7 giây. |
| 3 | [Chu Tước](motion/phoenix.webm) | 1.400 | 10% | 30 | Niết Bàn hồi sinh khi chịu đòn chí mạng với 490 HP, miễn sát thương 1 giây. Giữ nguyên thời gian còn lại. |
| 4 | [Huyền Vũ](motion/turtle.webm) | 4.500 | 50% | 22 | Kim Cang Bất Hoại giảm thêm 80% sát thương sau giáp trong 5 giây. |
| 5 | [Kiếm Tiên](motion/immortal.webm) | 1.600 | 15% | 20 | Vạn Kiếm Quy Tông phản kích tối đa 8 địch gần nhất trong bán kính 70 m, mỗi mục tiêu nhận đòn sức mạnh 105. |

- Thanh Long và Chu Tước ở trên không, lính cận chiến dưới đất không thể đánh tới. Chu Tước tránh mỗi đòn bắn thứ tư. Kiếm Tiên có thể né đòn cận chiến mỗi 4 giây.
- Huyền Vũ thu hút tối đa 6 đối thủ ở mọi lệnh, phản lại 25% sát thương cận chiến và giảm 40% sát thương lên thành trong thời gian còn trợ chiến.
- Quái thường khi chuyển sang đánh thần thú sẽ ngừng công thành. Trùm vẫn có thể uy hiếp cổng. Xe công thành, máy bắn đá và thuyền vận tải tiếp tục nhiệm vụ riêng.
- [Khi trúng đòn](desktop-wounded.png), mô hình giật lùi theo hướng đòn đánh, tóe lửa và lóe sáng. Giáp hiện vết nứt dưới 50% HP. Thanh máu đổi màu theo HP, hiển thị số sát thương, né đòn, khiên và [tuyệt kỹ](mobile-survival.png). [Bị hạ](desktop-fallen.png) làm thần thú rơi xuống và tan biến. [Thu hồi](desktop-recall.png) hoặc hết giờ tạo hiệu ứng bay lên. Giảm chuyển động sẽ ẩn các chuyển động mạnh và hạt sáng.
- Vị trí tuần tra quyết định tầm địch có thể tiếp cận. Động tác vồ, bổ nhào là hoạt cảnh ngắn từ điểm tuần tra đến mục tiêu. Việc bắt trúng dựa trên tầm và mục tiêu, không mô phỏng va chạm từng móng vuốt.

## Kiểm tra

- 613 kiểm thử tự động trong 66 tệp. Bao gồm hạ sớm, chuyển lệnh, kết thúc đúng giây 30, gọi lại sau 45 giây, thu hồi, khôi phục trại, kỹ năng, dữ liệu lưu cũ và sai định dạng.
- [53 cảnh Chrome](qa.json) với chuột, phím và cảm ứng giả lập. Kiểm tra bảng điều khiển ở 5 kích thước. Trong cảnh Thiên Tiên Đài, Chu Tước hồi sinh với 490 HP và biến mất khi bị hạ lần hai. [Ảnh màn hình nhỏ](production-compact.png) chụp từ bản dựng.
- [Năm video](motion/qa.json) ghi trực tiếp khung hình 3D khi trận đang chạy, không kèm giao diện hoặc âm thanh. [Bản dựng và phát lại](production.json) kiểm tra việc mở, đóng bảng, không có công cụ điều khiển thử nghiệm trong bản phát hành, so sánh ảnh P36 với P37 và giải mã ba khung hình mỗi video.
- [Mô phỏng](sim.json) dùng hạt giống 37. Trong 25 lượt thử riêng ở đợt 6 theo luật cũ, ra lệnh Tiến công và không bắn hỗ trợ, 17 lần bị hạ, 7 lần còn sống khi hết đợt và 1 lần đủ 30 giây. Mỗi loại đều kích hoạt tuyệt kỹ ít nhất một lần. Đây là thử nghiệm chịu đòn, không phải tỷ lệ sống trong trận có người chơi.
- Cùng hạt giống đó, máy chơi kiểu Chỉ huy qua 10 đợt theo nhịp mới ở độ khó Thường đã thắng đủ chỉ tiêu ở 5 vùng. 69 lần triệu hồi, thời gian chiến đấu từ 611,7 đến 621 giây mỗi vùng. Mẫu này chưa đủ để kết luận độ khó với người chơi thật.
- Cảnh chiến đấu nặng nhất theo từng chỉ số trong lần chụp có tối đa 185 lệnh vẽ và 644.395 tam giác trên cấu hình cao, 124 lệnh vẽ và 315.771 tam giác trên cấu hình thấp. Đây là số liệu của toàn cảnh. Hải Long Quan vượt mốc tham khảo 300.000 tam giác ở cấu hình thấp. Chưa đo tốc độ khung hình trên điện thoại thật.

## Chạy lại từ thư mục dự án

Mở máy chủ bằng `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Giữ máy chủ chạy rồi thực hiện ở cửa sổ PowerShell khác.

```powershell
npm.cmd test -- --maxWorkers=3
node p37-sim.mjs
npm.cmd run build -- --outDir artifacts/p37/dist
node p33-qa.mjs
node p33-motion.mjs
node p33-verify.mjs
```

Các tệp kiểm tra có tiền tố P33 được dùng lại cho P37. Cần Chrome và thư mục ảnh P36 khi kiểm tra trang so sánh. Bản dựng trong `artifacts/p37/dist` dùng để kiểm tra trên máy và không phát hành tự động.
