# Liên chiến

Người chơi đứng trên thành, vừa quét quân tiên phong vừa tìm cơ hội kết liễu thủ lĩnh. Một trận đấu chạy liên tục trên chiến trường đã chọn. Bắn, nạp đạn, đổi vũ khí và tung pháp thuật vẫn dùng điều khiển hiện tại. Lựa chọn 10 đợt giữ nguyên nhịp nâng cấp và ô lưu chiến dịch.

Mỗi vài giây, người chơi chọn giữa quân áp sát và đội tiếp viện từ xa. Địch đến từ nhiều hướng, có giới hạn số quân cùng lúc để tránh dồn mô hình. Mất hết máu thành thì thất thủ, chơi lại ngay từ màn chuẩn bị. Bộ đếm chỉ ghi nhận quân và khí giới bị người chơi tiêu diệt. Đạn, Ma Ấn và Kiếm Trận không tính.

Khi đạt mốc báo trước, trùm của vùng xuất hiện một lần. Vẫn có thể thắng bằng cách đạt chỉ tiêu thay vì tập trung vào trùm. Khi hoàn thành một trong hai mục tiêu, dừng toàn bộ sát thương, tiếp viện và điểm thưởng. Sau trận, người chơi xem toàn cảnh đổ nát trong 8 giây, có thể chạm hoặc nhấp để bỏ qua từ giây thứ 3.

Hải Long Quan kết hợp bộ binh và thuyền theo hai trục. Sơn Môn có nhiều hàng Ma Trảo, kỵ thú và công thành. U Minh Cốc xen kẽ rễ độc với phục kích. Thiên Tiên Đài đan các đường bổ nhào với kiếm trận. Ma Vực dùng Hắc Vệ, kỵ thú và Ma Ấn. Các mốc cụ thể và chu kỳ bổ sung quân nằm trong src/assault.ts.

Trùm tiến vào khi người chơi hạ được một nửa chỉ tiêu. Tiếp viện nhanh hơn khi trùm xuất hiện. Để phù hợp với trang bị bậc I và việc không có lượt sửa thành, Liên chiến giảm máu trùm, sát thương lên thành và máu quân hộ vệ ở Ma Vực. Các thay đổi này chỉ áp dụng cho Liên chiến.

Cảnh cuối dùng lại chiến trường Three.js. Máy quay mở từ trên cao, hạ xuống giữa các đám cháy rồi vươn lên nhìn ra xa. Địa hình và các cụm đổ nát phụ thuộc từng vùng. Game ghi nhận vị trí địch gục ngã trong phần chiến trường máy quay đi qua để bổ sung dấu cháy, kiếm gãy, mảnh giáp và ván thuyền. Khi người chơi chuyển thẻ trình duyệt, đồng hồ phim dừng cho đến khi quay lại. Bật giảm chuyển động sẽ giữ góc máy đứng yên.
