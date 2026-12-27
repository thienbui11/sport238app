# Thư mục Google Drive chung: máy khác nhập hàng, thêm ảnh

Chủ shop duyệt 24/12/2026. Mục đích: người ở máy khác (trong shop hay ở nơi khác) cập nhật hàng và thêm ảnh mà không cần vào trang quản trị.

## Các cách đã cân nhắc
- **Thư mục Google Drive chung (đã chọn):** miễn phí, không đưa trang quản trị ra mạng, dùng lại phần theo dõi file Sapo đã có.
- Cloudflare Tunnel + Access: phải mua tên miền, trang quản trị nằm trên mạng.
- Chỉ dùng cùng Wi-Fi: không dùng được khi ở nơi khác.

## Cách hoạt động
- "File Sapo": không thêm mã, chỉ trỏ `TAI_VE` (kèm `MAU_FILE=*.xlsx`) sang thư mục Drive.
- "Ảnh sản phẩm": biến mới `THU_MUC_ANH` (để trống = tắt). Máy chủ quản trị xem thư mục (kể cả thư mục con) mỗi 30 giây; nội dung giữ nguyên qua 2 lần xem thì chạy `tools/nap_anh_thu_muc.py`.
- Tên theo SKU như công cụ nạp ảnh có sẵn: đúng sản phẩm, đúng màu, đổi WebP. Ảnh cũ trên web giữ nguyên, tệp trong thư mục không bị sửa, xóa hay chuyển.
- Mỗi tệp chỉ tự nạp **một lần** vào một sản phẩm/màu: ảnh đã bỏ trong trang quản trị thì không tự quay lại.
- "Quay lại dữ liệu cũ" làm mất ảnh nạp sau bản sao lưu → ảnh đó được nạp lại.
- Nhập file Sapo xong thì xem lại ảnh (ảnh của mã mới có thể đến trước mã).
- Không đọc được tệp (Drive chưa tải xong, mất mạng) hay công cụ lỗi → tự thử lại sau 10 phút.
- Tab "Nạp ảnh": thư mục đang theo dõi, công tắc bật/tắt, kết quả lần cuối, tệp sai tên, tệp lỗi.
- Kết quả lưu ở `data/anh-thu-muc.json`: `luc, moi, tong, saiTen[], loi[[tệp, lý do]], thuLai, daNap{"khóa ảnh|sha256": url}, tep{đường dẫn: [cỡ, giờ sửa, sha256]}`.

## Không làm
Không tự đổi tên, không xóa ảnh trên web khi xóa tệp trong Drive, không tự thay ảnh cũ.

## Các bước
1. `tools/nap_anh_thu_muc.py` + `tests/py/test_anh_thu_muc.py`.
2. `src/tudong.js`, `src/server.js`: theo dõi, công tắc `anh`, khôi phục.
3. Trang quản trị (hai bản giống hệt) + `tests/test_admin.py`.
4. Hướng dẫn `sport-shop-app/HUONG-DAN-MAY-KHAC.md`, CLAUDE.md, PROGRESS.md; chạy toàn bộ kiểm thử.

Lưu ý: không sửa `.env.example` (bản trên máy shop đang sửa dở, kéo mã về sẽ bị chặn).
