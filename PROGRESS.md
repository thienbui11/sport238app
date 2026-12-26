# Tiến độ – SPORT 238

Cách làm tiếp: đọc tệp này → `CLAUDE.md` → `AUDIT.md` → `PROPOSALS.md`. Quy trình 7 giai đoạn do chủ shop đặt (khảo sát → đề xuất, **dừng chờ duyệt** → sửa lỗi → giao diện, **dừng chờ duyệt** → chức năng mới → nhập hàng Sapo → kiểm thử/CI → đưa lên mạng). Sau mỗi việc: kiểm thử, cập nhật tệp này, commit.

## Cách làm để tiết kiệm lượt dùng (chủ shop duyệt 24/11/2026)
- Làm tuần tự từng việc, không chạy hàng chục agent cùng lúc; không dùng git worktree (đang lỗi đọc cấu hình git trên máy này).
- Agent phụ mặc định chạy Sonnet (`CLAUDE_CODE_SUBAGENT_MODEL=sonnet` trong `~/.claude/settings.json`). Việc chỉ đọc, tìm kiếm, chép số liệu: dùng agent `doc-nhanh` (Haiku, `.claude/agents/doc-nhanh.md`). Opus chỉ cho việc lập trình khó.

## BÀN GIAO SANG MÁY KHÁC (24/12/2026) — phiên mới đọc phần này trước
- **Đã xong, đã đưa lên https://sport238.pages.dev (nhánh `dev`):** C3 trợ lý chọn đồ, nâng cấp giao diện E (xem mục ✅ bên dưới). Kiểm thử 23/23 đạt.
- ✅ **Máy khác nhập hàng, thêm ảnh (24/12/2026):** chủ shop chọn **thư mục Google Drive chung**. Mã đã xong: tự nạp ảnh từ `THU_MUC_ANH` (`tools/nap_anh_thu_muc.py`, `src/tudong.js`, thẻ "Ảnh từ thư mục chung" ở tab Nạp ảnh); file Sapo dùng lại `TAI_VE`. Hộp sửa sản phẩm chỉ lưu ảnh của màu có sửa (không ghi đè ảnh vừa tự nạp). Kiểm thử `tests/py/test_anh_thu_muc.py` (11), `tests/test_admin.py` thêm mục thư mục chung. Thiết kế: `tai-lieu/thiet-ke-thu-muc-drive-chung.md`.
  - **Còn việc trên máy shop:** kéo mã mới về, cài Google Drive cho máy tính, sửa `.env` theo `sport-shop-app/HUONG-DAN-MAY-KHAC.md`, khởi động lại, thử 1 ảnh và 1 file Sapo từ máy khác. Chưa thử với Google Drive thật trên Windows.
- ✅ **Nút "Tải file Sapo lên" (24/12/2026)** trong tab Cập nhật web; kiểm thử `tests/py/test_tai_file_sapo.py`, `tests/test_admin.py`.
- 🔄 **Chuyển máy chính sang máy chủ shop đang dùng (yêu cầu 24/12/2026):** **chủ shop báo đã làm xong 24/12/2026** (tự chạy theo mục D). Đã kiểm tra web từ ngoài: 180 SP, 59 ảnh và 167 trang trong sitemap đều mở được, giao diện Next.js, không lộ `/admin`; **tồn kho trên web ghi ngày 10/12/2026** nên cần nhập file Sapo mới. Chưa tự kiểm được trên máy: tự chạy khi bật máy, máy cũ đã ngừng đưa web lên, nhập file Sapo. Trước đó: bộ chuyển máy đã xong (`tools/chuyen_may.py`, hai tệp `.bat`, kiểm thử `tests/py/test_chuyen_may.py`, đã diễn tập trọn quy trình trên Linux; hai tệp `.bat` và `chuyen_may.py` đã chạy bằng Python/Node bản Windows trong Wine; **chưa chạy trên máy Windows thật**: còn phần `npm ci`, `cai-dat-tu-chay.ps1`, `npx.cmd wrangler login`). Phiên đám mây không vào được máy của chủ shop nên chủ shop tự làm theo `sport-shop-app/HUONG-DAN-MAY-KHAC.md` mục D.
  - Lỗi tìm được khi diễn tập (đã sửa): Node 22.9–22.12 chưa có sẵn `node:sqlite` → cần **Node ≥ 22.13**; PowerShell mặc định chặn `npx` → dùng `npx.cmd`; màn hình bị OneDrive chuyển chỗ → hỏi Windows đường dẫn thật.
  - Phiên Claude Code chạy **ngay trên máy mới** thì làm giúp chủ shop Bước 2 của mục D (hỏi trước khi cài phần mềm; gói `.zip` lấy từ máy cũ; không in mật khẩu trong `.env` ra; không tự chạy lệnh đưa web lên).
- ✅ **Đưa giao diện mới lên web thật (25/12/2026, 13:02):** chủ shop chạy `cap-nhat-web.bat --export-only` trên máy chính, `ban-web.txt` = `20261225-130258-fe13c3c9`. Đã kiểm tra trên web thật: 226 trang và ảnh mở được, 17 bài kiểm thử trình duyệt 0 lỗi, `/admin` và `.env` trả 404, tồn kho vẫn ghi ngày 10/12/2026. Trước đó trang quản trị báo thành công giả; đã sửa công cụ (tự thêm `--branch=dev`, mở web thật so mã bản, chưa đổi thì báo "WEB CHÍNH CHƯA ĐỔI"). Nút "Cập nhật web" vẫn dừng khi file Sapo trong inbox bị thiếu (chủ shop: để sau).
- ✅ **Sửa lỗi bấm Messenger trên máy tính bị vào trang đăng nhập (chủ shop báo 25/12/2026):** m.me trên máy tính chuyển sang messenger.com, nơi bắt đăng nhập riêng. Nay máy tính mở thẳng `facebook.com/messages/t/448647705159619`, đơn đã sao chép, hướng dẫn dán Ctrl+V; điện thoại giữ m.me điền sẵn. Cả bản Next.js và bản HTML; bài kiểm thử `test_gui_don`. **Chủ shop đã mở thử link trên máy tính: đúng khung chat với shop.** Đã lên web thật lúc 14:02 (`ban-web.txt` = `20261225-140259-d0f9382a`), kiểm tra lại trên web thật: 167 trang và 59 ảnh mở được, các bài kiểm thử trình duyệt 0 lỗi.
- 🔄 **Lượt truy cập ngày, tuần, tháng, năm ở góc dưới bên phải web (chủ shop yêu cầu 26/12/2026):** mã xong, đã thử với bộ chạy thử của Cloudflare trên máy (`wrangler pages dev` + kho D1 tại chỗ). **Cần chủ shop** bật kho đếm một lần theo `sport-shop-app/HUONG-DAN-DUA-LEN-MANG.md` mục 7a rồi đưa web lên; chưa bật thì web không hiện số. Số chỉ tính từ ngày bật. 26/12 lúc 18:40 mã đã lên web thật nhưng web chưa thấy kho (chưa nối, hoặc nối sau khi đưa lên): phải nối kho rồi **đưa web lên lại**. Xem `https://sport238.pages.dev/api/luot`: `chua-noi-kho` = chưa nối hoặc chưa đưa lại, `kho-loi` = kho báo lỗi, có số = đang đếm.
- ✅ **Logo mới (chủ shop gửi 26/12/2026):** thay ở đầu trang, chân trang (hiện to hơn trước vì logo có chữ), ảnh khi chia sẻ link, biểu tượng khi cài web lên điện thoại, thẻ trình duyệt, trang quản trị, bản dự phòng, tấm QR. Tạo lại mọi cỡ bằng `sport-shop-app/tools/lam_logo.py`. Đã lên web thật 26/12/2026 lúc 18:40 (`20261226-184025-75f643a4`), đã so từng tệp.
- ✅ **Messenger chỉ hiện hình (chủ shop báo 26/12/2026):** Messenger tự chọn lấy hình khi dán, web không ép được, Facebook cũng không có link điền sẵn chữ cho khung chat trên máy tính. Hình đã ghi đủ đơn nên gửi hình là đủ; thêm nút "Chỉ sao chép chữ" cạnh "Chỉ sao chép hình" và viết lại lời hướng dẫn riêng cho Messenger. Đã lên web thật 26/12/2026 lúc 17:47 (`20261226-174755-f15ad186`).
- ✅ **Bấm một lần, chép cả tin nhắn lẫn hình (chủ shop yêu cầu 26/12/2026):** trên máy tính, nút "Sao chép", "Sao chép đơn & mở Zalo", "… mở Messenger" đưa cả chữ và hình vào bộ nhớ; hình ghi đủ mọi món kèm giá. Đã thử trên Chromium có cửa sổ: dán một lần, trang nhận đủ cả hai. Đã lên web thật 26/12/2026 lúc 17:12 (`20261226-171203-3753883c`). Chủ shop dán thử trên bản này: **Messenger chỉ hiện hình**; Zalo thì chủ shop chưa báo riêng trên bản này (lần báo "hiện cả hai" trước đó là lúc web còn bản cũ).
- ✅ **Tin nhắn giỏ hàng gọn lại, dán hình thật (chủ shop yêu cầu 25/12/2026):** bỏ link ảnh, dòng Tổng, câu nhờ xác nhận (cả bản HTML). Máy tính có nút "Sao chép hình để dán vào khung chat": một hình PNG gồm ảnh, tên, size, số lượng các món. Lúc xuất web tự tải ảnh dán bằng link trang khác về web của shop (25/12: 23 ảnh trên web lấy từ 12 trang khác). **Chưa thử dán vào Zalo, Messenger thật; chưa biết máy shop tải được bao nhiêu trong 23 ảnh** (phiên đám mây chỉ vào được 1 trang, 5 ảnh). Đã lên web thật 26/12/2026 lúc 16:24 (`20261226-162446-78321708`): cả 23 ảnh link ngoài đều đã tải về, 168 trang và 97 ảnh mở được. Lần trước web không đổi vì gõ lệnh sai thư mục nên chưa hề chạy. Máy thiếu Pillow thì chỉ bỏ bước tải ảnh, không dừng việc đưa web lên.
  - Còn gác lại theo ý chủ shop: file Sapo bị chặn thì chặn luôn việc đưa giao diện lên ("Để sau").
- ✅ **Skill 100x (chủ shop yêu cầu áp dụng từ 24/12/2026):** đã chép vào `.claude/skills` (bản 0.2.0, đã so mã băm); cách dùng ở `CLAUDE.md` mục "Cách làm việc". Phiên mới, máy mới muốn có công cụ `100x` thì cài lại và chạy `/100x-setup`.
- ✅ **Làm lại giao diện cửa hàng tận gốc, có chuyển động (25/12/2026, chủ shop yêu cầu; theo skill 100x):** chỉ bản Next.js, nhánh `dev`, **chưa đưa lên mạng** (cách đưa lên: trên máy chính `git pull`, rồi bấm "Cập nhật web").
  - **Ý tưởng chính "phòng thay đồ":** đầu trang là giá treo áo; áo lấy từ kho thật, đúng màu; kéo hoặc bấm mũi tên thì áo đung đưa rồi dừng, mác hiện tên, giá, size còn. Tiêu đề và giá dùng phông Phudu.
  - **Chuyển động trả lời thao tác:** ảnh trên thẻ phóng thành ảnh lớn ở trang chi tiết, món bay vào giỏ, màu hình đổi mượt, bảng "Cách mua" chạy bóng theo cuộn, áo đồng phục lật mặt trước/sau. Tắt hết khi máy bật "giảm chuyển động".
  - **Chức năng mới:** lọc theo màu (15 nhóm màu, chỉ hiện màu còn hàng); lọc size nào thì thẻ chọn sẵn size đó; mục đang lọc hiện thành nút bấm để bỏ; size hết gom một dòng; giỏ có hình từng món; phụ kiện (bóng, băng đội trưởng, bình xịt…) có hình vẽ đúng loại; bỏ nhãn "Sắp hết", chỉ còn "Chỉ còn 1" (Q12).
  - **Sửa kèm:** size 3XL trước đây xếp trước S, nay đúng thứ tự.
  - **Nguồn tham khảo:** nngroup.com/articles/animation-duration và /scroll-animations (chuyển động 0,1–0,5 giây, có mục đích); baymard.com/research-articles/current-state-product-list-and-filtering (bộ lọc đang bật phải thấy và bỏ được, size là nút); web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available; developer.chrome.com/docs/css-ui/scroll-driven-animations.
  - **Kiểm thử mới:** `tests/test_chuyen_dong.py`, `tests/test_mua_hang.py`, `verify/` (xem `tests/README.md`). 
  - **Chấm vòng 1 (25/12): 13 điểm, đã sửa hết.** Nặng nhất: lọc size 42, mở món, quay lại lọc 43 rồi "Thêm vào giỏ" thì giỏ vẫn nhận size 42. Quy tắc mới (`lib/mau.ts`): ai nói sau cùng thì theo người đó, thứ web tự chọn không dính sang lần lọc khác. Ngoài ra: áo trên giá mở đúng màu và giá; quần vẽ ra quần; thẻ ghi "Hình vẽ"/"Chưa rõ màu"; giá treo vừa màn hình laptop thấp và điện thoại xoay ngang; size luôn hiện cạnh giá; gõ "giày 42" hiểu là size 42; mất mạng thì giỏ báo và cho thử lại.
  - **Chấm vòng 2, vòng cuối (25/12): 7 điểm (3 đáng sửa, 4 nhỏ), đã sửa hết; bản sau khi sửa không chấm lại lần nữa.** Gõ "áo đỏ" từng ra 45 món (có cả áo trắng) → 15 món đều đỏ; giày chưa rõ màu gần chìm vào nền → xám đậm; lọc giá từng ra món không còn hàng ở giá đó → chỉ ra món còn hàng, thẻ ghi đúng giá trong khoảng; 3XL và XXXL là một.
  - **Lưu ý:** dòng "0 lỗi" của `test_mua_hang` trước commit `d1e7c95` không đáng tin (biến trùng tên làm mất danh sách lỗi); đã sửa và chạy lại cả bài.
  - **Kết quả (25/12, mã `d1e7c95`):** web tĩnh 17 bài + SEO, Node/HTML 4 bài, Next `start` 6 bài, `test_admin`: 0 lỗi; pytest 76 đạt, 7 bỏ qua (cần file Excel Sapo thật). Lighthouse: trang sản phẩm 100/100/100/100; trang chủ tốc độ 95–100 qua 3 lần đo, ba mục còn lại 100. Chưa thử trên Safari, Firefox, điện thoại thật.
  - **Dung lượng:** tải trang chủ 407.752 → 488.036 byte (+20%, do thêm phông tiêu đề và bộ hình vẽ); cả web 25,2 → 28,9 MB.
  - **Cần chủ shop:** 50/114 mẫu quần áo, giày còn hàng có tên không cho biết màu (Q14).
- **Đang bàn với chủ shop, CHƯA làm:**
  1. **AI xem ảnh để đoán ảnh của sản phẩm nào.** Chủ shop có sẵn thư mục ảnh (chưa đặt tên theo SKU).
     - Đề xuất đã gửi: Claude tự xem ảnh trong phiên (không dùng API tính tiền) → bảng đề xuất ảnh → SP + màu + mức chắc chắn → trang duyệt Đúng/Sai/Chọn SP khác → chỉ ảnh đã duyệt mới đổi tên SKU và nạp bằng `tools/nap_anh.py`. Không sửa thư mục ảnh gốc.
     - **Đang chờ chủ shop gửi khoảng 20 ảnh thử (gửi thẳng vào khung chat được) và tổng số ảnh.** `data/seed-products.json` có đủ 175 SP kèm SKU nên làm được cả ở phiên đám mây.
- **Chỉ làm được trên máy shop (không làm được ở phiên đám mây claude.ai/code):** dữ liệu thật (`sport-shop-app/data`, `.env`), máy chủ quản trị cổng 3000, thư mục file Sapo, thư mục ảnh của chủ shop, lệnh đưa lên Cloudflare (`wrangler`). Phiên đám mây chỉ sửa mã và kiểm thử với dữ liệu mẫu (`data/seed-products.json`).
- `sport-shop-app/.env.example` trên máy shop còn sửa dở chứa mật khẩu thật (Q13): **không commit**.

## TIẾN ĐỘ HIỆN TẠI (cập nhật 24/11/2026 chiều)
Chủ shop đã duyệt PROPOSALS: **A1–A7, B1–B6, C1, C3, D1–D7, E2**; việc mới **N1** (gửi đơn kèm hình SP), **N2** (giao diện trang quản trị dễ nhìn). Không đưa thẻ tích điểm lên web. Câu hỏi còn mở: `QUESTIONS.md`.
- ✅ **A1** nạp ảnh hàng loạt theo SKU (`sport-shop-app/tools/nap_anh.py`, `nap-anh.bat`; pytest `tests/py/test_nap_anh.py`).
- ✅ **A7** lỗi L14, L17 (pytest `tests/py/test_server.py`).
- ✅ **A2** danh mục "Giày thể thao" (Python 2 bản + Java; `ParityWithPythonTest` Python = Java trên file thật; dữ liệu mẫu cập nhật).
- ✅ **E2** Next.js xuất web tĩnh là bản chính (`tools/export_next.py`, `daily_update.xuat_web` tự dùng HTML khi lỗi; `tests/test_seo.py`). Nhãn `on-dinh-2026-11-24-e2-next-tinh`. **Từ nay chức năng và giao diện mới chỉ làm trên Next.js** (xem CLAUDE.md).
- ✅ **T (một phần)** `tests/test_a11y.py` (axe) + `tests/lighthouse.py`; cài: `cd tests && npm install`. ✅ **D5** axe 0 lỗi serious trên cả hai bản. Lighthouse: trang SP 98/100/100/100; trang chủ hiệu năng ~70 (xem phân tích trong BACKLOG: phần lớn do chi phí phông chữ của máy đo Windows).
- ✅ **D1–D4, D7 (24/11/2026 tối) – làm lại giao diện bản Next.js:** hệ thống thiết kế viết lại gọn ở đầu `app/globals.css` (biến màu theo logo + bản tối đủ tương phản, thang chữ, khoảng cách, bo góc, bóng, nút và trạng thái); biểu tượng SVG `components/Icons.tsx` (bỏ emoji trang trí, dải chữ chạy, biểu tượng bay, backdrop-filter); chưa có ảnh thật thì hiện **hình minh họa SVG theo danh mục, tô theo màu sản phẩm** (`components/ArtSprite.tsx`, vẽ một lần mỗi trang); đầu trang gọn có nút tìm nhanh; phần mở đầu thấp (điện thoại 370 px) với thông điệp "Chọn size, nhắn Zalo, ghé shop nhận hàng" + giờ mở cửa; dải lợi ích; danh mục SVG (điện thoại vuốt ngang); trang chi tiết có ảnh vuốt (scroll-snap), **thanh "Thêm vào giỏ" dính đáy màn hình trên điện thoại** (gộp nút Zalo và giỏ, thay thanh dưới), khối "Ghé shop nhận hàng" (địa chỉ, giờ, chỉ đường Google Maps); giỏ gọn (tạm tính + 2 nút gửi đơn cố định ở cuối). Tốc độ: trang chủ gửi danh sách SP dạng gọn (`pack/unpack` trong `lib/shop.ts`), giỏ trống không tải `products.json`, logo 96 px WebP 3 KB, phông 3 độ đậm: trang chủ 235 KB → 138 KB. **Lighthouse (điện thoại, máy này): trang chủ 99/100/100/100 (trước 66–76 hiệu năng), trang SP 95–100/100/100/100.** Kiểm thử mới `tests/test_giao_dien.py` (65 mục), chụp ảnh `tests/chup_anh.py`, so sánh `screenshots/so-sanh.html`.
- ✅ **Sửa sau rà soát giao diện (24/11 tối, 13 phát hiện, 0 nặng):** dòng hãng trên thẻ không bị cắt (điện thoại chỉ hiện hãng), bỏ khoảng trống dưới tên ngắn, bỏ nút Zalo lặp ở phần mở đầu trên điện thoại, dải lợi ích căn đều, size hết hàng viền nét đứt, nút bỏ từng món trong giỏ, hình minh họa không in số, bỏ dòng lặp ý ở thẻ Ghé shop, cuộn tôn trọng "giảm chuyển động" (`scrollMode()`), cờ tìm nhanh hết hạn sau 3 giây, `key` cho trang chi tiết, xóa mã thừa. Kiểm thử: test_giao_dien thêm mục 8 (10 kiểm tra) → 0 lỗi; 4 bài cơ bản, axe, SEO 0 lỗi; pytest 28 đạt; Lighthouse trang chủ 99/100/100/100, trang SP 100/100/100/100. Chưa sửa (ghi lại): tên SP dạng "AMAC- Blur" (chủ shop đặt "Tên hiển thị", Q11); ngưỡng "Sắp hết" (Q12).
- ✅ **A3 + B1 bảng size và gợi ý size (24/11 tối):** dữ liệu `sport-shop-next/frontend/data/bang-size.json` (15 bảng, 9 hãng, chép 2 lần độc lập khớp 430/431 ô, ô còn lại theo ảnh); thuật toán tra bảng `lib/sizes.ts` (không AI; chiều cao/cân nặng lệch size: theo lời khuyên của hãng nếu có, không thì nói rõ cả hai); trang `/bang-size/`; nút "Bảng size … và gợi ý size" cạnh chỗ chọn size ở trang SP, tự đúng hãng, có "Chọn size X"; giày ghi chưa có bảng size (Q3); hãng chưa có bảng ghi rõ; link ở menu, chân trang, sitemap. Kiểm thử `tests/test_bang_size.py` 0 lỗi; toàn bộ bài khác 0 lỗi; pytest 28 đạt.
- ✅ **A4, A5, B4, B5 (24/11 tối):** trang SP: "Hỏi qua Zalo/Messenger" sao chép sẵn câu hỏi (tên, mã, size, màu, link) (`components/Extras.tsx`); nút chia sẻ (chia sẻ của máy, không có thì sao chép link); bản đồ Google chỉ tải khi bấm "Xem bản đồ" (trang SP + mục Về shop); "Sản phẩm cùng loại" (tính sẵn lúc xuất, ≤ 8) và "Bạn đã xem gần đây" (localStorage `daxem`, trang SP + trang chủ). Kiểm thử `tests/test_trang_sp.py` 0 lỗi; mọi bài khác 0 lỗi.
- ✅ **A6 + C1 (24/11 tối):** lọc "Size … còn hàng" (chỉ gợi ý size đang còn trong danh mục), 5 khoảng giá (`PRICE_RANGES` trong `lib/shop.ts`), hãng (kèm số SP), "Xóa lọc"; điện thoại gom vào nút "Lọc thêm" có số lọc đang bật; Yêu thích: trái tim trên thẻ và trang SP, lọc "Yêu thích (n)", lưu `localStorage` `yeuthich`. Kiểm thử `tests/test_loc.py` 0 lỗi; mọi bài khác 0 lỗi.
- ✅ **B2 đặt đồng phục đội (24/11 tối):** trang `/dat-doi/` (`components/TeamOrder.tsx`): chọn mẫu (áo không logo, CLB/đội tuyển, trẻ em), màu, số lượng theo size (hiện tồn, vượt tồn chỉ cảnh báo), danh sách in tên (≤ 15 ký tự, viết hoa) + số (2 chữ số, báo trùng), logo đội (shop báo giá), tạm tính tiền áo + in theo `PRINT_PRICES` (≥10 bộ 10.000đ, ≥5 bộ 15.000đ, dưới 5 bộ shop báo giá – Q6), tin nhắn đầy đủ sao chép & mở Zalo/Messenger. Link ở khối Đồng phục trang chủ, menu điện thoại, chân trang, sitemap. Kiểm thử `tests/test_dat_doi.py` 0 lỗi; mọi bài khác 0 lỗi.
- ✅ **C3 + N1 (24/11 tối):** cài web như ứng dụng (`app/manifest.ts`, biểu tượng 192/512/maskable từ logo, apple-touch-icon, favicon.ico); giỏ hàng: món có ảnh thì tin nhắn kèm "Ảnh: <link>" (bỏ từ 25/12/2026, thay bằng hình thật), điện thoại chia sẻ được tệp thì hiện nút "Gửi đơn kèm ảnh (n ảnh)" (chép chữ trước rồi chia sẻ ảnh + chữ). Hiện 0/175 SP có ảnh nên nút chưa hiện thật — sẽ hiện khi nạp ảnh (A1). Kiểm thử `tests/test_pwa_anh.py` 0 lỗi. Lighthouse: trang chủ 99/100/100/100, trang SP 100/100/100/100.
- ✅ **B6 + N2 trang quản trị (24/11 tối):** giao diện mới cùng màu cửa hàng (đỏ đô + xám đen), có chế độ tối; điện thoại mỗi SP là một thẻ gọn (trước đây bảng bị cắt cột trạng thái), hộp sửa SP chiếm cả màn hình; lọc nhanh thêm **Hết hàng**, **Chưa có mô tả**; **sắp xếp theo tồn** (Chưa có ảnh + Tồn nhiều trước → biết chụp ảnh SP nào trước); **sửa hàng loạt** (chọn từng SP hoặc Chọn tất cả theo bộ lọc → Ẩn/Hiện, Bật/Tắt nổi bật, Đổi danh mục/Tự động; gọi lần lượt API lưu từng SP nên chạy được với cả máy chủ Node lẫn Spring Boot, giữ nguyên tên riêng, mô tả, ảnh); ảnh tải lên tự đổi **WebP** ≤ 1400 px; nút ≥ 44 px trên điện thoại. Hai bản sao giống hệt. Kiểm thử mới `tests/test_admin.py` (tự bật máy chủ với dữ liệu tạm; đối chiếu API) 0 lỗi, axe 0 lỗi nặng (sáng/tối, máy tính/điện thoại); test_mobile (Node) 0 lỗi; pytest 28 đạt. Ảnh trước–sau trong `screenshots/so-sanh.html` (mục Trang quản trị).
- ✅ **G1 nhập hàng hằng ngày an toàn (24/11 tối):** `cap-nhat-web.bat` một nút: chép file Sapo mới nhất từ Tải về (không xóa gốc) → kiểm tra cột (thiếu → để sang `inbox/loi`, không nhập) → số SP/phiên bản giảm > 30% thì dừng (bấm tay thì hỏi, theo lịch thì dừng hẳn; `--force`) → sao lưu `data/sao-luu` (giữ 30) → nhập → báo cáo thay đổi HTML `bao-cao/` (SP mới, không còn, đổi giá, hết hàng, có hàng lại) → xuất web; trang quản trị chưa mở thì tự bật tạm. `khoi-phuc.bat` (`tools/khoi_phuc.py`) quay lại bản sao lưu, sao lưu dữ liệu hiện tại trước. `dat-lich.ps1` đặt lịch 21:15 (chỉ viết, chưa chạy). Tìm hiểu API Sapo có nguồn: `sport-shop-app/HUONG-DAN-CAP-NHAT-HANG-NGAY.md`. Kiểm thử `tests/py/test_nhap_an_toan.py` (11 bài, gồm cả quy trình với bản chép file thật: 175 SP, 953 phiên bản, bỏ 68) → pytest 39 đạt.
- ✅ **T1 kiểm thử tự động (24/11 tối):** `tests/chay_tat_ca.py` chạy hết một lần, bảng ✓/✗, nhật ký `tests/out/chay-tat-ca/`, mã thoát ≠ 0 khi có bài hỏng; `.github/workflows/kiem-thu.yml` (Ubuntu: pytest, mvn test, máy chủ Node dữ liệu tạm, xuất Next tĩnh, 4 bài cơ bản × 2 bản + 7 bài Next + SEO + quản trị; Lighthouse không chặn) – **chỉ tạo tệp, chưa đẩy lên GitHub**. Lần chạy đủ trên máy (Node 3000 + Next tĩnh 3602): **18/18 bài 0 lỗi**, pytest **40 đạt**, axe 0 lỗi nặng, Lighthouse trang chủ **99/100/100/100**, trang SP **98/100/100/100**.
- ✅ **J1 hướng dẫn đưa lên mạng (24/11 tối):** viết lại `sport-shop-app/HUONG-DAN-DUA-LEN-MANG.md` có nguồn: giới hạn gói miễn phí Cloudflare Pages (20.000 tệp, 25 MiB/tệp, 100 tên miền), điều khoản không thấy cấm thương mại, kéo thả chỉ 1.000 tệp (web đã ~935) nên dùng `wrangler` với `--branch=main`, tự đưa lên bằng `DEPLOY_CMD` (+ `CLOUDFLARE_API_TOKEN/ACCOUNT_ID` hoặc `wrangler login`), tên miền + HTTPS, Web Analytics không cookie, lưu ý pháp lý. Sửa lỗi: `DEPLOY_CMD` trước đây không nhận biến trong `.env` (có kiểm thử). `.env.example` thêm dòng Cloudflare/TAI_VE (commit riêng phần này, không kèm dòng mật khẩu trên máy – Q13). **Chưa đưa lên mạng.**
- ✅ **Yêu cầu 24/11 tối:** khẩu hiệu "Áo bóng đá đẹp, chọn size vừa ý, đặt ngay tại Sport 238!" (cả 2 bản; bản HTML nhỏ chữ để giữ 3 dòng); thứ tự danh mục quần áo → giày → Cờ cúp (Next, HTML, trang quản trị; CLAUDE.md); lọc giá luôn hiện (cả điện thoại); gửi đơn không cần dán: Messenger điền sẵn (`m.me/…?text=`, giỏ + hỏi shop + đặt đội), điện thoại có nút Chia sẻ điền sẵn chữ (+ ảnh khi có); Zalo không cho điền sẵn từ web (ghi rõ). `xem-web.bat` để chủ shop xem đúng bản chính (localhost:3000 là bản HTML dự phòng – nguyên nhân chủ shop tưởng B1/A3/A4… chưa có). PROPOSALS.md: bảng tình trạng + 12 đề xuất mới M1–M12 chờ duyệt. Phát hiện: **C3 (trợ lý chọn đồ) đã duyệt nhưng chưa làm** (nhầm làm C4 cài như ứng dụng). Kiểm thử mới `tests/test_gui_don.py` 0 lỗi; toàn bộ 19/19 bài 0 lỗi; pytest 40 đạt.
- ✅ **M5, M7, M8, M12 (chủ shop duyệt 24/11, xong 25/11):** M7 tìm theo tên CLB/đội tuyển quen gọi (`lib/clubs.ts`, 27 đội đang bán; khớp nguyên từ, "mu" ≠ "mũ"; gợi ý khi gõ); M8 link giỏ hàng `/?gio=MÃ:SL,…` (giỏ trống dùng luôn, giỏ có hàng hỏi Thay/Gộp/Bỏ qua) và link đơn đội `/dat-doi/?don=…` (base64 JSON, điền lại đủ); M5 `tools/in_ma_qr.py` + `in-ma-qr.bat`: trang in A4, tấm lớn (QR web, Zalo, đánh giá Google nếu có) + tem 21/trang từng SP còn hàng, không in giá; quét thử zxing-cpp 133/133 đúng; bản HTML dự phòng có trang chuyển `/san-pham/MÃ/` → `/#p-MÃ` để QR luôn mở được; cần `pip install segno`; M12 `HUONG-DAN-GOOGLE-MAPS.md` (nguồn trợ giúp Google) + `.env` `GOOGLE_MAPS_URL`/`GOOGLE_REVIEW_URL` → nút Chỉ đường đúng hồ sơ, "Đánh giá shop trên Google", JSON-LD sameAs. Kiểm thử mới `tests/test_tim_clb_link.py`, `tests/py/test_in_qr.py`; pytest 43 đạt.
- ✅ **Q1–Q7 quy trình đơn giản (26/11/2026):** trang quản trị có thanh tình trạng web + nút "Cập nhật web" (chạy `daily_update.py`, nhật ký trực tiếp, kết quả, báo cáo), tự cập nhật khi có file Sapo mới trong Tải về (đã tải xong, chưa nhập, trong 24 giờ; file bị dừng không tự thử lại), sửa xong 2 phút tự đưa lên, tab "Nạp ảnh" kéo thả thư mục (SKU → SP/màu, WebP, bỏ trùng nhờ tên ảnh theo nội dung), lịch sử + "Quay lại" bản sao lưu ngay khi đang chạy (`VACUUM INTO` + `ATTACH`), mở bằng điện thoại cùng Wi-Fi (địa chỉ + QR), trang quản trị tự chạy ẩn khi bật máy + biểu tượng màn hình (đã cài trên máy shop). `src/tudong.js`; kiểm thử `tests/py/test_tu_dong.py` (9), `tests/test_admin.py` thêm Q1/Q4/Q5/Q7. Hướng dẫn người vận hành viết lại: `HUONG-DAN-NHANH.md`.
- ✅ **05/12/2026:** nền web theo hướng dẫn frontend-design (sân bóng ban đêm ở đầu trang, sọc cỏ nhạt); **T1** xem trước áo in tên số trên /dat-doi/ (`components/JerseyPreview.tsx`: màu áo theo tên màu, kiểu chữ đậm/viền/cổ điển, 5 màu chữ, cảnh báo chữ khó đọc, logo ngực trái/phải/giữa, mặt trước/sau; ghi vào tin nhắn + link đơn); **T3** tìm mẫu còn đủ hàng cho cả đội (nhập số áo theo size, người lớn/trẻ em, đủ hàng lên đầu, ghi thiếu size nào); **R1** chế độ chụp ảnh từng món trong tab Nạp ảnh (món tồn nhiều trước, tách theo màu, camera sau, ảnh tự vào đúng SP/màu). Facebook không thu thập được (chặn khi chưa đăng nhập; đề xuất Tải thông tin xuống); không thu thập ảnh từ web khác (bản quyền; thethao1a.vn chặn AI). Kiểm thử mới `tests/test_xem_ao.py`, `test_admin` thêm R1.
- ✅ **C3 trợ lý chọn đồ (05/12/2026, dùng skill senior-frontend + ui-ux-pro-max):** trang `/chon-do/` (`lib/chon-do.ts` lọc thuần, `components/ChonDo.tsx`): cần gì (8 nhu cầu) → cho ai (áo) → đội nào (áo CLB) → size còn hàng hoặc chiều cao/cân nặng (tra bảng size từng hãng; mẫu chưa có bảng ghi riêng) → tầm giá; mỗi lựa chọn ghi số mẫu còn hàng; thẻ kết quả chọn sẵn size (`Card` có `preset`); tóm tắt bấm để sửa; câu trả lời trên địa chỉ trang; không có mẫu → nút nới lựa chọn; hỏi shop câu viết sẵn (không mã SP). Lối vào: khối "Chưa biết chọn gì?" dưới Danh mục, menu "Chọn đồ" (1001–1180 px nút Zalo chỉ còn biểu tượng để menu không tràn), sitemap; bản HTML dự phòng chuyển `/chon-do/` về trang chủ. Sửa kèm: thẻ SP có tên nút riêng từng SP cho trình đọc màn hình ("Thêm vào giỏ: <tên>"); lỗi 404 tệp tải trước trang của Next 16 khi xuất tĩnh (`phang_rsc` trong `export_next.py`). Kiểm thử mới `tests/test_chon_do.py` (49 mục, đối chiếu products.json).
- ✅ **Nâng cấp giao diện E (05/12/2026, dùng các skill ui-ux-pro-max, senior-frontend, react-best-practices, webapp-testing):**
  - **Phông và nền:** phông tiêu đề Barlow Condensed 700 (kiểu chữ in trên áo đấu, có dấu; `--font-display`) cho tiêu đề lớn, giá, con số. Bỏ sọc cỏ ở nền trang (tạo vệt xám cắt ngang nội dung). Hình sân bóng dùng chung qua biến `--pitch`.
  - **Phần mở đầu:** số 238 viền mờ.
  - **Đầu trang con:** dải tối hình sân bóng (`components/PageHead.tsx`) cho chọn đồ, đặt đội, bảng size, 404.
  - **Thẻ SP:** màu/loại xếp một hàng vuốt ngang (mờ dần mép phải, ghi "N màu · kéo sang để xem hết"), không còn thẻ cao lệch. Nhãn "Sắp hết/Nổi bật" xếp dọc, không vỡ chữ trên điện thoại.
  - **Chuyển động:** di chuột thì thẻ, danh mục, lựa chọn trợ lý nổi lên và ảnh phóng nhẹ (tắt khi "giảm chuyển động"). Đầu trang có bóng khi cuộn (CSS scroll-timeline).
  - **Cách mua, chân trang:** số bước kiểu số áo nối bằng vạch; chân trang ba cột (Cửa hàng, Mua sắm, nút Zalo).
  - Rà mã React theo `react-best-practices`: không có lỗi đáng sửa.
- ⏭ **Tiếp theo:** chờ chủ shop duyệt M1–M4, M6, M9–M11; chờ chủ shop: tạo tài khoản Cloudflare + chạy lệnh ở mục 4 hướng dẫn (Q9), nạp ảnh 20–30 SP bán chạy (`nap-anh.bat`), đặt tên hiển thị cho 3 cặp trùng tên (Q11), tạo `.env` (Q7, Q13). Việc kỹ thuật còn lại trong BACKLOG (E8 mã QR…).
- Kiểm thử sau D1–D4 (web tĩnh Next 3702): test_all, test_feat, test_cards, test_mobile, test_giao_dien, test_a11y, test_seo đều 0 lỗi; pytest 28 đạt. Trước đó: pytest 28 bài đạt; test_seo 0 lỗi; 4 bài Playwright 0 lỗi trên web tĩnh Next (export_next + http.server 3602); trước đó: pytest 25 bài đạt (`py -m pytest`); `mvn test` 5 bài đạt (JDK/Maven di động ở `scratchpad/java`, có thể bị xóa — tải lại theo tests/README.md); 4 bài Playwright 0 lỗi trên Node 3000 và Next.js 3100.

## CHẾ ĐỘ TỰ CHỦ (từ 24/11/2026)
Chủ shop đã chuyển sang chế độ tự chủ tối đa: không dừng chờ duyệt; việc cần chủ shop quyết định ghi vào `QUESTIONS.md` (tạm chọn phương án an toàn) rồi làm tiếp. Danh sách việc và tiêu chí "xong khi…": `BACKLOG.md`. Nhãn bản ổn định trước đợt này: `on-dinh-2026-11-24-sau-sua-loi-dt`.
- **Đợt 1 (chạy song song 24/11 bị lỗi worktree + giới hạn lượt dùng, không có kết quả; nay làm tuần tự):** mỗi việc một nhánh `wf/…` (P1 Giày thể thao + pytest + đối chiếu Java; F nạp ảnh + quản trị; G nhập hàng an toàn; H Next.js xuất tĩnh; T axe/Lighthouse/CI; J hướng dẫn đưa lên mạng) + khảo sát sâu K1, ý tưởng K2, chép bảng size S1. Sau khi xong: gộp từng nhánh vào `dev`, chạy toàn bộ kiểm thử, cập nhật AUDIT/BACKLOG.
- **Đợt 2 (tiếp theo):** làm lại giao diện (hệ thống thiết kế) + chức năng mới cho khách trên bản chính.

## Đang ở đâu (cập nhật 24/11/2026, trước chế độ tự chủ)
- **Giai đoạn 0 – Khảo sát:** xong. Kết quả trong `AUDIT.md`, ảnh trong `screenshots/before/khao-sat-24-11/`.
- **Sửa lỗi bắt buộc (đợt 1, chủ shop yêu cầu trực tiếp):** xong. Xem mục "Đã xong".
- **Giai đoạn 1 – Đề xuất:** `PROPOSALS.md` đã lập. **ĐANG DỪNG CHỜ CHỦ SHOP DUYỆT.** Sau khi duyệt: lập `PLAN.md` theo đúng các mục được chọn, mỗi việc có tiêu chí "xong khi…".

## Đã xong
| Ngày | Việc | Kiểm thử |
|---|---|---|
| 24/11 | Khảo sát Giai đoạn 0 (`AUDIT.md`, 32 ảnh) | – |
| 24/11 | Điện thoại: lưới 2 cột, 20 SP mỗi lần + "Xem thêm", phần đầu gọn, danh mục vuốt ngang. SP đầu tiên 3.908 → 1.156 px; trang 119.543 → 8.458 px | test_mobile |
| 24/11 | Menu ☰ cho màn hình ≤ 1000 px | test_mobile |
| 24/11 | Tìm kiếm không dấu, tìm theo mã SKU, hãng, màu | test_mobile |
| 24/11 | Quay lại (nút Back, nút "← Tất cả sản phẩm") về đúng chỗ đang xem | test_mobile |
| 24/11 | Bỏ nút Zalo nổi che nút: điện thoại có thanh dưới "Nhắn Zalo / Giỏ hàng"; 861–1339 px nút Zalo trên thanh đầu trang; ≥ 1340 px nút nổi nằm ngoài vùng SP | test_mobile |
| 24/11 | Nút size, màu, +/−, đóng giỏ, chọn danh mục… ≥ 44 px | test_mobile |
| 24/11 | Giữ màu và size đã chọn trên thẻ khi sang trang chi tiết (và ngược lại); trang chi tiết chọn sẵn màu còn hàng | test_mobile, test_feat |
| 24/11 | Hỏi lại trước khi xóa giỏ hàng | test_feat, test_mobile |
| 24/11 | Vượt tồn kho: không chặn, cảnh báo + ghi chú trong tin nhắn (quyết định của chủ shop) | test_cards, test_mobile |
| 24/11 | Giờ mở cửa 8:00–21:00 hằng ngày: thanh trên, menu, Về shop, Cách mua, giỏ, trang chi tiết, chân trang | test_mobile |
| 24/11 | Giỏ hàng là hộp thoại: con trỏ vào giỏ, Tab quay vòng, giỏ đóng thì không Tab vào được; nhãn đọc màn hình cho nút giỏ, +/−, size | test_mobile |
| 24/11 | Trang quản trị: nút Đăng xuất hoạt động (`POST /api/admin/logout` cho máy chủ Node; dọn phiên hết hạn) | test_mobile |
| 24/11 | Chế độ tối: chữ trắng trên nút đỏ đạt 4,55:1 | test_mobile |
| 24/11 | Ảnh trước–sau: `screenshots/so-sanh.html` | – |

Bỏ dải "Mới cập nhật – Hàng đang có sẵn" (trùng với danh sách, nhãn "mới" không đúng). Danh sách sản phẩm nay nằm ngay sau danh mục.

## Kết quả kiểm thử gần nhất (24/11/2026) – đều "KẾT QUẢ: 0 lỗi"
| Nơi chạy | test_all | test_feat | test_cards | test_mobile (sáng + tối) |
|---|---|---|---|---|
| Máy chủ Node `localhost:3000` (dữ liệu mẫu sạch) | 0 | 0 | 0 | 0 (kèm phần đăng xuất quản trị) |
| Web tĩnh (xuất bằng `export_static.py`) | 0 | 0 | 0 | 0 |
| Next.js `localhost:3100` | 0 | 0 | 0 | 0 |

## Việc tiếp
1. Chờ chủ shop duyệt `PROPOSALS.md`, rồi lập `PLAN.md`.
2. Ba việc chủ shop đã yêu cầu, xếp "Làm ngay" trong PROPOSALS: công cụ nạp ảnh hàng loạt theo SKU; danh mục mới "Giày thể thao" (Python + Java + CLAUDE.md); trang bảng size (dữ liệu từ các bảng chủ shop gửi, chỗ nào thiếu để trống).
3. Thư mục `sport-shop-app/dist/` (bản để đưa lên hosting) **chưa xuất lại** theo giao diện mới. Lần bấm `cap-nhat-web.bat` tới sẽ tự xuất lại; hoặc chạy `npm start` rồi `python tools\daily_update.py --export-only`.

## Lỗi còn lại (chi tiết trong `AUDIT.md`)
- L14 địa chỉ lỗi mã hóa làm máy chủ Node báo 500 (nhẹ).
- L15 "Hỏi shop về sản phẩm này" chưa kèm tên sản phẩm.
- L16 link sản phẩm chia sẻ không hiện đúng sản phẩm; Google không đọc được từng sản phẩm.
- L17 trang quản trị bản Node nhận `.xlsx` nhưng báo lỗi chung chung.
- Chưa có pytest cho bộ đọc Excel Python; chưa có kiểm thử trang quản trị (ngoài đăng xuất). → Đã có: `tests/py/test_sapo_parser.py`, `tests/test_admin.py`.

## Lệnh tự kiểm tra
```
# 1) máy chủ Node với dữ liệu mẫu sạch (không đụng dữ liệu thật): đặt DATA_DIR sang thư mục tạm có seed-products.json
cd sport-shop-app && py tools/build_storefront.py && npm start
py tests/test_all.py http://localhost:3000      # tương tự test_feat, test_cards, test_mobile
# 2) web tĩnh
py tools/export_static.py --out <thư mục tạm> ; py -m http.server 8098 --directory <thư mục tạm> ; chạy 4 bài với http://localhost:8098
# 3) Next.js (TẮT máy chủ cũ trước khi build)
cd sport-shop-next/frontend && rm -rf .next && npm run build && npx next start -p 3100 ; chạy 4 bài với http://localhost:3100
# 4) ảnh trước–sau: mở screenshots/so-sanh.html
```
Trên máy này lệnh Python là `py` (hoặc `python` trong cửa sổ mở sau khi cài Python).

## Cần hỏi chủ shop
- Duyệt `PROPOSALS.md` (chọn mục nào làm).
- Thư mục ảnh sản phẩm cụ thể (ví dụ `D:\anh-san-pham`) khi đã gom xong 20–30 sản phẩm bán chạy.
- Bảng size giày (chưa có trong các bảng đã gửi), bảng size cho các hãng khác đang bán (Wika, Mira, Peace Max, CV, HD Sport…), nếu có.
- Thẻ tích điểm (mỗi 100k một ô, quà theo số ô): có muốn ghi lên web không, và áp dụng thế nào cho khách đặt qua web.
- Tạo tệp `sport-shop-app/.env` với mật khẩu quản trị mạnh (để nút cập nhật nhập được Excel).

---
## Ghi chú cũ

### Next.js 16 và cảnh báo PostCSS
Đã nâng `sport-shop-next/frontend` lên Next.js 16.4.6 (24/11/2026), `npm audit` 0 lỗi; nhãn trước khi nâng: `ban-on-dinh-2026-11-24`, sau khi nâng: `ban-on-dinh-next16`. Cảnh báo PostCSS (GHSA-6g55-p6wh-862q, GHSA-r28c-9q8g-f849, GHSA-qx2v-qp2m-jg93, GHSA-fxqj-rqcc-2cmp) chỉ ở Next.js 15 và chỉ chạy lúc build; web tĩnh đang bán không dùng npm nên không bị ảnh hưởng.

### Công cụ trên máy (24/11/2026)
| Công cụ | Tình trạng | Cần cho việc gì |
|---|---|---|
| Node.js | Có (v26) | Trang quản trị, build Next.js |
| Python | Đã cài 3.15.2, có pandas, openpyxl, pillow, playwright | Bắt buộc cho cập nhật hằng ngày |
| Java 21 + Maven | Chưa cài (lần trước dùng bản di động trong thư mục tạm) | Backend Spring Boot, đối chiếu `SapoParser` |
| Docker Desktop | Bị treo | Backend + PostgreSQL |

`python tools\daily_update.py --export-only` chạy được; đọc file Sapo thật 14/11/2026 ra đúng 175 SP, 953 phiên bản, bỏ 68 phiên bản giá 0. Chromium của Playwright ở `C:\Users\Admin\AppData\Local\ms-playwright`.
