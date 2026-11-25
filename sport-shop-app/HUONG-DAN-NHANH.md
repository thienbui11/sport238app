# Hướng dẫn nhanh – cập nhật web SPORT 238

Web của shop: **https://sport238.pages.dev**
Mọi tệp bấm đúp nằm trong thư mục **`sport-shop-app`**. Máy cần có mạng khi cập nhật.

---

## 1. Có hàng mới, đổi giá, đổi tồn kho trong Sapo → cập nhật web

1. Mở **Sapo** → **Sản phẩm** → bấm **Xuất file** → chọn **Tất cả sản phẩm** → tải về.
   (File tự vào thư mục **Tải về**, không cần đổi tên, không cần chép đi đâu.)
2. Bấm đúp **`cap-nhat-web.bat`**.
3. Chờ cửa sổ đen chạy xong (1–3 phút). **Không tắt cửa sổ giữa chừng.**
4. Thấy dòng **"Đưa lên hosting thành công"** là xong. Một trang báo cáo tự mở, cho biết món nào mới, đổi giá, vừa hết hàng.
5. Mở web trên điện thoại kiểm tra (nếu chưa thấy thay đổi, đợi 1 phút rồi tải lại trang).

**Nếu cửa sổ báo:**

| Thông báo | Làm gì |
|---|---|
| "FILE KHÔNG DÙNG ĐƯỢC" | Xuất lại file trong Sapo (chọn **Tất cả sản phẩm**), bấm lại `cap-nhat-web.bat` |
| "DỪNG, CHƯA NHẬP: … giảm mạnh" | Trong Sapo có thể đang lọc theo loại/kho. Bỏ lọc, xuất lại. Nếu chắc chắn file đúng: gõ **c** rồi Enter |
| "KHÔNG ĐĂNG NHẬP ĐƯỢC" | Đóng hết các cửa sổ đen đang mở, bấm lại `cap-nhat-web.bat` |
| "Đưa lên hosting THẤT BẠI" | Kiểm tra mạng, bấm lại. Vẫn lỗi thì chụp màn hình gửi người phụ trách |

---

## 2. Sửa tên, mô tả, thêm ảnh, ẩn sản phẩm (trang quản trị)

1. Bấm đúp **`chay-quan-tri.bat`** → trình duyệt tự mở trang quản trị.
   (Nếu không tự mở: gõ **localhost:3000/admin** vào trình duyệt.)
2. Nhập **mật khẩu quản trị** (hỏi chủ shop) → **Đăng nhập**.
3. Bấm vào tên sản phẩm để sửa: tên hiển thị, mô tả, danh mục, ảnh, ẩn/hiện, nổi bật → bấm **Lưu**.
   Sửa nhiều món một lúc: đánh dấu ô vuông bên trái → chọn việc ở thanh hiện ra.
4. **Quan trọng:** sửa xong, web trên mạng **chưa đổi**. Phải bấm **`cap-nhat-web.bat`** thì mới lên web.
   (Không cần xuất file Sapo mới; nút này tự đưa phần vừa sửa lên.)
5. Xong việc thì đóng cửa sổ đen của trang quản trị.

**Thêm ảnh hàng loạt:** đặt tên ảnh theo mã SKU (vd `PVN3939.jpg`, `PVN3939-1.jpg`), để chung một thư mục, **kéo thả thư mục đó vào `nap-anh.bat`** → xong bấm **`cap-nhat-web.bat`**.

---

## 3. Những điều cần nhớ

- **Sửa trong Sapo** (giá, tồn kho, hàng mới) → Xuất file → `cap-nhat-web.bat`.
- **Sửa trên trang quản trị** (tên hiển thị, mô tả, ảnh, ẩn) → Lưu → `cap-nhat-web.bat`.
- Giá và tồn kho **không sửa được** trong trang quản trị, phải sửa trong Sapo.
- Lỡ cập nhật nhầm: đóng trang quản trị → bấm **`khoi-phuc.bat`** → chọn lần muốn quay lại → gõ **c**. Rồi bấm `cap-nhat-web.bat`.
- **Không xóa** thư mục `data` và tệp `.env`, không đưa mật khẩu cho người ngoài.
- Xem thử web trên máy trước khi đưa lên (không bắt buộc): **`xem-web.bat`**.
