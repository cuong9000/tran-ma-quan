# P46 · Trụ tháp tiên hiệp

[Mở trại mẫu](http://127.0.0.1:5173/?preview=towers) · [Bảng 12 mẫu](sheet.jpg) · [Ảnh PNG 3072 × 2457](../../assets/concepts/p46-tru-thap/12-tru-thap.png) · [Chuyển động trong trận](motion.webp)

Chạy `npm run dev` và mở trại mẫu trên máy. Bốn trụ cùng ở bậc I và còn hai lệnh xây. Chọn một bệ bằng chuột, chạm hoặc phím 1–4. Nâng hai lần để đến Hóa Thần hoặc chia lệnh cho hai cánh. Có thể đổi hệ qua Pháp thuật. Trở lại trại rồi vào đợt 10 để xem trụ tự bắn. Xoay sang bên trái hoặc phải để nhìn từng cánh. Chế độ xem mẫu chỉ có ở bản phát triển và không ghi vào chiến dịch.

## Hình dáng và lối chơi

Mẫu trong `thiet-ke-tru-thap-tien-hiep.md` quy định một mái cong và phần thân 40%, nên mẫu 3D dùng một mái. Màu men ngói, chấu dẫn điện, viền kim loại, vũ khí và cửa sổ lấy cảm hứng từ ảnh bốn trụ. Bảng dùng cùng camera trực giao và cùng ánh sáng. Thân và vũ khí cao lần lượt 2 + 3, 2,3 + 3,45 và 2,6 + 3,9 đơn vị khi đứng yên. Diện tích bệ đá và bậc thang giữ nguyên. Vũ khí tự ngắm, lính hỗ trợ đứng riêng trên tường. Trận pháp vẫn dùng công trình cũ.

| Hệ | Khai Linh | Tụ Linh | Hóa Thần |
| --- | --- | --- | --- |
| Nỏ | Nỏ gỗ, 1 tên | 2 rãnh tên, bắn đồng thời | Nỏ ba cánh, xuyên thêm tối đa 3 địch |
| Lôi | Lôi châu đánh 1 địch | Ba chấu dẫn điện, sét lan 2 lần | Vòng xoay quanh lôi châu, sét diện rộng |
| Hỏa | Bát đồng phóng cầu lửa | Đài sen, đốt mục tiêu | Hỏa phượng, để lại vùng lửa 2 giây |
| Băng | Một tinh thể, làm chậm | Ba tinh thể, làm chậm theo vùng | Băng liên, đóng băng theo vùng |

Thông số cân bằng đề xuất nằm trong `src/balance.json` và `src/garrison.ts`. Giữ sát thương trực tiếp 18/36/54 mỗi loạt, chu kỳ 2 giây. Nỏ II chia 36 thành 2 × 18. Nỏ III gây 50% lên các địch bị xuyên. Lôi II–III gây 65% lên mục tiêu phụ trong 24 m. Hỏa II đốt 3 nhịp, mỗi nhịp 6. Hỏa III đánh 4 nhịp, mỗi nhịp 7 trong bán kính 9 m. Băng làm chậm 50% trước khi có đóng băng ở bậc III. Thời gian tác dụng 1,2 giây, giảm còn 0,42 giây trên trùm. Băng II–III có bán kính 9 m.

## Kiểm tra

- `npm test -- --reporter=dot` đạt 745 ca trong 79 tệp. Bao gồm kiểm tra hình học, đổi mẫu và giải phóng tài nguyên, hai vị trí phóng của nỏ đôi, kỹ năng, giới hạn hiệu ứng, dịch thuật và góc nhìn năm chiến trường.
- `npm run build` đạt. Mã dựng trụ tách riêng thành gói 23,28 kB trước gzip. Mô hình dựng trực tiếp bằng Three.js. Game không tải các tệp GLB.
- `node p46-sheet.mjs` kết xuất 12 mẫu qua Chrome WebGL2. Đã xuất và đọc lại cả 12 GLB bằng GLTFLoader, so chiều cao với thiết kế. [Số đo](sheet.json). Bản ZIP cục bộ ở `assets/concepts/p46-tru-thap/12-tru-thap-GLB.zip` chứa các tư thế tĩnh. Chuyển động, cách ngắm và tác dụng khi trúng đích do mã game điều khiển.
- `node p46-qa.mjs` kiểm tra [21 ảnh](qa.json) bằng Chrome 159, gồm giao diện tiếng Việt trên máy tính và tiếng Anh với cảm ứng giả lập. Không có lỗi trang, tài nguyên hay WebGL được báo. [Cảnh dựng](desktop-overview.jpg) · [Đổi hệ](desktop-magic.jpg) · [Cận cảnh Hỏa](desktop-fire.jpg) · [Cánh trái](desktop-west.jpg) · [Cánh phải](desktop-east.jpg) · [Màn hình ngang](mobile-upgrade.jpg).
- [22 khung hình đang chạy](motion.json) có lượt nạp, bắn và thu hồi. Lượt đạn đang bay thay đổi từ 0 lên 2 rồi về 0. Góc chụp cánh trái chỉ thấy một phần đường bay. Hành vi trúng đích của từng kỹ năng được kiểm tra bằng mô phỏng.
- Bản đóng gói đã qua [20 màn kiểm tra](release.json) dùng dữ liệu trại P45 trong hồ sơ Chrome riêng. Xây, nâng bậc, dùng chung hệ đã mở, tải lại, đổi VI/EN và chơi tiếp đợt 7. Không phát hiện tràn nội dung trong các màn đã đo. [568 × 320](compact-upgrade.jpg) · [390 × 844](portrait-upgrade.jpg).
- Trong 21 cảnh phát triển, số đo cao nhất theo từng chỉ số trên máy tính là 82 lệnh vẽ, 268.120 tam giác, 159 hình học và 31 texture. Với cảm ứng giả lập là 71 lệnh vẽ, 162.610 tam giác, 154 hình học và 27 texture. Đây là số liệu renderer của game, chưa đo FPS và nhiệt độ trên điện thoại thật.

## Đánh giá hình ảnh

Đối chiếu các ảnh trong trận và ba ảnh chuẩn của `visual-scorecard.md`. Điểm tự đánh giá theo thang 0–3 cho hướng mỹ thuật, trụ chủ đạo, đối thủ, tương tác, thế giới, chất liệu, ánh sáng, hiệu ứng, giao diện và bằng chứng hiệu năng lần lượt là 3, 3, 2, 2, 3, 2, 2, 2, 2, 2. Trung bình 2,3. Mái và vũ khí có dáng riêng ở cả ba bậc. Chi tiết nhỏ trên ngói, dây nỏ và hạt linh khí khó nhìn ở góc chiến đấu xa trên điện thoại. Chưa thử cân bằng trên lượng người chơi thực tế.

Đã dùng `threejs-game-director`, `threejs-gameplay-systems`, `threejs-aaa-graphics-builder`, `threejs-aaa-vfx-builder` và `threejs-qa-release`. Các tài liệu đối chiếu gồm authoring-recipes, technical-art, shader-cookbook, visual-scorecard, evidence-manifest, visual-test-harness và release-checks. Không có công việc tạo tài nguyên đang chờ. Chưa phát hành.
