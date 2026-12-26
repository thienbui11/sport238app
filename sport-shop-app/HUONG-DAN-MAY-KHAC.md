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

Nếu máy đó **cùng Wi-Fi** với máy chính thì nhanh hơn: mở trang quản trị (địa chỉ ở tab Cài đặt của máy chính) → tab **Cập nhật web** → **Tải file Sapo lên**.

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

## D. Chuyển máy chính sang máy khác

**Máy chính** là máy chạy trang quản trị và đưa web lên mạng. Chỉ được có **một** máy chính: hai máy cùng đưa lên thì máy sau ghi đè máy trước. Máy chính cần bật thì người khác mới vào được trang quản trị và web mới tự cập nhật.

**Bước 1 – Máy cũ** (khoảng 5 phút)

1. Mở PowerShell trong thư mục `sport238app`, gõ `git pull` để lấy bản mới.
2. Mở thư mục `sport-shop-app`, bấm đúp **`dong-goi-chuyen-may.bat`** → gõ `c` rồi Enter.
3. Ngoài màn hình có tệp `SPORT238-chuyen-may-….zip` (hàng, ảnh, mô tả, bản sao lưu, cài đặt). Chép vào USB. Tệp có mật khẩu: **không** gửi qua Zalo, email hay bỏ vào thư mục Drive chung.
4. **Khởi động lại máy cũ.** Từ lúc này máy cũ không đưa web lên nữa; đừng sửa hàng ở máy cũ.

**Bước 2 – Máy mới** (khoảng 15 phút, Windows)

1. Mở PowerShell, cài công cụ (máy có sẵn thì bỏ qua): `winget install Git.Git`, `winget install OpenJS.NodeJS.LTS`, `winget install Python.Python.3.13`. Xong thì đóng rồi mở lại PowerShell.
2. Tải mã: `git clone -b dev https://github.com/thienbui11/sport238app.git` (đã có thư mục này thì vào đó gõ `git pull`).
3. Chép tệp `.zip` ra màn hình, mở thư mục `sport238app\sport-shop-app`, **kéo tệp `.zip` thả vào `cai-dat-may-chinh.bat`**. Chờ đến khi hiện "XONG. Máy này là máy chính", đọc các dòng nhắc bên dưới.
4. Nếu có dòng nhắc Cloudflare: gõ `npx.cmd wrangler login` trong PowerShell, trình duyệt mở ra thì đăng nhập và bấm cho phép (một lần).
5. Bấm đúp biểu tượng **"SPORT 238 - Quan tri"**, đăng nhập bằng mật khẩu cũ. Kiểm tra số sản phẩm và ảnh, rồi bấm **Cập nhật web** và mở https://sport238.pages.dev xem lại.
6. Xóa tệp `.zip` ở cả USB và hai máy.

**Bước 3 – Máy cũ, sau khi máy mới chạy tốt**

- Trong `sport-shop-app`, gõ `powershell -ExecutionPolicy Bypass -File cai-dat-tu-chay.ps1 -Go` để máy cũ không tự mở trang quản trị nữa.
- Muốn vào trang quản trị từ máy cũ hoặc điện thoại (cùng Wi-Fi): dùng địa chỉ mới ở tab **Cài đặt** của máy mới. Windows ở máy mới hỏi về Node.js thì chọn **Cho phép** (mạng riêng).

**Đổi ý, muốn máy cũ làm máy chính lại:** ở máy cũ, trong `sport-shop-app`, gõ `py tools\chuyen_may.py bat-lai` rồi khởi động lại; nhớ tắt trang quản trị ở máy kia.

Nguồn (24/12/2026): [Google – Stream and mirror files](https://support.google.com/drive/answer/13401938?hl=en), [Google – Customize Drive for desktop](https://support.google.com/drive/answer/13470231).
