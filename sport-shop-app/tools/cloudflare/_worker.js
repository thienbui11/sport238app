/* Đếm lượt truy cập web (chủ shop yêu cầu 26/12/2026). Chạy trên Cloudflare Pages, chỉ cho đường dẫn /api/luot (xem _routes.json);
   mọi trang khác vẫn là web tĩnh. export_next.py chép tệp này vào thư mục đưa lên mạng.
   Số lưu trong kho D1 nối với dự án bằng tên LUOT; mỗi ngày một dòng (ngày, số lượt), không lưu gì về khách.
   POST = cộng một lượt rồi xem; GET = chỉ xem (thêm "tu": ngày bắt đầu đếm). Chưa nối kho hoặc kho lỗi thì trả {"thieu": …} và web tự ẩn dòng này. */
const BANG = "CREATE TABLE IF NOT EXISTS luot (ngay TEXT PRIMARY KEY, so INTEGER NOT NULL) WITHOUT ROWID";
const CONG = "INSERT INTO luot (ngay, so) VALUES (?1, 1) ON CONFLICT (ngay) DO UPDATE SET so = so + 1";
const XEM = `SELECT COALESCE(SUM(CASE WHEN ngay = ?1 THEN so END), 0) AS ngay, COALESCE(SUM(CASE WHEN ngay >= ?2 THEN so END), 0) AS tuan,
  COALESCE(SUM(CASE WHEN ngay >= ?3 THEN so END), 0) AS thang, COALESCE(SUM(CASE WHEN ngay >= ?4 THEN so END), 0) AS nam,
  (SELECT MIN(ngay) FROM luot) AS tu
  FROM luot WHERE ngay >= MIN(?2, ?4) AND ngay <= ?1`;
const MAY = /(?<!cu)bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i;

// (điện thoại hiệu CUBOT là khách thật, không phải máy tự động)
/** Ngày hôm nay, thứ Hai tuần này, đầu tháng, đầu năm theo giờ Việt Nam (UTC+7), dạng 2026-12-26 */
function moc() {
  const d = new Date(Date.now() + 7 * 3600e3), ngay = d.toISOString().slice(0, 10);
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return [ngay, d.toISOString().slice(0, 10), ngay.slice(0, 8) + "01", ngay.slice(0, 5) + "01-01"];
}

const tra = (kq, status = 200) => new Response(JSON.stringify(kq), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

// Kho nối với dự án: tên đúng là LUOT, gõ tên khác cũng nhận (dự án chỉ có một kho)
const khoCua = (env) => env.LUOT ?? Object.entries(env).find(([k, v]) => k !== "ASSETS" && typeof v?.prepare === "function" && typeof v?.batch === "function")?.[1];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/luot") return env.ASSETS.fetch(req);
    if (req.method !== "GET" && req.method !== "POST") return tra({}, 405);
    const kho = khoCua(env);
    if (!kho) return tra({ thieu: "chua-noi-kho" });
    // Chỉ cộng khi chính trang web gọi, và không phải máy tìm kiếm
    const cong = req.method === "POST" && req.headers.get("Origin") === url.origin && !MAY.test(req.headers.get("User-Agent") ?? "bot");
    const m = moc(), lam = async () => {
      const cau = [kho.prepare(XEM).bind(...m)];
      if (cong) cau.unshift(kho.prepare(CONG).bind(m[0]));
      return (await kho.batch(cau)).at(-1).results[0];
    };
    try {
      try { return tra(await lam()); }
      catch (e) {
        if (!/no such table/i.test(String(e?.message))) throw e;
        await kho.prepare(BANG).run();      // kho mới tinh: tạo bảng rồi làm lại
        return tra(await lam());
      }
    } catch (e) { console.error("Đếm lượt lỗi:", e?.message); return tra({ thieu: "kho-loi" }); }
  },
};
