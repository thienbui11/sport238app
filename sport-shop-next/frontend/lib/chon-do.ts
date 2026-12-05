/* C3: trợ lý chọn đồ (chủ shop duyệt). Hỏi lần lượt: cần gì → cho ai → đội nào → size → tầm giá, rồi lọc hàng CÒN HÀNG đúng size.
   Chỉ tra dữ liệu có sẵn (danh mục, tồn kho, bảng size của hãng); không đoán, không dùng AI.
   Không hỏi "đá sân gì": tên giày trong Sapo không ghi loại sân. */
import { clubsOf, CLUBS, type Club } from "./clubs";
import { fold, PRICE_RANGES, sizeKey, type Product } from "./shop";
import { advise, brandFor } from "./sizes";

export type NeedId = "ao-clb" | "ao-tron" | "giay-da" | "giay-tt" | "vo" | "phu-kien" | "cau-long" | "cup";
export type Need = { id: NeedId; label: string; sub: string; cat: string; ao?: boolean; giay?: boolean; club?: boolean };
export const NEEDS: Need[] = [
  { id: "ao-clb", label: "Áo đội bóng yêu thích", sub: "Áo CLB, đội tuyển", cat: "Quần áo CLB/Đội tuyển", ao: true, club: true },
  { id: "ao-tron", label: "Áo không logo", sub: "Áo đá đội, in tên số", cat: "Quần áo không logo", ao: true },
  { id: "giay-da", label: "Giày đá bóng", sub: "Xem tồn kho từng size giày", cat: "Giày bóng đá", giay: true },
  { id: "giay-tt", label: "Giày thể thao", sub: "Giày tập, giày đi hằng ngày", cat: "Giày thể thao", giay: true },
  { id: "vo", label: "Vớ, tất", sub: "Vớ ống đồng, tất", cat: "Vớ/tất ống đồng" },
  { id: "phu-kien", label: "Phụ kiện thể thao", sub: "Đồ dùng tập luyện, thi đấu", cat: "Phụ kiện thể thao" },
  { id: "cau-long", label: "Đồ cầu lông", sub: "Cầu lông", cat: "Cầu lông" },
  { id: "cup", label: "Cờ, cúp, huy chương", sub: "Cho giải đấu, đội nhóm", cat: "Cờ, Cúp, Huy Chương" },
];
export const KIDS_CAT = "Quần áo trẻ em";
export const needOf = (id?: string) => NEEDS.find((n) => n.id === id);

/** Câu trả lời. size: size khách chọn ("" = bỏ qua) · cao/nang: gợi ý theo bảng size · gia: mã khoảng giá ("" = giá nào cũng được) */
export type Ans = { can?: NeedId; ai?: "lon" | "nho"; doi?: string; size?: string; cao?: number; nang?: number; gia?: string };
export type StepId = "can" | "ai" | "doi" | "size" | "gia";

/** Các câu cần hỏi với nhu cầu đã chọn */
export function stepsFor(a: Ans): StepId[] {
  const n = needOf(a.can);
  if (!n) return ["can"];
  return ["can", ...(n.ao ? ["ai" as const] : []), ...(n.club ? ["doi" as const] : []), ...(n.ao || n.giay ? ["size" as const] : []), "gia"];
}
/** Câu này đã trả lời chưa */
export const answered = (a: Ans, s: StepId) =>
  s === "can" ? !!needOf(a.can) : s === "ai" ? !!a.ai : s === "doi" ? a.doi !== undefined : s === "size" ? a.size !== undefined || !!(a.cao && a.nang) : a.gia !== undefined;

const kids = (a: Ans) => !!needOf(a.can)?.ao && a.ai === "nho";
/** Danh mục cần tìm: áo cho trẻ em nằm ở danh mục "Quần áo trẻ em" */
export const catOf = (a: Ans) => (kids(a) ? KIDS_CAT : needOf(a.can)?.cat ?? "");

/** Hàng còn của danh mục (và đội, nếu đã chọn) */
export function poolOf(ps: Product[], a: Ans): Product[] {
  const cat = catOf(a);
  return ps.filter((p) => p.cat === cat && p.stock > 0 && (!a.doi || clubsOf(p.title, p.name).some((c) => c.q === a.doi)));
}
/** Các đội đang có áo còn hàng (để khách bấm chọn), nhiều mẫu xếp trước */
export function clubsIn(ps: Product[], a: Ans): [Club, number][] {
  const pool = poolOf(ps, { ...a, doi: undefined });
  return CLUBS.map((c) => [c, pool.filter((p) => clubsOf(p.title, p.name).includes(c)).length] as [Club, number]).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
}

/** Size hợp lệ để khách bấm (bỏ size nhập lộn trong Sapo như "S-Hồng") */
const SIZE_RE = { lon: /^(XS|S|M|L|XL|XXL|XXXL|[2-6]XL)$/, nho: /^\d{1,2}$/, giay: /^\d{2}$/ };
export function sizeKind(a: Ans): keyof typeof SIZE_RE | null {
  const n = needOf(a.can);
  return n?.giay ? "giay" : n?.ao ? (a.ai === "nho" ? "nho" : "lon") : null;
}
const ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const rank = (s: string) => (/^\d+$/.test(s) ? +s : ORDER.includes(s) ? 100 + ORDER.indexOf(s) : /^[2-6]XL$/.test(s) ? 104 + +s[0] : sizeKey(s));
/** Size đang còn hàng trong nhóm hàng, kèm số mẫu còn size đó */
export function sizesIn(ps: Product[], a: Ans): [string, number][] {
  const k = sizeKind(a);
  if (!k) return [];
  const n = new Map<string, number>();
  for (const p of poolOf(ps, a)) for (const s of new Set(p.variants.filter((v) => v.stock > 0 && SIZE_RE[k].test(v.size)).map((v) => v.size))) n.set(s, (n.get(s) ?? 0) + 1);
  return [...n].sort((x, y) => rank(x[0]) - rank(y[0]));
}
/** "XXL" = "2XL", "XXXL" = "3XL" (bảng size hãng và Sapo ghi khác nhau) */
const canon = (s: string) => { const t = s.trim().toUpperCase(); return t === "2XL" ? "XXL" : t === "3XL" ? "XXXL" : t; };
export const sameSize = (x: string, y: string) => canon(x) === canon(y);

const inRange = (gia: string | undefined, price: number) => { const r = PRICE_RANGES.find((x) => x.id === gia); return !r || (price >= r.lo && price <= r.hi); };

export type Hit = { p: Product; size?: string; color?: string; note?: string };
/** Size gợi ý cho một sản phẩm theo bảng size của hãng; undefined = hãng chưa có bảng / số đo ngoài bảng */
function advisedSizes(p: Product, a: Ans): string[] | undefined {
  const b = brandFor(p.brand, p.name);
  const charts = (b?.bang ?? []).filter((c) => c.doi_tuong === (kids(a) ? "tre-em" : "nguoi-lon"));
  if (!charts.length) return undefined;
  // hãng có nhiều bảng theo mẫu: ưu tiên bảng có tên mẫu trong tên sản phẩm
  const own = charts.filter((c) => c.mau && c.mau !== b!.ten && fold(p.name).includes(fold(c.mau)));
  const out = [...new Set((own.length ? own : charts).map((c) => advise(c, a.cao!, a.nang!)).filter((r) => r.ok && r.size).map((r) => r.size!))];
  return out.length ? out : undefined;
}
/** Kết quả: hits (còn hàng đúng size, đúng tầm giá) và noChart (chưa gợi ý được size: hãng chưa có bảng hoặc số đo ngoài bảng) */
export function findItems(ps: Product[], a: Ans): { hits: Hit[]; noChart: Product[] } {
  const byChart = !a.size && !!(a.cao && a.nang);
  const hits: Hit[] = [], noChart: Product[] = [];
  for (const p of poolOf(ps, a)) {
    const ok = (size?: string) => p.variants.filter((v) => v.stock > 0 && inRange(a.gia, v.price) && (!size || sameSize(v.size, size)));
    if (!ok().length) continue;
    let want: string[] | undefined = a.size ? [a.size] : undefined;
    if (byChart) { want = advisedSizes(p, a); if (!want) { noChart.push(p); continue; } }
    if (!want) { hits.push({ p }); continue; }
    const size = want.find((s) => ok(s).length);
    if (!size) continue;
    const vs = ok(size), color = (vs.find((v) => v.color === p.colors.find((c) => vs.some((x) => x.color === c))) ?? vs[0]).color;
    hits.push({ p, size: vs[0].size, color, note: byChart ? `Gợi ý size ${vs[0].size} theo bảng size của hãng` : undefined });
  }
  const byName = new Intl.Collator("vi", { sensitivity: "base", numeric: true }).compare;
  hits.sort((x, y) => Number(y.p.feat) - Number(x.p.feat) || byName(x.p.name, y.p.name));
  noChart.sort((x, y) => byName(x.name, y.name));
  return { hits, noChart };
}
/** Số mẫu ở mỗi tầm giá (với các câu trả lời trước đó) */
export const countAt = (ps: Product[], a: Ans, gia: string) => findItems(ps, { ...a, gia }).hits.length;

/** Tóm tắt lựa chọn, dùng cho dòng tóm tắt và câu hỏi gửi shop */
export function describe(a: Ans): Partial<Record<StepId, string>> {
  const n = needOf(a.can), r = PRICE_RANGES.find((x) => x.id === a.gia);
  return {
    can: n?.label,
    ai: n?.ao ? (a.ai === "nho" ? "Trẻ em" : a.ai === "lon" ? "Người lớn" : undefined) : undefined,
    doi: n?.club && a.doi !== undefined ? (a.doi ? CLUBS.find((c) => c.q === a.doi)?.name ?? a.doi : "Đội nào cũng được") : undefined,
    size: a.size ? `Size ${a.size}` : a.cao && a.nang ? `Cao ${a.cao} cm, nặng ${a.nang} kg` : a.size === "" ? "Chưa rõ size" : undefined,
    gia: r ? r.label : a.gia === "" ? "Giá nào cũng được" : undefined,
  };
}
/** Câu hỏi gửi shop khi chưa có mẫu ưng ý (không ghi mã sản phẩm) */
export function askText(a: Ans, total: number, url: string) {
  const d = describe(a);
  const parts = [d.can?.toLowerCase(), d.ai && `cho ${d.ai.toLowerCase()}`, a.doi && d.doi && `đội ${d.doi}`, d.size && d.size !== "Chưa rõ size" && d.size.replace(/^Size/, "size").replace(/^Cao/, "cao"), d.gia && d.gia !== "Giá nào cũng được" && `tầm giá ${d.gia.toLowerCase()}`].filter(Boolean);
  return `Shop ơi, mình đang tìm ${parts.join(", ")}.${total ? ` Web gợi ý ${total} mẫu, shop tư vấn thêm giúp mình nhé.` : " Shop còn mẫu nào phù hợp không ạ?"}\n${url}`;
}

/* ---------- lưu câu trả lời trên địa chỉ trang (gửi link, quay lại từ trang sản phẩm) ---------- */
export function toQuery(a: Ans) {
  const q = new URLSearchParams();
  if (a.can) q.set("can", a.can);
  if (a.ai) q.set("ai", a.ai);
  if (a.doi !== undefined) q.set("doi", a.doi);
  if (a.size !== undefined) q.set("size", a.size);
  if (a.cao && a.nang) { q.set("cao", String(a.cao)); q.set("nang", String(a.nang)); }
  if (a.gia !== undefined) q.set("gia", a.gia);
  return q.toString();
}
export function fromQuery(s: string): Ans {
  const q = new URLSearchParams(s), a: Ans = {};
  const n = needOf(q.get("can") ?? "");
  if (!n) return a;
  a.can = n.id;
  if (n.ao && (q.get("ai") === "lon" || q.get("ai") === "nho")) a.ai = q.get("ai") as "lon" | "nho";
  if (n.club && q.has("doi")) { const d = q.get("doi")!; if (!d || CLUBS.some((c) => c.q === d)) a.doi = d; }
  if (n.ao || n.giay) {
    const cao = Number(q.get("cao")), nang = Number(q.get("nang"));
    if (q.has("size") && /^[\w-]{0,6}$/.test(q.get("size")!)) a.size = q.get("size")!;
    else if (n.ao && validBody(cao, nang)) { a.cao = cao; a.nang = nang; }
  }
  if (q.has("gia") && (q.get("gia") === "" || PRICE_RANGES.some((r) => r.id === q.get("gia")))) a.gia = q.get("gia")!;
  return a;
}
export const validBody = (cao: number, nang: number) => cao >= 60 && cao <= 230 && nang >= 8 && nang <= 200;
