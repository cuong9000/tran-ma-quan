# P19.3 và P19.6 · Cân bằng năm chiến trường

## Cách đo

Chạy `npm test -- p19Balance --maxWorkers=1 --reporter=verbose` để xem số liệu từng vùng từ [mô phỏng chiến đấu](../../src/p19Balance.test.ts). Bảng dưới so sánh cùng kịch bản trước và sau khi thay số trong [cấu hình](../../src/balance.json). Thời gian làm tròn đến giây mô phỏng. Hai phép đo độc lập phục vụ hai câu hỏi.

1. **Khi bỏ trống thành, đợt cuối gây áp lực nhanh đến mức nào?** Mỗi lần bắt đầu với 1.000 máu, không mua gì và không có quân sót lại. Khởi tạo riêng đợt 1 và đợt 10 để đo. Đợt 1 có 8 giây tập kết. Đặt khoảng kiểm tra 35–60 giây cho đợt 10 để người chơi có thời gian nhận biết và phản ứng với nhiều đòn của trùm.
2. **Có thắng được từ đầu với cứ bốn phát trượt một phát?** Khởi đầu ở đợt 1, dùng pháo từ giây thứ 10. Mô phỏng chọn mục tiêu trong tầm theo độ gần, ưu tiên Ma Ấn rồi đến trùm. Dùng Kiếm khi đầy tuyệt kỹ hoặc Hỏa khi đủ linh lực. Tại trại sau đợt 3, 6 và 9, tiêu tiền và đá đã kiếm để tiến hóa pháo, gia cố tường, nâng cấp, sửa chữa và lấy thẻ. Mỗi lần lưu đều được đọc lại vào một trận riêng để đối chiếu, vào đợt sau và kiểm tra thất thủ từ trại cuối. Trận gốc vẫn tiếp tục với toàn bộ địch còn sống.

## Kết quả

| Vùng | Đợt 1, giây đến thất thủ | Đợt 10, giây đến thất thủ trước → sau | Quân tuyến trước tối đa ở đợt 10 trước → sau | Máu còn lại khi thắng trước → sau | Thời gian chơi sau cân bằng | Cách thắng |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Sơn Môn | 262 | 48 → 50 | 290 → 290 | 159 → 250 | 160 giây | Hạ Thiết Giáp Vương |
| Hải Long Quan | 100 | 38 → 39 | 58 → 54 | 810 → 774 | 110 giây | Hạ Hải Long Vương |
| U Minh Cốc | 111 | 44 → 39 | 17 → 18 | 1.374 → 1.355 | 150 giây | Đủ 244 mạng |
| Thiên Tiên Đài | 119 | 68 → 55 | 9 → 11 | 1.320 → 1.291 | 212 giây | Hạ Thiên Hỏa Phượng |
| Ma Vực | 125 | 52 → 45 | 14 → 15 | 1.392 → 1.382 | 169 giây | Đủ 224 mạng |

Quân tuyến trước tính mọi thực thể còn sống ngoài quân chờ và đạn. Hải Long Quan tính cả tàu. Sơn Môn dùng trần 300 quân. Tường thành sau khi nâng cấp có thể vượt 1.000 máu. Mốc trước cân bằng được đo ngay trước khi sửa, không yêu cầu đổi mã đang chạy để thực hiện lượt kiểm tra mới.

## Điều chỉnh

- **Sơn Môn** giảm giới hạn kỵ binh ở đợt 9–10 từ năm còn bốn, giảm tốc độ quân nặng từ 11,4 xuống 10,8 từ đợt 7. Hệ số công thành giảm từ 0,14 xuống 0,125. Ma Trảo vẫn gây 1 sát thương. Đòn trùm tăng từ 16 lên 21 để ưu tiên mối đe dọa nhìn thấy rõ hơn.
- **Hải Long Quan** giữ năm hướng đổ bộ và tám quân mỗi tàu. Từ đợt 7, tối đa 44 lính trên cầu và bãi thay cho 48, tàu vào bờ với tốc độ 9,5 thay cho 10, cộng 3 sau khi rồng triệu viện binh. Sóng thần giảm từ 48 xuống 42 sát thương, Hỏa Châu vẫn gây 14.
- **U Minh Cốc, Thiên Tiên Đài và Ma Vực** cho phép lần lượt 18, 11 và 15 đơn vị tấn công khi tiếp viện từ đợt 7, giữ chỗ cho địch đặc biệt lúc đổi đợt. Tốc độ vào trận lần lượt là 11,5, 11,4 và 11 đơn vị mỗi giây. Độc của Mộc Yêu Vương tăng từ 11 lên 15 máu mỗi nhịp, mỗi phi kiếm của Phượng tăng từ 10 lên 12, đòn Ma Đế tăng từ 41 lên 51. Phi kiếm của Kiếm Trận giữ mức 10.
- Chỉ áp dụng cho chiến dịch liên tục. Giữ máu trùm, chỉ tiêu, tỉ lệ chuyển pha, điều kiện thắng và định dạng lưu. Quân đã vào trận không bị gỡ khi thay giới hạn.

## Giới hạn và thử thủ công

Mô phỏng kiểm tra logic TypeScript, tầm ngang, hộp đạn và hồi chiêu. Hệ thống chọn đích tự động, giải quyết trúng đạn trực tiếp và quan sát mọi hướng. Các số liệu chưa bao gồm độ trễ di chuyển chuột, đường đạn, vật cản hay độ khó với người thật. Khi thử thủ công, hãy vào mỗi vùng từ bản đồ, chọn pháo, bỏ qua một số phát, so sánh vị trí địch lúc đổi đợt 6 sang 7, nạp lại trại 9 và thử lần lượt tập trung hạ trùm hoặc bắn quân để đủ chỉ tiêu. Kiểm tra riêng việc bắn vỡ Hỏa Châu và ngắt phi kiếm trên thiết bị cảm ứng.
