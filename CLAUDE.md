# SPORT 238 – web bán đồ thể thao (hướng dẫn cho Claude Code)

Đọc kỹ file này trước khi sửa. Người dùng là chủ shop, không phải lập trình viên: trả lời bằng tiếng Việt, giải thích ngắn gọn, và **tự chạy kiểm thử, sửa lỗi rồi mới báo kết quả**.

## Quy tắc kinh doanh (không được phá)
- Cửa hàng: **SPORT 238 – KCN An Hiệp**, 238 ấp Thuận Điền, xã Phú Túc, tỉnh Vĩnh Long (Ngã 3 KCN An Hiệp). Zalo 0962374770. Facebook `facebook.com/Sport238` (Messenger `m.me/Sport238`). Tên Facebook có thể nhập cả đường dẫn; luôn chuẩn hóa về tên trang.
- Web **chỉ hiển thị sản phẩm**. Khách chọn size/màu, thêm giỏ, **sao chép đơn** rồi nhắn shop qua Zalo/Messenger. Không thanh toán online.
- **Shop không giao hàng.** Không dùng chữ "ship", "giao hàng", "phí giao", "gửi hàng". **Không ghi các câu "giữ hàng cho bạn", "ghé shop nhận hàng", "ghé lấy"** (chủ shop yêu cầu 25/11/2026, thay quy tắc cũ "luôn ghi ghé shop nhận hàng"); vẫn hiện địa chỉ và giờ mở cửa ("Địa chỉ cửa hàng").
- Tin nhắn gửi shop (giỏ hàng, hỏi shop) **không ghi mã sản phẩm** (chủ shop yêu cầu 25/11/2026); có tên, size/màu, số lượng, giá. **Tin nhắn giỏ hàng chỉ có lời chào và các món** (thêm dòng lưu ý khi vượt tồn): không link ảnh, không dòng "Tổng", không câu "Shop xác nhận giúp mình nhé!" (chủ shop yêu cầu 25/12/2026); hỏi shop ở trang SP vẫn có link trang SP.
- **Giờ mở cửa: 8:00–21:00, tất cả các ngày trong tuần** (chủ shop xác nhận 24/11/2026). Sửa ở `CFG.hours` trong `storefront.template.html` và `HOURS` trong `sport-shop-next/frontend/lib/shop.ts`.
- **Không chặn cứng khi đặt vượt tồn kho** (chủ shop quyết định 24/11/2026): vẫn cho thêm vào giỏ, hiện cảnh báo "Số lượng vượt tồn kho trên web, shop sẽ kiểm tra lại khi chốt đơn", tin nhắn gửi shop có ghi chú. Biến thể tồn 0 thì vẫn không thêm được (ghi "Tạm hết hàng").
- Dữ liệu hàng lấy từ **Sapo POS** bằng file Excel (nút "Xuất file"), **không có API**. Tồn kho là ảnh chụp theo đợt (ghi "Tồn kho cập nhật ngày …", shop xác nhận khi chốt đơn).
- **Tuyệt đối không đưa giá nhập, giá vốn, giá buôn lên web.** Bộ đọc Excel chỉ đọc giá bán lẻ và tồn kho. Đừng thêm các cột khác vào API công khai.
- Shop còn bán đồ mẹ và bé trong cùng Sapo: các sản phẩm đó phải bị loại (xem `classify`).
- 9 danh mục, **theo thứ tự hiển thị** (chủ shop yêu cầu 24/11/2026: quần áo, giày trước Cờ cúp): Quần áo CLB/Đội tuyển · Quần áo không logo · Quần áo trẻ em · Giày bóng đá · **Giày thể thao** (giày vải, thể dục, thể thao không phải giày đá bóng; chủ shop duyệt 24/11/2026) · Cờ, Cúp, Huy Chương · Phụ kiện thể thao · Vớ/tất ống đồng · Cầu lông. Thứ tự sửa ở `CATEGORIES` (`lib/shop.ts`), `CATS` (bản HTML, trang quản trị).
- **Hàng hết:** áo CLB/Đội tuyển hết hàng **tạm ẩn** khỏi danh sách, tìm kiếm, sitemap (`listed` trong `lib/shop.ts`, `listed()` bản HTML; trang riêng vẫn mở được); danh mục khác hàng hết **xếp sau** hàng còn (chủ shop yêu cầu 25/11/2026).
- **Thứ tự sản phẩm mặc định: theo tên A–Z** (bảng chữ cái tiếng Việt, "CV" cạnh "CV Glac"; sản phẩm "nổi bật" vẫn lên đầu) ở cả hai bản giao diện và trang quản trị (chủ shop yêu cầu 25/11/2026).
- Khẩu hiệu (chủ shop đặt 24/11/2026): **"Áo bóng đá đẹp, chọn size vừa ý, đặt ngay tại Sport 238!"** (`SLOGAN` trong `lib/shop.ts`, tiêu đề lớn trang chủ cả hai bản).
- Gửi đơn: web **không thể tự dán** vào khung chat Zalo (Zalo không có link điền sẵn). **Messenger (25/12/2026):** điện thoại dùng `m.me/<trang>?text=` (`mText`, ứng dụng điền sẵn chữ); **máy tính mở `facebook.com/messages/t/<số trang>`** và khách dán (Ctrl+V), vì m.me chuyển sang messenger.com và bắt đăng nhập lại. Mọi nút Messenger đi qua `useMess` (`components/Mess.tsx`; bản HTML: `messUrl`), đừng viết thẳng link `m.me`; trên máy tính không ghi "điền sẵn"; điện thoại dùng nút Chia sẻ của máy (chữ + ảnh điền sẵn). Luôn sao chép đơn làm dự phòng. **Hình trong đơn (chủ shop yêu cầu 25/12/2026: hình thật, không link):** máy tính bấm "Sao chép" hoặc nút mở Zalo/Messenger là chép **cả tin nhắn lẫn hình** một lần (chủ shop yêu cầu 26/12/2026; `run` trong `CartDrawer.tsx`, một `ClipboardItem` có `text/plain` + `image/png`); khung chat tự quyết định lấy chữ, hình hay cả hai, nên hình (`lib/hinh-don.ts`) phải ghi đủ mọi món kèm giá, kể cả món chưa có ảnh, và vẫn giữ hai nút chép riêng "Chỉ sao chép chữ" (`#cpchu`), "Chỉ sao chép hình" (`#cphinh`). **Messenger trên máy tính chỉ lấy hình khi dán** (chủ shop thử 26/12/2026), web không ép được: lời hướng dẫn nói rõ hình đã đủ đơn, ai cần chữ thì chép riêng rồi dán thêm. Hình của lần chép cũ không được về muộn đè đơn mới (`lan`, chờ tối đa 4 giây; `test_pwa_anh`). Điện thoại gửi bằng nút Chia sẻ. Trình duyệt cấm đọc ảnh ở trang khác nên `export_next.py` (`tai_anh_ngoai`) tải ảnh dán bằng link về `data/uploads/ngoai-*.webp` lúc xuất web; không sửa dữ liệu trong trang quản trị, tải không được thì giữ link cũ (`tests/py/test_anh_ngoai.py`). Người dùng có thể chọn tay danh mục trong trang quản trị (không bị ghi đè khi nhập lại Excel).
- **Logo (chủ shop gửi 26/12/2026):** ảnh gốc `tai-lieu/logo-goc.webp`; mọi cỡ (đầu trang, chân trang, ảnh chia sẻ link, biểu tượng cài lên điện thoại, trang quản trị, tấm QR) tạo bằng `sport-shop-app/tools/lam_logo.py` rồi `build_storefront.py`, không sửa tay từng tệp. Thẻ trình duyệt 16–48 px chỉ dùng biểu tượng trong logo vì chữ không đọc được.
- **Lượt truy cập (chủ shop yêu cầu 26/12/2026):** hôm nay, tuần, tháng, năm ở góc dưới bên phải chân trang (`components/LuotXem.tsx`, bản Next.js). Đếm bằng `sport-shop-app/tools/cloudflare/_worker.js` trên Cloudflare Pages, chỉ chạy ở `/api/luot` (`_routes.json` do `export_next.py` ghi), số lưu ở kho D1 nối tên `LUOT` do chủ shop bật (`HUONG-DAN-DUA-LEN-MANG.md` mục 7a). Kho chỉ có ngày và số lượt, **không lưu gì về khách**; chưa bật hoặc lỗi thì ẩn, không được làm hỏng trang. Mở trên máy shop (localhost, địa chỉ số) thì không đếm. Kiểm thử: `tests/py/test_dem_luot.py`, `tests/test_luot.py`.
- Giao diện: tiếng Việt, màu theo logo (đỏ đô + xám đen), dùng được trên điện thoại, có chế độ tối, bàn phím và trình đọc màn hình dùng được.

## Cấu trúc
- `sport-shop-app/` – **trang quản trị + API** chạy trên máy shop (tự chạy ẩn khi bật máy: `chay-an.vbs`, biểu tượng màn hình `mo-quan-tri.vbs`, cài bằng `cai-dat-tu-chay.ps1`; nhật ký `data/may-chu.log`). `src/tudong.js` (Q1–Q3, Q5, Q7, chủ shop duyệt 26/11/2026): nút "Cập nhật web" chạy `tools/daily_update.py`, tự cập nhật khi có file Sapo mới trong thư mục theo dõi (máy shop: thư mục riêng ngoài màn hình `SPORT 238 - File Sapo`, `TAI_VE` + `MAU_FILE=*.xlsx` trong `.env`, chủ shop yêu cầu 26/11/2026 để tránh tải nhầm), sửa xong 2 phút tự đưa lên, lịch sử + quay lại bản sao lưu ngay khi đang chạy, địa chỉ mở bằng điện thoại cùng Wi-Fi. Tự động BẬT với dữ liệu thật (không đặt `DATA_DIR`), TẮT với dữ liệu thử (`TU_DONG=1/0` để ép) – máy chủ thử khi kiểm thử phải đặt `DATA_DIR`, `DEPLOY_CMD=` rỗng, `TAI_VE`, `INBOX`, `THU_MUC_XUAT`, `BAO_CAO`, `NHAT_KY` vào thư mục tạm (xem `tests/py/test_tu_dong.py`) để không đưa lên mạng thật.
- Trang quản trị (Q4): tab "Nạp ảnh" kéo thả thư mục ảnh tên theo SKU (chỉ dùng API có sẵn). Ảnh tải lên đặt tên theo nội dung (sha256) nên không trùng. Hướng dẫn người vận hành: `sport-shop-app/HUONG-DAN-NHANH.md`.
- Thư mục ảnh chung (chủ shop chọn cách Google Drive 24/12/2026): `THU_MUC_ANH` trong `.env` (trống = tắt) → `src/tudong.js` (`quetAnh`) chạy `tools/nap_anh_thu_muc.py`; kết quả `data/anh-thu-muc.json`, thẻ ở tab "Nạp ảnh", công tắc `tuDongAnh`. Mỗi tệp chỉ tự nạp một lần vào một SP/màu; không sửa/xóa tệp trong thư mục, không thay ảnh cũ. Máy chủ thử phải đặt `THU_MUC_ANH` vào thư mục tạm hoặc bỏ trống. Hướng dẫn: `sport-shop-app/HUONG-DAN-MAY-KHAC.md`.
- Đưa web lên (25/12/2026): `daily_update.py` tự thêm `--branch=dev` khi `DEPLOY_CMD` thiếu nhánh, ghi mã bản vào `ban-web.txt` của web xuất ra rồi mở `SITE_URL/ban-web.txt` so lại; web chưa đổi thì báo "WEB CHÍNH CHƯA ĐỔI" (mã 5), không báo thành công (`tests/py/test_dua_len.py`).
- Tải file Sapo từ trình duyệt (chủ shop yêu cầu 24/12/2026): nút ở tab "Cập nhật web" → `POST /api/admin/file-sapo?ten=` (`nhanFileSapo` trong `src/tudong.js`) để file vào `inbox` rồi chạy `daily_update.py` như thường (kiểm tra cột, chặn giảm > 30%, sao lưu).
- Chuyển máy chính (24/12/2026): `tools/chuyen_may.py` + `dong-goi-chuyen-may.bat` (máy cũ: gói dữ liệu + `.env` ra màn hình, tự thành máy phụ: `DEPLOY_CMD` trống, `TU_DONG=0`, dòng gốc cất sau `#MAY_CHINH `), `cai-dat-may-chinh.bat` (máy mới), `bat-lai` (đổi ý). **Chỉ một máy được đưa web lên.** Gói `.zip` có mật khẩu: không commit, không đưa lên mạng.
- Thành phần `sport-shop-app/`: máy chủ Node không cần thư viện (Node ≥ 22.13, SQLite có sẵn), `/admin`. Là nguồn dữ liệu khi xuất web. Công cụ: nhập Excel Sapo, nạp ảnh, cập nhật hằng ngày, xuất web tĩnh (`dist/`). Hướng dẫn vận hành: `sport-shop-app/HUONG-DAN-DUA-LEN-MANG.md`.
- `sport-shop-next/frontend/` – **giao diện cửa hàng CHÍNH** (Next.js 16, TypeScript). Xuất web tĩnh bằng `py sport-shop-app/tools/export_next.py` (biến `XUAT_TINH=1`): mỗi sản phẩm một trang `/san-pham/<MÃ>/` có tiêu đề, mô tả, Open Graph, JSON-LD; sitemap khi có `SITE_URL`.
- `sport-shop-next/backend/` – Spring Boot 3.5, Java 21, PostgreSQL (chưa dùng để bán). Bộ đọc Excel Java phải giống bản Python.
- `tests/` – kiểm thử bằng Chromium thật (Playwright) và pytest (`tests/py`). Xem `tests/README.md`.

## Hai bản giao diện: Next.js là bản chính, HTML là bản dự phòng (chủ shop duyệt E2, 24/11/2026)
- **Chức năng mới, giao diện mới: chỉ làm trên bản Next.js** (`sport-shop-next/frontend`). Nút cập nhật hằng ngày xuất bằng Next.js; build lỗi (ví dụ mất mạng khi tải phông chữ) hoặc chưa `npm install` thì tự dùng bản HTML (`XUAT_WEB=html` trong `.env` để luôn dùng HTML).
- **Bản HTML** (`sport-shop-app/tools/storefront.template.html` → `public/index.html` bằng `build_storefront.py`, không sửa tay `public/index.html`) giữ nguyên làm dự phòng: chỉ sửa lỗi; vẫn phải đạt 4 bài kiểm thử cơ bản. **Chưa xóa** – xóa hẳn phải hỏi chủ shop.
- Hai bản giữ chung các mã kiểm thử (`#grid .card`, `.szb`, `.clb`, `[data-quick]`, `#cb`, `#dr`, `#ordtxt`, `#more`, khóa giỏ `cart5`…) để 4 bài kiểm thử cơ bản chạy được trên cả hai.
- **Giao diện "phòng thay đồ" (bản Next.js, chủ shop yêu cầu làm lại tận gốc 25/12/2026):** quy ước màu, chữ, chuyển động ghi ở đầu `app/globals.css`; tiêu đề và giá dùng phông Phudu (kiểu chữ biển hiệu vẽ tay), thân bài Be Vietnam Pro. Đầu trang chủ là **giá treo áo** (`components/GiaTreo.tsx`; áo chọn từ kho thật bằng `lib/treo.ts`, đung đưa theo `lib/lac.ts`). Lọc theo màu và chọn sẵn size đang lọc: `lib/mau.ts`. Hiệu ứng dùng chung: `lib/chuyen-dong.ts`. Hình vẽ theo màu/loại: `components/HinhVe.tsx`, `lib/art.ts`.
- **Quy tắc chuyển động:** chỉ chuyển động để trả lời thao tác của khách (kéo, bấm, cuộn), 0,1–0,5 giây (món bay vào giỏ 0,6 giây), không lặp vô hạn, không chặn bấm; máy bật "giảm chuyển động" hoặc trình duyệt cũ thì trang vẫn đủ nội dung. Không thêm thư viện.
- **Chọn size/màu trên thẻ: ai nói sau cùng thì theo người đó** (`chonTren` trong `lib/mau.ts`): khách bấm sau khi lọc → theo khách; đặt bộ lọc sau khi bấm → theo bộ lọc; thứ web tự chọn (`tuChon`) không dính sang lần lọc khác. Sửa chỗ này phải chạy `test_mua_hang` (từng làm thêm nhầm size vào giỏ).
- Hình thay ảnh phải nói rõ: nhãn "Hình vẽ", tên không cho biết màu thì vẽ xám và ghi "Chưa rõ màu", không bịa màu. Loại hình chọn ở `lib/art.ts`; không nhận ra món gì thì vẽ hộp trơn.
- **Ô tìm hiểu tên màu và size** (`mauTrongCau` trong `lib/mau.ts`; "áo đỏ", "ao do", "giày 42"): dùng đúng quy tắc của chấm màu, ô size. Chữ tìm khớp từ **đầu từ** (`chuTim`), không khớp giữa từ. Mọi bộ lọc đi qua `dungLoc`/`conLoc`; giá trên thẻ là `priceOfColor`. Hình chưa rõ màu dùng `--nhat-a`, `--nhat-b` (≥ 3:1 với nền thẻ).
- Nhãn trên thẻ chỉ có "Hết hàng", "Chỉ còn 1", "Nổi bật" (bỏ "Sắp hết" vì hơn nửa số món còn ≤ 5 cái nên nhãn không giúp chọn).
- CSS: bản Next.js dùng `sport-shop-next/frontend/app/globals.css` (tự do làm lại giao diện). Bản HTML dự phòng dùng CSS riêng đã chốt `sport-shop-app/tools/storefront.css` (24/11/2026); chỉ sửa khi sửa lỗi bản dự phòng.
- Trang quản trị: `sport-shop-app/public/admin.html`, bản sao `sport-shop-next/frontend/public/admin/index.html` (giữ giống hệt; không có trong web xuất tĩnh).
- API công khai: `GET /api/products` (`products`, `images`, `updated`), `GET /api/config`. Trường: `id, title, display_title, description, category, vendor, featured, variants[{id,sku,option1(size),option2(màu/loại),price,inventory_quantity}]`.

## Phân loại và đọc Excel Sapo (có hai bản, phải giống hệt)
- Python: `tools/sapo_xlsx_to_json.py` (hàm `classify`, `split_size`, `label_duplicates`, `nc`). Java: `sport-shop-next/backend/.../SapoParser.java`.
- Quy tắc chính: lọc đồ thể thao theo loại Sapo + tên; tách size khỏi tên rồi **gộp** các sản phẩm "mỗi size một sản phẩm"; chuẩn hóa màu ("Navy- tím nhạt" = "Navy-tím nhạt"); biến thể trùng size và màu được gắn nhãn theo giá; bỏ biến thể giá bán lẻ = 0; tồn âm coi là 0.
- Sửa quy tắc ở một nơi thì sửa nơi kia, rồi đối chiếu kết quả hai bản trên file Excel thật (kết quả mong đợi với file ngày 14/11/2026: **175 sản phẩm, 953 phiên bản, 632 sản phẩm trong file, 68 phiên bản giá 0 bị bỏ**).

## Lệnh thường dùng
```
cd sport-shop-app
cp .env.example .env           # đặt ADMIN_PASSWORD
npm start                      # web http://localhost:3000 , quản trị /admin
python tools/sapo_xlsx_to_json.py file.xlsx out.json   # cần: pip install pandas openpyxl pillow segno
python tools/daily_update.py   # lấy Excel Sapo mới nhất (Tải về → chép vào inbox/), kiểm tra, sao lưu data/sao-luu, nhập, báo cáo bao-cao/, xuất dist/ (xem HUONG-DAN-CAP-NHAT-HANG-NGAY.md)
python tools/khoi_phuc.py      # quay lại bản sao lưu (tắt trang quản trị trước)
python tools/in_ma_qr.py       # M5: trang in mã QR dán tại shop (tấm lớn + tem từng SP, cần SITE_URL); in-ma-qr.bat
python tools/export_static.py  # chỉ xuất web tĩnh
python tools/build_storefront.py
cd ../sport-shop-next/frontend && npm install && npm run dev     # Next.js
cd ../backend && mvn test && docker compose -f ../docker-compose.yml up --build
```
Muốn có dữ liệu sạch để thử: xóa `sport-shop-app/data/shop.db*` và `data/uploads`, rồi chạy lại `npm start` (tự nạp `data/seed-products.json`).

## Cách làm việc: skill 100x (chủ shop yêu cầu 24/12/2026)
- Mọi việc sửa mã làm theo skill `100x` (`.claude/skills/100x`, bản 0.2.0, giấy phép MIT, nguồn https://github.com/DeadInternetStudios/100x-engineer-skill): sửa lỗi theo `references/fix.md` (cho thấy lỗi → sửa gốc → chạy lại đúng các bước đó), thêm chức năng theo `references/feature.md` (dùng thử như người dùng thật, một lượt soát lại), làm cả sản phẩm thì `100x-cook`. Câu hỏi và hướng dẫn cho chủ shop thì trả lời thẳng.
- **Quy tắc trong tệp này đứng trên skill.** Không tự đưa web lên mạng, kể cả bản xem thử (`100x config set deploy.preview off --global`); mức chạy `lite`, mỗi lúc một agent phụ; vẫn chạy đủ các bài kiểm thử bên dưới; báo kết quả bằng tiếng Việt, dễ hiểu, không dán nguyên biên nhận kỹ thuật.
- Công cụ dòng lệnh `100x` (ghi biên nhận) cài riêng theo mục "Install a pinned release" trong `docs/install.md` của nguồn trên: phải khớp mã băm mới cài; trên máy chủ shop thì hỏi trước. Chưa có công cụ thì vẫn làm đủ các bước và nói rõ là chưa có biên nhận.
- `.100x/` là thư mục làm việc tạm, không commit.

## Kiểm thử (bắt buộc trước khi báo xong)
- Giao diện cửa hàng: chạy **bốn** bài trong `tests/` (`test_all`, `test_feat`, `test_cards`, `test_mobile`; xem `tests/README.md`) trên máy chủ Node (3000), web tĩnh và Next.js (3100); phải ra "KẾT QUẢ: 0 lỗi". `test_mobile` chạy cả chế độ sáng lẫn tối và đo tương phản, cỡ nút ≥ 44 px.
- Danh sách hiện 20 sản phẩm mỗi lần (nút "Xem thêm" `#more button`): bài kiểm thử nào cần đếm toàn bộ thì gọi `show_all(pg)` trước.
- Build lại Next.js: **tắt máy chủ `next start` trước**, xóa `.next`, rồi build; máy chủ cũ còn chạy sẽ ghi đè trang cũ vào `.next` (trang chi tiết mất CSS).
- Bản Next.js: `py tests/chay_tat_ca.py` chạy thêm các bài riêng (có `test_chuyen_dong`: đo chuyển động, lọc màu, giảm chuyển động, không JavaScript).
- Sửa `lib/lac.ts` hoặc `lib/mau.ts` (và `lib/shop.ts` phần màu/size): chạy `node verify/lac.mjs`, `node verify/mau.mjs` (in "mọi quy tắc đúng"; sổ quy tắc `verify/ledger.tsv`, xem `100x verify status`).
- Sửa quy tắc đọc Excel: đối chiếu Python và Java như trên.
- Mở trình duyệt xem thật những chỗ vừa sửa (ảnh chụp, điện thoại 390 px, chế độ tối).
- Trước khi kiểm thử, xem cổng đã trống chưa (`netstat -ano | findstr :3100`). Trên Windows, tắt cửa sổ lệnh có thể để sót tiến trình `node` vẫn phát bản build cũ, gây lỗi giả ("module factory is not available", bấm nút không ăn). Tắt hẳn bằng số tiến trình (PID).

## Tình trạng hiện tại và việc nên làm tiếp
1. `sport-shop-next/frontend` đã nâng lên Next.js 16.4.6 (24/11/2026; `npm audit` 0 lỗi), build và đạt cả ba bài kiểm thử Playwright (chạy `npx next start -p 3100` rồi dùng `http://localhost:3100`). Bản React dùng cùng `id`/`data-*`, cùng khóa giỏ `cart5` (`[{id,lb,qty}]`) và có `/products.json` như bản HTML; đường dẫn cũ `/#p-MÃ` tự chuyển sang `/san-pham/MÃ`. Khi sửa giao diện, giữ các mã này ở cả hai bản.
2. `sport-shop-next/backend` đã biên dịch, `mvn test` đạt (24/11/2026). Chưa chạy thật với PostgreSQL (`docker compose up`).
3. Kế hoạch theo giai đoạn: xem `PROGRESS.md` (việc đang làm, việc tiếp), `AUDIT.md` (khảo sát, lỗi), `PROPOSALS.md` (đề xuất chờ chủ shop duyệt), `screenshots/so-sanh.html` (trước–sau).
4. Ảnh sản phẩm: chủ shop sẽ gom ảnh vào một thư mục, đặt tên theo mã SKU (`PVN3939.jpg`, `PVN3939-1.jpg`…); cần công cụ nạp hàng loạt (tự thu nhỏ, đổi WebP, báo SP chưa có ảnh).
5. Đưa lên mạng: Cloudflare Pages cho web tĩnh (Vercel gói miễn phí chỉ cho phi thương mại nên không dùng); hướng dẫn và lệnh `wrangler` ở `sport-shop-app/HUONG-DAN-DUA-LEN-MANG.md` (dự án `sport238`, nhánh chính `dev` – luôn `--branch=dev` theo yêu cầu chủ shop 25/11/2026; web > 1.000 tệp nên không kéo thả). Đã đưa lên https://sport238.pages.dev (25/11/2026). Người dùng tự lo tài khoản, tên miền; không tự chạy lệnh đưa lên. Chưa xác nhận thủ tục thông báo website theo Luật Thương mại điện tử 2025 và Nghị định 248/2026/NĐ-CP: nhắc người dùng hỏi Sở Công Thương.
6. Tự động hóa lấy dữ liệu Sapo cần API của Sapo (chưa có). Khi có, thay bước xuất Excel trong `tools/daily_update.py`.

## Việc không nên làm
- Không đưa trang quản trị lên mạng công khai khi chưa có HTTPS và mật khẩu mạnh (`ADMIN_PASSWORD` mặc định `admin123` chỉ để thử).
- Không commit `.env`, `data/shop.db*`, `data/uploads`, `dist`.
- Không thêm thư viện nặng cho bản `sport-shop-app` (cố ý không có phụ thuộc).
