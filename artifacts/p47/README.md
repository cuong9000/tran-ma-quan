# P47 · Trận pháp hộ thành

[Mở bộ ba cấp III](http://127.0.0.1:5173/?preview=wards) · [Khai Linh](http://127.0.0.1:5173/?preview=wards-1) · [Tụ Linh](http://127.0.0.1:5173/?preview=wards-2) · [Chín tạo hình](ranks.jpg) · [Hiệu ứng cận cảnh](activation.webp) · [Kiếm Trận trên thành](motion.webp)

## Cách chơi

Ở trại sau đợt 3, 6 hoặc 9, mở **Xây dựng**, chọn bệ trống, chọn **Trận pháp** và **Xây bậc I**. Sau đó chọn **Đổi hệ**. Có thể vào lại từ **Xây dựng → Pháp thuật** bằng cách chọn bệ có trận pháp.

Nhấn 1, 2, 3 hoặc chạm một thẻ để xem công trình trên tường thành. Esc hoặc mũi tên quay lại. Việc xem trước không trừ Ma Hồn. Hai hệ mất phí có bước xác nhận riêng. Hệ đã mở dùng lại miễn phí trên bệ khác. Bản tiếng Anh dùng cùng mô hình và giá. Đổi ngôn ngữ từ trang chủ.

## Thiết kế và thông số

Bám theo hình người chơi gửi và tài liệu `thap-ho-thanh-kiem-tran-lien-hoa.md`. Mỗi thẻ có cửa sổ 3D riêng trên cùng một canvas, nền cắt từ `public/guardian-hall.webp`. Một camera trực giao, ánh sáng chung và tỉ lệ dựng cố định giúp so sánh ba hệ. Phần trên chiếm 70%, phần chữ chiếm 30% ở khung 3:2. Khi xoay dọc, ba thẻ xếp theo hàng từ trên xuống để giữ đủ mô tả và giá.

| Vị trí | Tạo hình | Tác dụng |
| --- | --- | --- |
| Trái · Hộ Thành | Khiên đồng → viền vàng, ngọc lam → vân mây và vòm lục giác | Khiên hồi đầy 14 giây sau lần đỡ đầu tiên. Đòn sau trong thời gian chờ không đặt lại đồng hồ. |
| Giữa · Kiếm Trận | Sáu kiếm thép → hai cụm kiếm bạc → quạt kiếm và pháp trận | Duy trì lần kích hoạt đầu đợt và nhịp 14 giây sẵn có. Đánh tối đa sáu địch hợp lệ. Các trụ cùng hệ chia nhau đường kiếm đến đúng vị trí trúng đòn. |
| Phải · Liên Hoa | Nụ hồng → sen một tầng → sen nhiều tầng, vòng vàng và dải ngọc | Tăng 50% phần khiên Liên Hoa. Hồi máu giữ công thức cũ 12 điểm mỗi bậc, giới hạn bởi máu tối đa. |

Bậc công trình của P45 tiếp tục quyết định sức mạnh và mức cộng dồn. Tạo hình mới không thêm hệ số chiến đấu. Mỗi cấp tăng 15% chiều cao gốc, cùng đế bát giác, thân và mái chiếm khoảng 40%. [Số đo sau khi nạp lại GLB](geometry.json) gồm cả chóp kiếm và viền pháp trận. Mô hình thực thi ở `src/spiritWard.ts`, `wardPavilion.ts`, `wardCrowns.ts` và `wardLotus.ts`. Hiệu ứng, góc xoay, phản hồi và sát thương do game điều khiển. ZIP cục bộ `artifacts/p47/9-tran-phap-3D.zip` chứa chín tư thế tĩnh. Trình đọc GLB khác có thể thể hiện độ sáng của vật liệu cộng màu khác với Three.js.

## Kiểm tra

- `npm.cmd test` đạt 752/752 trong 80 tệp. Bảy ca mới kiểm tra chi phí, xem trước, số kiếm, đế, chiều cao, hai đồng hồ độc lập, giải phóng mô hình, sáu vị trí trúng đòn và chế độ giảm chuyển động.
- `npm.cmd run build` và `node ops/check-release.mjs` đạt. 68 tệp được chấp nhận, tệp mô hình trận pháp riêng khoảng 23,2 kB. Các đường dẫn xem thử trận pháp và dữ liệu chẩn đoán chỉ có ở bản phát triển.
- Mở Vite với `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`, chạy `node p47-qa.mjs` rồi `node p47-cast.mjs`. [Báo cáo 11 cảnh](qa.json) dùng Playwright, Chrome, thao tác người chơi, đối chiếu DOM và trạng thái game, đọc canvas 160 × 100. [Manifest](manifest.json) được kiểm tra bằng `python .agents/skills/threejs-game-director/scripts/check_evidence.py . --manifest artifacts/p47/manifest.json`. Thư mục kiểm tra tạm được tạo lại tại chỗ. Đã xác minh đủ 14 mục.
- `node p47-release.mjs` kiểm tra bản đóng gói qua Vite Preview cổng 4277, hồ sơ Chrome tạm. [11 cảnh bản đóng gói](release.json) gồm đọc bản lưu P45, nâng cấp III, mở Liên Hoa, tải lại, chuyển EN, đổi Kiếm Trận và vào đợt 7. Không phát hiện lỗi trang, tải tệp, WebGL hoặc nút tràn khung.
- [Màn chọn](desktop-cards.jpg) · [Cận cảnh nâng cấp](desktop-detail.jpg) · [Toàn tuyến](desktop-overview.jpg) · [Đợt 10](desktop-combat.jpg) · [Điện thoại ngang](mobile-cards.jpg) · [Điện thoại dọc](mobile-portrait.jpg) · [Trong trận trên điện thoại](mobile-combat.jpg).

## Chuyển động và ngân sách

[Chuỗi 19 khung hình](motion.webp) chụp khi trận đấu chạy. [Dữ liệu](motion.json) ghi giây mô phỏng, tuổi lần kích hoạt, số mục tiêu và tuổi hồi khiên. Quan sát thấy kiếm nghiêng, tách vệt xanh rồi tắt sau nhịp giây thứ 14. Sát thương được tính ngay tại nhịp kỹ năng. Vệt kiếm mất khoảng nửa giây để đi tới vị trí trúng đòn đã ghi lại. Một số điểm chạm nằm ngoài góc máy khi nhìn ngang tường thành. [Clip cận cảnh](activation.webp) kết xuất riêng 36 khung hình bằng mã mô hình của game, đồng bộ ba hiệu ứng để so sánh. Vòm khép trong 1,4 giây và dải sáng xanh chảy qua mái trong lúc hoa nở.

| Góc nhìn | Lệnh vẽ | Tam giác | Hình học | Texture |
| --- | ---: | ---: | ---: | ---: |
| Ba thẻ cấp III trên máy tính | 47 | 65.714 | 65 | 10 |
| Chiến đấu trên máy tính | 94 | 176.133 | 137 | 44 |
| Chiến đấu trên mobile giả lập | 82 | 117.615 | 133 | 28 |

Đây là số đếm renderer của game theo từng cảnh, không phải FPS. Cảnh chiến đấu nằm dưới mốc 300/150 lệnh vẽ, 750.000/300.000 tam giác và 60/40 texture. Chưa đo điện thoại thật, nhiệt độ, bộ nhớ GPU hoặc hiệu năng trên nhiều trình duyệt. Mức chất lượng thấp giảm chi tiết ánh sáng, vẫn giữ sáu kiếm. Nét chạm mảnh và tua kiếm khó thấy khi nhìn xa.

## Đánh giá hình ảnh

Dùng `threejs-game-director`, `threejs-aaa-graphics-builder`, `threejs-aaa-vfx-builder`, `threejs-game-ui-designer` và `threejs-qa-release`. Đối chiếu authoring-recipes, technical-art, vfx-geometry-and-motion, ui-patterns, evidence-manifest, release-checks, visual-test-harness, visual-scorecard và ba ảnh chuẩn. Không dùng dịch vụ tạo hình bên ngoài. Không còn tác vụ tạo mẫu đang chờ.

Tự chấm theo ảnh chơi và chuỗi động, thang 0–3. Chưa có ảnh đối chứng cùng góc cho mô hình cũ nên không suy ra mức tăng điểm.

| Hạng mục | Điểm | Quan sát |
| --- | ---: | --- |
| Mỹ thuật | 3 | Một kiểu kiến trúc, ba hình dáng và bảng màu nhận ra ngay |
| Trụ chủ đạo | 3 | Bảo vật nhiều lớp, hình khối thay đổi qua cấp |
| Địch | 2 | Nhận ra thuyền và hướng tiếp cận qua cảnh giao chiến |
| Tương tác | 2 | Giá thay bằng hành động khi đã mở, có bước xác nhận |
| Cảnh quan | 2 | Đọc được khoảng cách giữa hai bệ và tường thành |
| Chất liệu | 2 | Phân biệt đá, kim loại, ngói và ngọc, mất nét nhỏ khi thu xa |
| Ánh sáng | 2 | Vòm và ngọc rõ, độ tương phản giảm trong sương mù |
| Hiệu ứng | 2 | Vệt kiếm gắn với mục tiêu, có điểm chạm ngoài khung |
| Giao diện | 3 | Thẻ rõ thứ tự, tiếng Việt đủ dấu và bố cục dọc riêng |
| Đo hiệu năng | 2 | Có số liệu hai khung hình và kiểm tra production cục bộ |

Trung bình 2,3. P47 mới chạy cục bộ. Bản trên hosting đã kiểm tra thuộc P45–P46, commit `e1926af`.
