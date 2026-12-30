# IDMAX 2027 • Work, About, News, Contact

## Biên tập

1. Chọn Dự án, Bài viết hoặc Logo khách hàng. Tìm theo tên để sửa hoặc bấm Thêm.
2. Tải JPG, PNG hoặc WebP. Hệ thống chuyển ảnh sang WebP, giới hạn cạnh dài 2.200 px và dung lượng sau chuyển đổi 4,8 MB. Chọn ảnh bìa gần 7:5 cho Work, 8:5 cho News, giữ chủ thể ở giữa. Ảnh trong bài hiển thị đủ khung.
3. Dùng một dòng trống để tách đoạn. Chèn tiêu đề phụ bằng ## rồi dấu cách. Có thể thêm khối ảnh, video YouTube hoặc Vimeo và chữ. Kéo ảnh hoặc dùng Lên, Xuống.
4. Lưu nháp giữ nguyên bản đang hiển thị. Bấm Xem trước rồi Xuất bản khi đã duyệt. Đánh dấu Ẩn và xuất bản để gỡ khỏi danh sách. Không dùng chức năng Ẩn để lưu tài liệu bí mật.
5. Kéo thả hoặc dùng Lên, Xuống để đổi thứ tự. Thay đổi thứ tự có hiệu lực ngay. Khi kéo qua nhóm ghim, mục được chuyển vào nhóm tương ứng. Logo được tự xếp 4 cột trên màn hình lớn và 2 cột trên điện thoại, tự tạo hàng mới khi cần. Nên dùng logo nền trong suốt tỉ lệ 2:1.
6. About & Liên hệ cho phép đổi nội dung, điện thoại, QR và địa chỉ Zalo. Thêm URL mạng xã hội đầy đủ bắt đầu bằng https để hiện liên kết. Nút Zalo dùng đúng liên kết giải mã từ ảnh QR ban đầu.
7. Tài khoản chính có thể thêm biên tập viên bằng email và mật khẩu, đặt lại mật khẩu hoặc thu hồi quyền ngay. Biên tập viên có thể sửa và xuất bản toàn bộ nội dung. Không có chức năng tự đăng ký hoặc gửi mật khẩu qua email.
8. Lịch sử khôi phục toàn bộ nội dung đã xuất bản từ 20 lần gần nhất. Tài khoản, mật khẩu và bản nháp không bị thay đổi. Sao lưu riêng kho dữ liệu trước khi chuyển môi trường.

## Chạy bản độc lập

Cần Node.js 22 trở lên. Trong thư mục đã giải nén chạy `npm test` rồi `npm start`. Mở http://127.0.0.1:4173/admin và nhập mã khởi tạo in ở cửa sổ lệnh trong lần chạy đầu. Máy cá nhân dùng thư mục .local, không đưa thư mục này vào Git hoặc hosting. Chỉ dùng máy chủ thử cục bộ trên máy cá nhân. Không mở trực tiếp file HTML.

## Triển khai cho quản trị kỹ thuật

1. Tạo kho GitHub riêng cho website chính, tách khỏi các landing page. Đưa bộ mã nguồn vào kho, không đưa .local, .env, .dev.vars hoặc khóa truy cập vào Git.
2. Cần Cloudflare Workers với tài nguyên tĩnh và một bucket R2 riêng tư. Cấu hình có sẵn trong wrangler.jsonc. Tạo bucket idmax-private hoặc sửa tên tương ứng. Đăng nhập Wrangler bằng tài khoản quản lý hosting. Chạy `npm run build`, `npx wrangler deploy` trên địa chỉ thử của Worker. Không sử dụng GitHub Pages thuần cho máy chủ CMS.
3. Thiết lập secret SETUP_KEY bằng `npx wrangler secret put SETUP_KEY`. Chọn chuỗi ngẫu nhiên riêng ít nhất 24 ký tự. Vào /admin trên Worker, dùng mã này với email chủ sở hữu để tạo mật khẩu. Sau khi khởi tạo, gỡ mã bằng `npx wrangler secret delete SETUP_KEY`. Bản chạy độc lập không dùng đăng nhập ChatGPT. Nếu mất mật khẩu tài khoản chính, cần quản trị viên hạ tầng hỗ trợ.
4. CMS ghi nội dung, lịch sử, người dùng, phiên và ảnh mới vào R2. Thiết lập sao lưu riêng cho bucket, giữ riêng tư. Để sao chép nội dung công khai sang GitHub, thiết lập GITHUB_REPO dạng chu-kho/ten-kho và secret GITHUB_TOKEN có quyền ghi Contents giới hạn ở kho này. Tệp idmax/published.json được cập nhật khi xuất bản. Bản sao này chỉ chứa nội dung và đường dẫn, không kèm ảnh mới, tài khoản hay bản nháp. Chưa cấu hình biến thì CMS vẫn xuất bản trực tiếp từ R2.
5. Kiểm tra Work, News, About, Contact, tạo tài khoản, tải ảnh, xuất bản và khôi phục trên Worker thử. Chỉ chuyển tên miền idmax.vn sau khi sao lưu bản hiện tại và kiểm tra DNS. Giữ nguyên các tên miền con, cấu hình email và landing page đang hoạt động.

Mã nguồn chứa 12 dự án, 32 bài và 12 logo ban đầu. Các thay đổi thực hiện sau khi tải bộ mã nằm trong kho dữ liệu của từng môi trường.

## Sử dụng bản Final 2027

- Dùng ⋯ ở cuối mỗi dòng để chỉnh sửa, nhân bản, đưa lên đầu hoặc xóa. Các nút lên xuống đổi thứ tự trên toàn danh sách. Xuất bản mục mới trước khi sắp xếp.
- Mỗi trang News hiển thị tối đa 5 bài. Bộ dữ liệu ban đầu có 32 bài. 16 bài bổ sung nằm ở vị trí 17 đến 32 để giữ nguyên các bài đầu trang.
- Nút biểu tượng phát hoặc dừng trong About và chân trang lưu lựa chọn trên trình duyệt hiện tại. Mở /about?motion=on để chủ động bật lại.
- Mỗi bản triển khai có kho nội dung riêng. Tài khoản, bản nháp và ảnh tải riêng lên bản thử không nằm trong bộ mã nguồn. Khi đã có dữ liệu trong R2, chỉnh sửa bằng CMS. Cập nhật bộ mã không ghi đè toàn bộ kho.
