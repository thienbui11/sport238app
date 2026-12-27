# Hướng dẫn nhanh – cập nhật web SPORT 238

Web của shop: **https://sport238.pages.dev**
Mọi việc làm trên **trang quản trị**: bấm đúp biểu tượng **"SPORT 238 - Quan tri"** trên màn hình → nhập mật khẩu (hỏi chủ shop).
Trang quản trị tự chạy khi bật máy. Máy cần có mạng để web lên được.

---

## 1. Giá, tồn kho, hàng mới (sửa trong Sapo)

1. Trong **Sapo** → **Sản phẩm** → **Xuất file** → chọn **Tất cả sản phẩm** → tải về.
2. Mở thư mục **Tải về**, **kéo file vừa tải thả vào thư mục "SPORT 238 - File Sapo"** ngoài màn hình.
   (Hoặc khi trình duyệt hỏi nơi lưu, chọn thẳng thư mục đó.)
3. **Xong.** Khoảng 1–3 phút sau web tự cập nhật.
   (Muốn nhanh: mở trang quản trị, bấm nút đỏ **"Cập nhật web"** ở trên cùng.)

**Cách khác, dùng được từ máy khác hoặc điện thoại cùng Wi-Fi:** mở trang quản trị → tab **Cập nhật web** → **Tải file Sapo lên** → chọn file vừa xuất. Web tự kiểm tra, sao lưu, nhập rồi cập nhật.

Thư mục "SPORT 238 - File Sapo" chỉ dành cho file Excel xuất từ Sapo: đổi tên file cũng được, không cần xóa file cũ (web lấy file bỏ vào gần nhất).

Thanh trên cùng trang quản trị luôn cho biết: **"Web đã cập nhật lúc 10:32 hôm nay"** (chấm xanh) hay có trục trặc (chấm vàng/đỏ).

## 2. Tên, mô tả, ảnh, ẩn/hiện, nổi bật (sửa trong trang quản trị)

1. Tab **Sản phẩm** → bấm vào tên sản phẩm → sửa → **Lưu**.
   Sửa nhiều món một lúc: đánh dấu ô vuông bên trái → chọn việc ở thanh hiện ra.
2. **Xong.** Sau 2 phút không sửa gì nữa, web tự cập nhật. (Muốn ngay: bấm **"Đưa lên ngay"**.)

## 3a. Chụp ảnh từng món bằng điện thoại

Mở trang quản trị trên điện thoại (tab **Cài đặt** có mã QR) → tab **Nạp ảnh** → **Bắt đầu chụp**. Trang hiện từng món chưa có ảnh (hàng tồn nhiều trước), ghi rõ mã, màu, size để tìm trên kệ → bấm **Chụp ảnh** → **Món tiếp theo**. Ảnh tự vào đúng sản phẩm, đúng màu; web tự cập nhật sau 2 phút.

## 3. Thêm ảnh hàng loạt

1. Đặt tên ảnh theo **mã SKU**: `PVN3939.jpg` là ảnh chính, `PVN3939-1.jpg`, `PVN3939-2.jpg`… là ảnh phụ.
2. Tab **Nạp ảnh** → **kéo thả cả thư mục ảnh** vào ô (hoặc bấm "Chọn cả thư mục…") → xem trước → bấm **"Nạp … ảnh"**.
3. Trang báo đã nạp bao nhiêu ảnh, tệp nào sai tên, sản phẩm nào còn thiếu ảnh. Web tự cập nhật sau 2 phút.

## 3b. Nhập hàng, thêm ảnh từ máy khác

Dùng thư mục Google Drive chung: người ở máy khác bỏ file Sapo và ảnh vào đó, máy shop tự nhập. Cài một lần theo `HUONG-DAN-MAY-KHAC.md`. Tệp ảnh sai tên hiện ở tab **Nạp ảnh**, thẻ "Ảnh từ thư mục chung".

## 4. Sửa bằng điện thoại (khi ở shop)

Tab **Cài đặt** → mục **"Mở trang quản trị bằng điện thoại"** → dùng điện thoại (cùng Wi-Fi của shop) quét mã QR → đăng nhập → sửa, chụp ảnh tải lên luôn.

## 5. Lỡ cập nhật nhầm

Tab **Cập nhật web** → mục **"Quay lại dữ liệu cũ"** → bấm **"Quay lại"** ở lần muốn quay về → đồng ý. Web tự cập nhật sau 2 phút.

---

## Khi thanh trên cùng báo vàng/đỏ

Mở tab **Cập nhật web** để xem lý do:

| Báo | Làm gì |
|---|---|
| "Đã dừng … số sản phẩm giảm mạnh" | Trong Sapo có thể đang lọc theo loại/kho. Bỏ lọc, xuất lại. Chắc chắn file đúng thì bấm **"Vẫn nhập file này"** |
| "FILE KHÔNG DÙNG ĐƯỢC" | Xuất lại file trong Sapo (chọn **Tất cả sản phẩm**) |
| "Bị lỗi" / "Đưa lên … thất bại" | Kiểm tra mạng, bấm **"Cập nhật web"** lại. Vẫn lỗi thì chụp màn hình gửi người phụ trách |
| "WEB CHÍNH CHƯA ĐỔI" | Máy đã chạy xong lệnh đưa lên nhưng web vẫn là bản cũ (sai nhánh, sai dự án hoặc sai tài khoản Cloudflare). Chụp màn hình gửi người phụ trách |

- Giá và tồn kho **chỉ sửa trong Sapo**.
- Tắt/bật tự động: tab **Cập nhật web** → hai ô "Tự cập nhật khi có file Sapo mới", "Sửa xong tự đưa lên web".
- **Không xóa** thư mục `data` và tệp `.env`; không đưa mật khẩu cho người ngoài.
- Các tệp `.bat` cũ (`cap-nhat-web.bat`, `nap-anh.bat`, `khoi-phuc.bat`, `chay-quan-tri.bat`) vẫn dùng được nếu cần.
