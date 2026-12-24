# Máy khác nhập hàng, thêm ảnh qua Google Drive

Người ở máy khác chỉ cần **bỏ file vào thư mục Google Drive chung**. Máy shop tự nhập hàng, tự đưa ảnh vào đúng sản phẩm rồi cập nhật web. Họ không cần vào trang quản trị, không cần mật khẩu của shop.

Điều kiện: **máy shop đang bật, có mạng, Google Drive đang mở**. Máy shop tắt thì file nằm chờ, bật máy lên là chạy tiếp.

## A. Cài một lần trên máy shop

1. Vào **drive.google.com** bằng tài khoản Google **của shop**, tạo thư mục `SPORT 238`, bên trong tạo hai thư mục **mới, để trống**: `File Sapo` và `Ảnh sản phẩm`.
2. Bấm chuột phải thư mục `SPORT 238` → **Chia sẻ** → nhập Gmail của người nhập hàng → quyền **Người chỉnh sửa**. Chỉ thêm từng người; **không** bật "Bất kỳ ai có đường liên kết", vì file Sapo có thể chứa giá nhập.
3. Cài **Google Drive cho máy tính** (google.com/drive/download), đăng nhập tài khoản của shop.
4. Trong Google Drive cho máy tính: biểu tượng bánh răng → **Tùy chọn** → phần Drive của tôi → chọn **Đồng bộ hóa bằng cách sao chép (Mirror files)**. Tệp có sẵn trên ổ cứng nên ổn định hơn kiểu "truyền trực tuyến" (Stream files).
5. Mở thư mục `SPORT 238` trên máy, vào từng thư mục con, bấm vào thanh địa chỉ và sao chép đường dẫn.
6. Mở tệp `sport-shop-app\.env` bằng Notepad, sửa hoặc thêm ba dòng (thay bằng đường dẫn vừa sao chép, không cần dấu ngoặc kép):

   ```
   TAI_VE=C:\Users\Admin\My Drive\SPORT 238\File Sapo
   MAU_FILE=*.xlsx
   THU_MUC_ANH=C:\Users\Admin\My Drive\SPORT 238\Ảnh sản phẩm
   ```

   Mỗi tên chỉ được có **một dòng**: đã có dòng `TAI_VE=` thì sửa dòng đó, đừng thêm dòng thứ hai. Khi lưu, chọn mã hóa **UTF-8**. Từ lúc này file Sapo lấy từ thư mục Drive, **không lấy từ thư mục cũ ngoài màn hình nữa**.
7. Khởi động lại máy. Mở trang quản trị:
   - tab **Cập nhật web**: dòng "Thư mục file Sapo đang theo dõi" là thư mục Drive;
   - tab **Nạp ảnh**: thẻ **"Ảnh từ thư mục chung"** hiện đúng thư mục, ô "Tự nạp ảnh mới" đã đánh dấu.

## B. Người ở máy khác làm gì

Mở drive.google.com → **Được chia sẻ với tôi** → `SPORT 238`.

**Cập nhật giá, tồn kho:** Sapo → Sản phẩm → **Xuất file** → **Tất cả sản phẩm** → kéo file Excel vào `File Sapo`.

**Thêm ảnh:** đặt tên ảnh theo **mã SKU** rồi kéo vào `Ảnh sản phẩm` (chia thư mục con cũng được).
- `PVN3939.jpg` là ảnh chính; `PVN3939-1.jpg`, `PVN3939-2.jpg` là ảnh phụ. Nên bỏ ảnh chính vào cùng lúc hoặc trước ảnh phụ.
- Mã là của từng phiên bản, nên ảnh tự vào đúng màu.
- Nhận JPG, PNG, WEBP. iPhone hay lưu ảnh HEIC: vào Cài đặt → Camera → Định dạng → **Tương thích nhất**.

Web thường đổi sau vài phút. Muốn chắc chắn, mở https://sport238.pages.dev xem lại món vừa thêm.

## C. Cần biết

- Ảnh cũ trên web được **giữ nguyên**, ảnh mới thêm vào sau. Muốn thay hẳn: bỏ ảnh cũ trong trang quản trị.
- Xóa tệp trong Drive **không** xóa ảnh trên web.
- Ảnh đã bỏ trong trang quản trị sẽ không tự quay lại.
- Tệp **sai tên** không được nạp; tab **Nạp ảnh** liệt kê các tệp đó. Đổi tên ngay trong thư mục là tự nạp lại.
- File Sapo làm số sản phẩm giảm mạnh thì web **tự dừng, chưa nhập**, chờ người ở máy shop xem tab Cập nhật web.
- Báo "Không thấy thư mục này trên máy shop": mở lại Google Drive, kiểm tra đăng nhập và tên thư mục.
- Người nghỉ việc: vào Chia sẻ của thư mục `SPORT 238`, gỡ Gmail của họ.

## D. Cài thêm trang quản trị trên một máy khác

Dữ liệu (ảnh, mô tả, giá) nằm **riêng trên từng máy**, hai máy không tự đồng bộ. Vì vậy chỉ **một máy chính** được đưa web lên mạng.

**Nếu máy kia cùng Wi-Fi với máy chính thì không cần cài:** mở địa chỉ ở máy chính, tab Cài đặt → "Mở trang quản trị bằng điện thoại" (dạng `http://192.168.x.x:3000/admin`). Hai máy khi đó dùng chung một dữ liệu.

Muốn cài riêng (Windows, mở PowerShell):

1. Cài công cụ, xong thì đóng và mở lại PowerShell: `winget install Git.Git`, `winget install OpenJS.NodeJS.LTS`, `winget install Python.Python.3.13`.
2. Tải mã: `git clone -b dev https://github.com/thienbui11/sport238app.git`, rồi `cd sport238app\sport-shop-app`.
3. `pip install pandas openpyxl pillow segno`
4. `Copy-Item .env.example .env`, rồi `notepad .env`: đặt `ADMIN_PASSWORD` mới, thêm dòng `TU_DONG=0`, **để trống `DEPLOY_CMD=`** (máy phụ không đưa web lên, không ghi đè máy chính).
5. `powershell -ExecutionPolicy Bypass -File cai-dat-tu-chay.ps1`, rồi bấm đúp biểu tượng "SPORT 238 - Quan tri" trên màn hình.

Lần đầu chỉ có 175 sản phẩm mẫu. Muốn có dữ liệu thật: tắt trang quản trị ở **cả hai** máy, chép thư mục `sport-shop-app\data` của máy chính đè lên máy này.

**Chuyển hẳn sang máy mới làm máy chính:** chép thêm tệp `.env`, sửa lại các đường dẫn `TAI_VE`, `THU_MUC_ANH`, bỏ dòng `TU_DONG=0`; trên máy cũ chạy `.\cai-dat-tu-chay.ps1 -Go` để không tự chạy nữa.

Nguồn (24/12/2026): [Google – Stream and mirror files](https://support.google.com/drive/answer/13401938?hl=en), [Google – Customize Drive for desktop](https://support.google.com/drive/answer/13470231).
