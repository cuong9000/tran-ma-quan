# Trấn Ma Quan · Hải Long Quan

## P9 · Thiên Hỏa và Vạn Kiếm

[Chơi thử đợt 4](http://127.0.0.1:5190/?preview=4) · [Thử đòn chí mạng ở đợt 10](http://127.0.0.1:5190/?preview=10) · [Báo cáo P9](artifacts/final-evidence.md)

| Phím | Nút cảm ứng | Cách dùng | Linh lực | Hồi chiêu |
|---|---|---|---:|---:|
| F | Hỏa | Ngắm vào giữa nhóm địch. Thiên thạch rơi quanh địch gần tâm ngắm nhất và để lại vùng cháy. | 65 | 32 giây |
| G | Kiếm | 24 kiếm tự tìm tối đa 8 địch, ưu tiên kẻ sắp đánh thành. | 80 | 45 giây |

Bắn trúng địch để tích Tuyệt kỹ. Bắn vào điểm yếu tăng thêm 5 điểm. Khi đủ 100 điểm, lần dùng Kiếm tiếp theo miễn linh lực và vẫn cần chờ hồi chiêu. Hạ thêm địch trong 4 giây để giữ Liên trảm. Mỗi mạng sau mạng đầu cộng thêm từ 1 đến 5 Kim Nguyên. Khi hạ Hải Long Vương, thời gian chậm lại trong khoảnh khắc đầu. Bật **Giảm hiệu ứng** để bỏ đoạn quay chậm.

## P8 · Âm thanh và thiết lập

[Chơi trên máy](http://127.0.0.1:5190/) · [Nghe hai hướng ở đợt 4](http://127.0.0.1:5190/?preview=4) · [Hải Long Vương](http://127.0.0.1:5190/?preview=10) · [Ảnh thiết lập](artifacts/p8b/desktop-settings.png) · [Báo cáo P8](artifacts/final-evidence.md)

Chạm biểu tượng loa ở góc dưới bên phải để nghe nhạc sảnh, hoặc chọn **Xuất trận** để vào chơi. Nhạc bắt đầu sau thao tác đầu tiên. Khi đeo tai nghe, quay về phía tiếng vó ngựa hoặc tiếng tàu để tìm địch. Nghe tiếng sóng dồn hai nhịp khi đối mặt Hải Long Vương, hãy ngắm vào lõi vàng.

Nhấn **M** để bật hoặc tắt tiếng. Mở **Thiết lập** từ sảnh hoặc màn tạm dừng để chỉnh riêng âm lượng tổng, nhạc và hiệu ứng. **Nghe thử** phát âm thanh Băng Phong Trận. **Giảm hiệu ứng** hoặc chế độ giảm chuyển động của thiết bị sẽ tạm tắt rung. Nút **Mặc định** đặt lại tùy chọn trên trình duyệt và giữ nguyên tiến độ.

## Triển khai game2

Khi kiểm tra P8, GitHub thông báo tài khoản đang bị vô hiệu hóa Actions. Chưa có nhánh `game2-build` và chưa cài lịch đồng bộ. P8 hiện chạy cục bộ.

Sau khi kích hoạt lại [GitHub Actions](https://github.com/cuong9000/tran-ma-quan/actions/workflows/game2.yml), mỗi lần đẩy lên `main` sẽ chạy kiểm thử và build. Workflow chỉ cập nhật `game2-build` khi thành công. Kế hoạch triển khai dùng [script đồng bộ](ops/game2-sync.sh) ở `~/.game2-release/sync.sh` trên cPanel và deploy key chỉ đọc. Chạy `bash ~/.game2-release/sync.sh` để kiểm tra trước khi đặt cron 5 phút một lần. Đối chiếu [mã phiên bản đang chạy](https://game2.cuongnm.click/game2-version.txt) với commit trên main. Nhật ký dự kiến nằm ở `~/.game2-release/sync.log`.

## P7 · Chuẩn bị và chiến đấu

[Chơi trên máy](http://127.0.0.1:5190/) · [Thử đợt 4](http://127.0.0.1:5190/?preview=4) · [Hải Long Vương](http://127.0.0.1:5190/?preview=10) · [Ảnh HUD](artifacts/p7b/desktop-active-play.png) · [Kiểm tra P7](artifacts/final-evidence.md)

Chọn **Xuất trận** hoặc **Tiếp tục**. Ở màn chuẩn bị, xem quân địch theo đợt và sát thương từng vũ khí. Kéo để xoay mô hình hoặc dùng các phím mũi tên khi đã chọn vùng xem. Nhấn **1–3** để chọn nỏ, pháo hoặc cung rồi bấm **Vào trận**.

Di chuột để ngắm, giữ chuột trái để bắn, giữ chuột phải để phóng to. **R** nạp đạn, **Q** đóng băng, **E** gọi sét, **Esc** tạm dừng hoặc tiếp tục. Trên điện thoại, vuốt để ngắm, giữ **Bắn**, chạm nút tâm ngắm để bật hoặc tắt phóng to. Thanh dưới tên vũ khí cho biết số đạn còn lại hoặc tiến độ nạp. Vòng trên kỹ năng hiển thị thời gian hồi.

Sau khi thất thủ, **Thử lại đợt này** khôi phục trang bị ở đầu đợt. Các đường dẫn thử đợt chỉ hoạt động trên máy chủ phát triển và giữ nguyên bản lưu chiến dịch.

## P6 · Trang chủ, bản đồ thế giới và kho vũ khí

[Chơi trên máy](http://127.0.0.1:5190/) · [Video](artifacts/p6e/p6.webm) · [Bản đồ](artifacts/p6e/desktop-world-map.png) · [Kho vũ khí](artifacts/p6e/desktop-arsenal-bow.png) · [Kiểm tra P6](artifacts/final-evidence.md)

Chọn **Bản đồ thế giới** để xem năm vùng. Bấm công trình, tên vùng hoặc dùng phím trái và phải. **Hải Long Quan** là chiến dịch chơi được. Chọn **Xuất trận** hoặc **Tiếp tục** ngay trên bản đồ. Bốn vùng khác mở phần giới thiệu, chưa có trận đánh.

Trong **Kho vũ khí**, dùng phím **1–3** hoặc chọn nỏ, pháo, cung. Kéo để xoay, chọn bậc I–V để xem thông số cơ bản. **Chọn khởi đầu** lưu loại vũ khí trên trình duyệt. Mỗi lượt mới bắt đầu ở bậc I. **Tiếp tục** khôi phục trang bị trong bản lưu. Nhấn **Esc** để quay lại.

## P5.1 · Thẻ 3D và lò rèn

[Chơi thử sau đợt 5](http://127.0.0.1:5190/?preview=forge) · [Video](artifacts/p51e/p51.webm) · [Thẻ nâng cấp](artifacts/p51e/desktop-rewards.png) · [Lò rèn](artifacts/p51e/desktop-evolution.png) · [Kiểm tra P5.1](artifacts/final-evidence.md)

Kéo trực tiếp trên mô hình để xoay nỏ, pháo hoặc cung. Nếu dùng bàn phím, nhấn **Tab** đến vùng vũ khí rồi dùng phím mũi tên. Nhấn **Home** hoặc nút **↺** để trở về góc ban đầu. Cả năm bậc đều có thể xem trước. Bảng bên cạnh cho biết mức thay đổi chỉ số, giá và điều kiện mở khóa.

Chọn **Lôi Điện** rồi **Xác nhận**. Vào **Tiến hóa vũ khí**, chọn nỏ bậc IV và bấm **Tiến hóa**. Trở lại, vào đợt 6, ngắm nhóm bộ binh bên trái và bắn để thấy tên phụ và sét lan. Lượt thử dùng bộ nhớ tạm trên Vite, giữ nguyên chiến dịch đang lưu. Muốn chơi từ đầu, mở [chiến dịch](http://127.0.0.1:5190/).

Sau đợt 1–9, dùng chuột, cảm ứng hoặc phím 1–3 chọn thẻ. Mỗi lần nhận một thẻ miễn phí hoặc bỏ qua. Một thẻ tăng tối đa ba bậc. Trong lò rèn, phím 1–3 đổi vũ khí xem trước, nhấn bậc để so sánh, Esc quay lại. Thiết bị di động có thể xoay dọc khi chọn thẻ. Xem các thẻ đã nhận trong **Tạm dừng**.

## P4 · Hải Long Vương

Mở [đợt 10](http://127.0.0.1:5190/?preview=10) rồi chọn **Vào trận**. Lượt thử chọn sẵn Cung Thiên Long, dùng chỉ số cấp 1 và không ghi đè chiến dịch. Khi có cảnh báo sóng thần, nhấn **Q** để đóng băng rồi bắn vào lõi vàng trên ngực rồng. Phím **E** gọi sét đánh các mục tiêu trong tầm nhìn. Sau khi hạ rồng, diệt nốt quân địch còn lại để giữ thành.

[Video trận đấu](artifacts/p4d/p4.webm) · [Ảnh sóng thần](artifacts/p4d/desktop-tsunami.png) · [Kiểm tra và hướng dẫn chạy lại](artifacts/p4-evidence.md)

Mô hình rồng và chuyển động nằm trong src/longvuong.ts và src/actors.ts. Sóng thần và hiệu ứng tích lực nằm trong src/tsunami.ts và src/dragonAura.ts. Cảnh đêm dùng ảnh gốc assets/p4/storm.png, bản WebP trong public và ánh sáng trong src/bay.ts và src/world.ts.

## P3 · Hiệu ứng chiến đấu

Xem [video P3](artifacts/p3c/p3.webm) và [báo cáo kiểm tra](artifacts/p3-evidence.md). Chọn **Vào trận** trong bản thử đợt 4, dùng **Q** để đóng băng, **E** để gọi sét rồi nhấn **2** và bắn vào thuyền. Thử bắn xuống biển để xem cột nước. Khi Hải Long Vương chuẩn bị đánh, dùng **3** ngắm vào lõi vàng trên ngực để gây chí mạng.

Sau khi khởi động Vite, vào [đợt 4](http://127.0.0.1:5190/?preview=4) và chọn **Vào trận** để thử kỵ binh và chiến thuyền. Liên kết này dành cho môi trường phát triển. Tiến độ của lượt chơi thử chỉ nằm trong bộ nhớ. Mở [chiến dịch](http://127.0.0.1:5190/) để chơi có lưu.

Xem [báo cáo P1 và chuyển động chiến đấu](artifacts/p1-evidence.md). Ba ảnh gốc trong assets/p1 được chuyển sang WebP bằng `node pack-art.mjs`. Bản đóng gói đã có sẵn ảnh chạy trong public.

Bản chơi thử WebGL 2. Dùng Node 24, chạy npm ci rồi npm run dev -- --host 127.0.0.1 --port 5190. Mở http://127.0.0.1:5190/ trong Chrome. Bản npm run build nằm ở dist, phục vụ qua HTTP tại gốc website.

## Phối hợp agent

Agent chính tích hợp src/main.ts, save.ts, style.css và kiểm tra trình duyệt. Ba vai trò độc lập trong .codex/agents gồm world (cảnh), models (mô hình), combat (luật chơi). Để tiếp tục, yêu cầu Codex gọi ba agent này song song và giao agent chính tích hợp. Kiểm tra cấu hình ở phiên mới. Bộ spec gốc nằm trong tran-ma-quan-spec. Ưu tiên JSON khi bảng gợi ý trong tài liệu khác cấu hình, nên chưa bật đường không.

## Chơi và kiểm tra

- Xuất trận, chọn vũ khí, vào trận. Di chuột, giữ chuột trái để bắn, chuột phải để ngắm gần, R nạp, 1–3 đổi vũ khí, Q/E dùng phép. Esc để nghỉ và trả chuột. Điện thoại xoay ngang, vuốt và giữ nút BẮN bằng ngón khác.
- Bắn lính đầu tiên bằng nỏ, kiểm tra HP 52/70 và 29 viên. Thử đổi súng khi nạp. Thử tạm dừng và tải lại, chọn Tiếp tục để trở về đầu đợt. IndexedDB đọc được bản v1, lưu bản v2 gồm bậc vũ khí, thẻ và trạng thái đã nhận giữa hai đợt. Khi vào trận mới sẽ ghi đè, thắng sẽ xóa mốc. Định dạng không hợp lệ hoặc phiên bản chưa hỗ trợ bị bỏ qua.
- Đợt 4 theo dõi kỵ binh và thuyền. Đợt 6 chờ thuyền đổ bộ. Đợt 10 nhắm lõi vàng trên ngực rồng khi có cảnh báo. Giữ tiền sửa thành và nâng cấp sát thương ở màn nghỉ.
- npm test kiểm tra mô phỏng và bản lưu. npm run build kiểm tra TypeScript và đóng gói. Khi Vite chạy trên cổng 5190, node smoke.mjs kiểm tra Chrome desktop và cảm ứng giả lập, node campaign.mjs kiểm tra 10 đợt. Cần Chrome cài sẵn.
- Smoke dùng đầu vào trình duyệt thật cho phát bắn đầu. Campaign chỉ chèn hook vào phản hồi dev trong Playwright để tăng tốc thời gian và gọi fire/hit trực tiếp, chuyển đợt bằng giao diện. Kịch bản chỉ nâng một lần thua ở đợt 10, sửa thành và nâng khi đủ tiền thì thắng. Chưa đánh giá cân bằng bằng người chơi, FPS thiết bị thật hay tương thích đa trình duyệt.

## Danh mục tài nguyên

- src/world.ts và src/bay.ts dựng cảnh thành, mặt nước, đường, cờ và tháp. src/models.ts, src/rider.ts, src/junk.ts và src/crossbow.ts dựng bảy loại địch và ba vũ khí. Dùng hình học Three.js và ảnh toàn cảnh ở xa. Chuyển động nằm trong src/actors.ts, src/weaponMotion.ts và src/spindrift.ts.
- `src/sound.ts` trộn nhạc và tiếng động bằng Web Audio. Ba vòng nhạc gốc từ Sound nằm trong `public` gồm `lanterns.wav`, `siege.wav` và `tempest.wav`. Game dùng lại `blast.wav`, `gate.wav`, `sea.wav` và `boss.wav`. `src/foley.ts` tạo 17 tiếng động ngắn, gồm tiếng nỏ và tiếng cung riêng. Game giữ tệp nỏ cũ trong thư mục tài nguyên nhưng không tải khi chơi.
- src/balance.json bổ sung thời gian theo giây, khoảng cách theo đơn vị cảnh, tỉ lệ máu đổi pha 0–1, hệ số sát thương, số mục tiêu và quân đổ bộ, thưởng và chi phí. Chỉ số gốc lấy từ tran-ma-quan-spec/specs.
- Hiệu ứng chiến đấu nằm trong src/magic.ts, src/pyro.ts và src/atmosphere.ts. src/post.ts xử lý độ sâu, quầng sáng và biến dạng cục bộ. Chế độ **Giảm hiệu ứng** giữ thông tin sát thương và trạng thái đóng băng.
- Tranh nền và logo nằm trong assets/p6. Bản chạy dùng hai tệp WebP trong public. Vite cảnh báo gói JS trên 500 kB trước gzip.
