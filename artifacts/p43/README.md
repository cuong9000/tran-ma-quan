# P43 · Tiếng Việt và tiếng Anh

Chọn **VI** hoặc **EN** ở góc trên bên phải trang chủ. Game dùng tiếng Việt khi trình duyệt chưa lưu lựa chọn. Để đổi lại, hãy về trang chủ. Các màn khác không có nút hoặc phím tắt đổi ngôn ngữ.

| Giao diện | Máy tính | Cảm ứng giả lập |
| --- | --- | --- |
| Trước thay đổi | [Ảnh gốc](desktop-before.png) | [Ảnh gốc](mobile-before.png) |
| Trang chủ | [VI](desktop-home-vi.jpg) · [EN](desktop-home-en.jpg) | [Ngang](mobile-home-en.jpg) · [Dọc](mobile-home-portrait.jpg) |
| Thiết lập | [Máy tính](desktop-settings.jpg) | [Ngang](mobile-settings.jpg) · [Dọc](mobile-settings-portrait.jpg) |
| Trong trận | [Chiến đấu](desktop-combat.jpg) · [Tạm dừng](desktop-pause.jpg) | [Chiến đấu](mobile-combat.jpg) · [Tạm dừng](mobile-pause.jpg) |
| Thần thú và nâng cấp | [Chỉ huy](desktop-inspect-dragon.jpg) · [Thẻ](desktop-mountain-camp.jpg) | [Chỉ huy](mobile-inspect-dragon.jpg) · [Thẻ](mobile-mountain-camp.jpg) |
| Kết quả | [Thắng](desktop-victory.jpg) · [Thua](desktop-defeat.jpg) | [Thắng](mobile-victory.jpg) · [Thua](mobile-defeat.jpg) |

## Cách hoạt động

- Trình duyệt lưu riêng khóa `tmqLanguage`. Khi bộ nhớ bị chặn, lựa chọn chỉ có hiệu lực trong phiên hiện tại. Bản VI có dòng DEMONHOLD dưới logo Trấn Ma Quan. Bản EN có dòng TRẤN MA QUAN dưới [logo Demonhold](../../public/title-en.webp) do ImageGen tạo theo logo gốc. [Ảnh nguồn](../../assets/p43/demonhold.png) · [Lệnh tạo ảnh](../../assets/p43/prompt.md)
- `src/locales/` chứa tên dùng chung, câu trong menu và thông báo chiến đấu. Khi thêm nội dung, thêm bản dịch tương ứng. Dùng `{0}`, `{1}` cho giá trị thay đổi trong câu.
- Game giữ nguyên tên và dữ liệu gốc khi mô phỏng. Phần hiển thị chuyển văn bản, chú thích và nhãn hỗ trợ tiếp cận sang tiếng Anh. Nút chọn ngôn ngữ chỉ được tạo trong hàm dựng trang chủ.

## Kiểm tra

- 695 kiểm thử trong 74 tệp, gồm kiểm tra từ điển, lưu lựa chọn, 5 vùng, 3 độ khó, nâng vũ khí, thẻ, xây dựng và huấn luyện.
- [Chrome với máy chủ phát triển](qa.json) kiểm tra thêm trận trùm và trại của 5 vùng, kết quả thắng và thua. [Chrome với bản dựng cục bộ](release.json) kiểm tra luồng người chơi, đổi qua lại, tải lại trang, điều khiển chuột, bàn phím và cảm ứng giả lập.
- Mỗi lần kiểm tra ghi ngôn ngữ, tiêu đề, số nút VI/EN đang hiển thị, nút đang chọn và một đoạn văn bản. Phép dò dấu tiếng Việt trong nội dung và nhãn tiếng Anh giúp phát hiện phần bỏ sót. Phép dò này không đánh giá chất lượng diễn đạt hoặc chữ trong ảnh.
- Kích thước kiểm tra gồm 1440 × 810, 844 × 390 và riêng trang chủ cùng thiết lập ở 390 × 844. Chưa kiểm tra điện thoại thật hoặc triển khai lên hosting.

Để chạy lại, mở máy chủ Vite tại cổng 5173 rồi chạy `node p43-qa.mjs`. Sau `npm.cmd run build`, chạy `node ops/check-release.mjs` và `node p43-qa.mjs --release` để kiểm tra bản dựng cục bộ.
