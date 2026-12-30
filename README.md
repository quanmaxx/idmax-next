# IDMAX 2027 • Final

Bộ mã đầy đủ cho website IDMAX và trang quản trị cùng tên miền. Đưa toàn bộ nội dung sau khi giải nén vào **một kho GitHub riêng tư**. Giữ các tệp cấu hình ở cấp ngoài cùng, ngang hàng với hai thư mục dưới đây.

| Thành phần | Chức năng |
|---|---|
| `web/` | Trang khách xem, bộ dữ liệu gốc, ảnh, video, font chữ và hiệu ứng |
| `cms/` | Giao diện quản trị, xác thực, API và mã xử lý yêu cầu |
| `build.mjs`, `package.json`, `wrangler.jsonc` | Ghép và triển khai cả hai phần thành một ứng dụng |
| `dev.mjs`, `local.mjs`, `test.mjs` | Chạy thử và kiểm tra bằng Node.js |
| `HUONG-DAN.md` | Quản trị, sao lưu, đồng bộ tùy chọn và hướng dẫn triển khai bằng dòng lệnh |

## Từ GitHub đến website chính thức

1. Dùng GitHub Desktop hoặc Git để đưa các tệp đã giải nén lên nhánh `main`. Không đưa tệp ZIP lên thay mã nguồn. Không bật GitHub Pages cho kho này.
2. Trong Cloudflare, tạo một bucket R2 riêng tư tên `idmax-private` cho website này. Nếu dùng tên khác, sửa `bucket_name` trong `wrangler.jsonc`. Giữ tên liên kết `BUCKET`.
3. Trong Workers & Pages, tạo Worker kết nối kho GitHub ở trên. Tên Worker phải khớp `idmax-portfolio` trong cấu hình. Chọn thư mục gốc của kho, Node.js 22 trở lên, lệnh kiểm tra và tạo bản chạy `npm test && npm run build`, lệnh triển khai `npx wrangler deploy`. Dùng địa chỉ thử của Worker trước khi gắn tên miền.
4. Đặt OWNER_EMAIL thành email quản trị chính. Thêm biến bí mật `SETUP_KEY` trong cấu hình Worker. Dùng một chuỗi ngẫu nhiên riêng ít nhất 24 ký tự. Lưu và triển khai lại. Không ghi chuỗi này vào GitHub.
5. Mở đường dẫn `/admin` của Worker. Nhập địa chỉ đã đặt cho `OWNER_EMAIL`, mã thiết lập và mật khẩu quản trị mới từ 12 ký tự. Sau khi tạo tài khoản, xóa biến bí mật `SETUP_KEY` và triển khai lại. Đăng xuất rồi đăng nhập lại để kiểm tra.
6. Kiểm tra trang công khai, đường dẫn Facebook, 7 trang News, video About và việc lưu một bản nháp. Sao lưu website hiện tại trước khi chuyển tên miền. Gắn `idmax.vn` và `www.idmax.vn` vào Worker khi đã kiểm tra xong. Giữ nguyên cấu hình email và các tên miền phụ của landing page.

Sau khi đưa lên tên miền chính, quản trị tại **https://idmax.vn/admin**. Tài khoản và nội dung phát sinh trên bản thử riêng tư tách biệt với hệ thống chính thức. Định kỳ sao lưu R2. Không công khai bucket.

## Chạy thử trên máy

Dùng Node.js 22 trở lên tại thư mục chứa `package.json`.

```sh
npm test
npm run build
npm start
```

Mở http://127.0.0.1:4173/ và http://127.0.0.1:4173/admin. Mã thiết lập cục bộ chỉ hiện trong cửa sổ lệnh khi chưa có tài khoản. Không mở tệp HTML trực tiếp.

## Tài liệu triển khai

- [Cloudflare Workers kết nối GitHub](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/)
- [Cloudflare R2 và Workers](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/)
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
Khi chạy thử cục bộ, dùng owner@example.org hoặc đặt biến OWNER_EMAIL trước khi chạy npm start. Trên Worker chính thức, khai báo OWNER_EMAIL và SETUP_KEY trước khi khởi tạo.
