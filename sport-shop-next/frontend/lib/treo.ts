/* Chọn áo treo lên giá ở đầu trang chủ: áo CÒN HÀNG thật, màu thật, càng khác màu nhau càng tốt.
   Tính lúc xuất web nên cùng dữ liệu luôn ra cùng một giá áo. */
import { colorStock, hexesIn, money, type Product } from "./shop";

/** color: tên màu để ghi lên mác (trống khi mẫu chỉ có một màu) · c: đúng tên màu trong dữ liệu, để mở trang chi tiết ra đúng áo này */
export type AoTreo = { id: string; name: string; color: string; c: string; price: string; sizes: string[]; c1: string; c2?: string };
const LOAI = ["Quần áo CLB/Đội tuyển", "Quần áo không logo", "Quần áo trẻ em"];
const TUONG = "#7d0f24";                                  // màu tường: áo gần màu này sẽ chìm nên không chọn
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const xa = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot((x[0] - y[0]) * 0.8, x[1] - y[1], (x[2] - y[2]) * 0.9); };

export function chonTreo(ps: Product[], n = 9): AoTreo[] {
  const ung = ps.filter((p) => LOAI.includes(p.cat) && p.stock > 0 && !/quan (?!ao)|vo |tat /.test(p.key.slice(0, 12)))
    .flatMap((p) => p.colors.map((c) => ({ p, c, hx: hexesIn(c).length ? hexesIn(c) : hexesIn(p.name) })))
    .filter((x) => x.hx.length && colorStock(x.p, x.c) > 0 && xa(x.hx[0], TUONG) > 70)
    .map((x) => ({ ...x, sizes: x.p.sizes.filter((s) => s && x.p.variants.some((v) => v.color === x.c && v.size === s && v.stock > 0)) }))
    .filter((x) => x.sizes.length > 0)
    .sort((a, b) => Number(b.p.feat) - Number(a.p.feat) || b.sizes.length - a.sizes.length || colorStock(b.p, b.c) - colorStock(a.p, a.c) || (a.p.id < b.p.id ? -1 : 1));
  const ra: typeof ung = [];
  while (ra.length < n) {
    // mẫu tiếp theo: mẫu chưa treo, màu khác xa nhất với các áo đã treo
    let best: (typeof ung)[number] | null = null, bd = -1;
    for (const x of ung) {
      if (ra.some((r) => r.p.id === x.p.id)) continue;
      const d = ra.length ? Math.min(...ra.map((r) => xa(r.hx[0], x.hx[0]) + 0.25 * xa(r.hx[1] ?? r.hx[0], x.hx[1] ?? x.hx[0]))) : 1;
      if (d > bd + 0.01) { bd = d; best = x; }
    }
    if (!best) break;
    ra.push(best);
  }
  // áo đầu tiên (nhiều size nhất) đứng giữa giá, các áo sau xếp dần ra hai bên
  const hang: typeof ung = [];
  ra.forEach((x, i) => (i % 2 ? hang.push(x) : hang.unshift(x)));
  return hang.map(({ p, c, hx, sizes }) => {
    const gia = Math.min(...p.variants.filter((v) => v.color === c && v.stock > 0).map((v) => v.price));
    return { id: p.id, name: p.name, color: p.colors.length > 1 ? c : "", c, price: money(gia), sizes, c1: hx[0], c2: hx[1] };
  });
}
