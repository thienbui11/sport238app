// Hai cách chạy:
// 1) Xuất WEB TĨNH (XUAT_TINH=1, dùng cho cửa hàng thật): mỗi sản phẩm một trang HTML riêng trong thư mục out/,
//    dữ liệu lấy lúc build từ trang quản trị (API_URL). Chạy bằng sport-shop-app/tools/export_next.py.
// 2) Máy chủ Next (next start): API_URL để trống = đọc data/products.json; có API_URL = lấy dữ liệu từ backend và dùng được /admin.
const api = process.env.API_URL;
const tinh = process.env.XUAT_TINH === "1";
// M12: link hồ sơ Google Maps của shop và link nhận đánh giá (đặt trong sport-shop-app/.env khi đã có; để trống thì không hiện)
const env = { GOOGLE_MAPS_URL: process.env.GOOGLE_MAPS_URL ?? "", GOOGLE_REVIEW_URL: process.env.GOOGLE_REVIEW_URL ?? "" };

/** @type {import('next').NextConfig} */
export default tinh
  ? { output: "export", trailingSlash: true, images: { unoptimized: true }, env }
  : {
      env,
      async rewrites() {
        const r = [{ source: "/admin", destination: "/admin/index.html" }];
        if (api) r.push({ source: "/api/:path*", destination: `${api}/api/:path*` }, { source: "/uploads/:path*", destination: `${api}/uploads/:path*` });
        return r;
      },
    };
