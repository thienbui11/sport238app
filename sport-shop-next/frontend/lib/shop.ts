import raw from "../data/products.json";
import rawImages from "../data/images.json";

/** 9 danh mục của web. Thứ tự và biểu tượng (SVG trong components/Icons.tsx) sửa ở đây. Tên phải khớp với tên danh mục trong dữ liệu.
 *  Thứ tự (chủ shop yêu cầu 24/11/2026): quần áo, giày trước; Cờ, Cúp, Huy Chương sau. */
export type CatIconName = "trophy" | "boot" | "sneaker" | "jersey" | "tee" | "kids" | "bag" | "sock" | "shuttle";
export const CATEGORIES: readonly { name: string; icon: CatIconName }[] = [
  { name: "Quần áo CLB/Đội tuyển", icon: "jersey" },
  { name: "Quần áo không logo", icon: "tee" },
  { name: "Quần áo trẻ em", icon: "kids" },
  { name: "Giày bóng đá", icon: "boot" },
  { name: "Giày thể thao", icon: "sneaker" },
  { name: "Cờ, Cúp, Huy Chương", icon: "trophy" },
  { name: "Phụ kiện thể thao", icon: "bag" },
  { name: "Vớ/tất ống đồng", icon: "sock" },
  { name: "Cầu lông", icon: "shuttle" },
];
export const ICON_OF: Record<string, CatIconName> = Object.fromEntries(CATEGORIES.map((c) => [c.name, c.icon]));
/** Danh mục mà khách cần chọn size */
/** Chủ shop yêu cầu 25/11/2026: áo CLB/Đội tuyển HẾT HÀNG tạm ẩn khỏi danh sách, tìm kiếm, sitemap (trang riêng vẫn mở được bằng link cũ).
 *  Danh mục khác: hàng hết xếp sau hàng còn (xem Storefront). Có hàng lại là tự hiện. */
export const HIDE_WHEN_OUT = ["Quần áo CLB/Đội tuyển"];
export const listed = (p: { cat: string; stock: number }) => !(HIDE_WHEN_OUT.includes(p.cat) && p.stock <= 0);
export const NEED_SIZE = ["Giày bóng đá", "Giày thể thao", "Quần áo CLB/Đội tuyển", "Quần áo không logo", "Quần áo trẻ em"];

/** Nhận cả tên ("Sport238") lẫn đường dẫn đầy đủ ("https://www.facebook.com/Sport238"), luôn trả về tên trang */
export function fbUser(v: string): string {
  v = (v ?? "").trim();
  const m = v.match(/(?:facebook\.com|fb\.com|m\.me)\/(?:profile\.php\?id=)?([^/?#&\s]+)/i);
  return (m ? m[1] : v).replace(/^@/, "");
}

export const DEFAULT_SITE = {
  name: "SPORT 238",
  zalo: "0962374770",
  messenger: fbUser(process.env.NEXT_PUBLIC_MESSENGER_USER ?? "Sport238"),
  address: "238 ấp Thuận Điền, xã Phú Túc, tỉnh Vĩnh Long (Ngã 3 KCN An Hiệp)",
};
export type Site = typeof DEFAULT_SITE;
/** Giờ mở cửa (ghi ở nhiều chỗ) */
export const HOURS = { time: "8:00–21:00", days: "tất cả các ngày trong tuần" };
/** Số sản phẩm hiện mỗi lần; bấm "Xem thêm" để hiện tiếp */
export const PAGE = 20;
/** B2: giá in tên + số áo đội mỗi bộ (chủ shop xác nhận 24/11/2026); dưới 5 bộ: shop báo giá. Xếp từ mốc cao xuống. */
export const PRINT_PRICES = [{ min: 10, price: 10_000 }, { min: 5, price: 15_000 }];
/** A6: khoảng giá để lọc (chọn theo dữ liệu thật: giá thấp nhất mỗi SP, trung vị khoảng 120.000đ) */
export const PRICE_RANGES = [
  { id: "duoi-100", label: "Dưới 100.000đ", lo: 0, hi: 99_999 },
  { id: "100-150", label: "100.000đ – 150.000đ", lo: 100_000, hi: 149_999 },
  { id: "150-200", label: "150.000đ – 200.000đ", lo: 150_000, hi: 199_999 },
  { id: "200-400", label: "200.000đ – 400.000đ", lo: 200_000, hi: 399_999 },
  { id: "tren-400", label: "Từ 400.000đ", lo: 400_000, hi: Number.POSITIVE_INFINITY },
];
/** Không chặn khi vượt tồn kho (tồn trên web có thể chưa kịp cập nhật): vẫn cho thêm, cảnh báo rõ */
export const OVER = "Số lượng vượt tồn kho trên web, shop sẽ kiểm tra lại khi chốt đơn";
/** Bỏ dấu tiếng Việt để tìm kiếm: "Giày" -> "giay", "Đỏ" -> "do" */
export const fold = (s: string) => (s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
/** Câu khẩu hiệu của shop (chủ shop đặt 24/11/2026) */
export const SLOGAN = "Áo bóng đá đẹp, chọn size vừa ý, đặt ngay tại Sport 238!";
/** Link Messenger điền sẵn tin nhắn (tham số text của m.me – tài liệu Meta), chỉ dùng trên điện thoại. Zalo không có cách điền sẵn từ web.
 *  Link quá dài thì bỏ phần điền sẵn (khách dán đơn đã sao chép). */
export const mText = (url: string, t: string) => {
  if (!t) return url;
  const u = `${url}?text=${encodeURIComponent(t)}`;
  return u.length <= 8000 ? u : url;
};
/** M12: hồ sơ Google Maps (Google Business Profile) của shop – chỉ nhận link https, để trống thì dùng tìm theo địa chỉ */
const httpsOnly = (u?: string) => { const t = (u ?? "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(t) ? t : ""; };
export const GOOGLE_MAPS_URL = httpsOnly(process.env.GOOGLE_MAPS_URL);
export const GOOGLE_REVIEW_URL = httpsOnly(process.env.GOOGLE_REVIEW_URL);
/** Số của trang shop trên Facebook (m.me/Sport238 chuyển tới …/t/<số này>); trang khác thì dùng tên trang */
const MA_TRANG: Record<string, string> = { sport238: "448647705159619" };
export const links = (s: Site) => ({
  zalo: `https://zalo.me/${s.zalo}`,
  /** Điện thoại: mở ứng dụng Messenger */
  messenger: `https://m.me/${s.messenger}`,
  /** Máy tính: m.me chuyển sang messenger.com, nơi bắt đăng nhập riêng dù đã đăng nhập Facebook → mở thẳng khung chat trên facebook.com */
  chatMay: `https://www.facebook.com/messages/t/${MA_TRANG[s.messenger.toLowerCase()] ?? s.messenger}`,
  page: `https://www.facebook.com/${s.messenger}`,
  map: GOOGLE_MAPS_URL || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`,
});

export type Variant = { id: string; sku: string; size: string; color: string; price: number; stock: number };
export type Product = {
  id: string; name: string; title: string; cat: string; brand: string; desc: string; feat: boolean;
  variants: Variant[]; colors: string[]; sizes: string[]; min: number; max: number; stock: number;
  images: Record<string, string[]>;
  /** chuỗi không dấu để tìm: tên, hãng, danh mục, mã, màu */
  key: string;
};

type ApiVariant = { id: string; sku?: string; option1: string; option2: string; price: number; inventory_quantity: number };
type ApiProduct = { id: string; title: string; display_title?: string; description?: string; category?: string; vendor: string; featured?: boolean; variants: ApiVariant[] };
type ApiCatalog = { products: ApiProduct[]; images?: Record<string, string[]>; updated?: string };

const API = process.env.API_URL;

async function load<T>(path: string, fallback: T): Promise<T> {
  if (!API) return fallback;
  try {
    const r = await fetch(API + path, { next: { revalidate: 60 } });
    return r.ok ? ((await r.json()) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function getSite(): Promise<Site> {
  const c = await load<{ shopName?: string; zaloPhone?: string; messengerUser?: string } | null>("/api/config", null);
  if (!c) return DEFAULT_SITE;
  return {
    ...DEFAULT_SITE,
    name: c.shopName || DEFAULT_SITE.name,
    zalo: (c.zaloPhone || DEFAULT_SITE.zalo).replace(/\s+/g, ""),
    messenger: fbUser(c.messengerUser || "") || DEFAULT_SITE.messenger,
  };
}

const uniq = <T,>(a: T[]) => a.filter((x, i) => a.indexOf(x) === i);
const ADULT = ["S", "M", "L", "XL", "XXL", "XXXL", "XXXXL"];
/** Thứ tự size: số (trẻ em, giày) → S, M, L, XL (2XL = XXL, 3XL = XXXL…) */
/** Cùng một size mà Sapo ghi hai kiểu: "2XL" = "XXL", "XXXL" = "3XL", "XXXXL" = "4XL" */
export const sizeChung = (s: string) => { const t = s.trim().toUpperCase(); return ({ "2XL": "XXL", XXXL: "3XL", XXXXL: "4XL" } as Record<string, string>)[t] ?? (/^[\dXSML]+$/.test(t) ? t : s.trim()); };
export const sameSize = (x: string, y: string) => sizeChung(x) === sizeChung(y);
/** Giá có nằm trong khoảng đang lọc không (không lọc thì luôn đúng) */
export const trongGia = (gia: string | undefined, price: number) => { const r = PRICE_RANGES.find((x) => x.id === gia); return !r || (price >= r.lo && price <= r.hi); };
export const sizeKey = (s: string) => { const n = /^(\d)XL$/i.exec(s); return !isNaN(+s) ? +s : n ? 102 + +n[1] : 100 + ADULT.indexOf(s); };

/** Dữ liệu công khai đúng như GET /api/products. Chỉ giữ các trường được phép (không bao giờ có giá nhập, giá vốn, giá buôn). */
export async function getPublicCatalog(): Promise<ApiCatalog & { images: Record<string, string[]>; updated: string }> {
  const d = await load<ApiCatalog>("/api/products", raw as unknown as ApiCatalog);
  return {
    products: d.products.map((x) => ({
      id: x.id, title: x.title, display_title: x.display_title, description: x.description, category: x.category, vendor: x.vendor, featured: x.featured,
      variants: x.variants.map((v) => ({ id: v.id, sku: v.sku, option1: v.option1, option2: v.option2, price: v.price, inventory_quantity: v.inventory_quantity })),
    })),
    images: { ...(rawImages as Record<string, string[]>), ...(d.images ?? {}) },
    updated: process.env.CAP_NHAT_NGAY || d.updated || "",
  };
}

type Base = Pick<Product, "id" | "name" | "title" | "cat" | "brand" | "desc" | "feat" | "variants" | "images">;
/** Chuỗi để tìm: không dấu, chỉ còn chữ và số, cách nhau một dấu cách */
export const chuTim = (s: string) => fold(s).replace(/[^a-z0-9]+/g, " ").trim();
/** Cách gọi khác của khách ("đồ đá banh", "áo bóng đá"), để tìm ra đúng danh mục */
const GOI_KHAC: Record<string, string> = { "Quần áo CLB/Đội tuyển": "đồ bóng đá đá banh", "Quần áo không logo": "đồ bóng đá đá banh", "Quần áo trẻ em": "đồ bóng đá đá banh", "Giày bóng đá": "đồ đá banh" };
/** Tính các trường suy ra (màu, size, giá thấp/cao, tồn, chuỗi tìm kiếm) – dùng chung cho máy chủ và trình duyệt */
function build(b: Base): Product {
  const prices = b.variants.map((v) => v.price), colors = uniq(b.variants.map((v) => v.color));
  return {
    ...b, key: chuTim([b.name, b.title, b.brand, b.cat, GOI_KHAC[b.cat] ?? "", b.id, ...b.variants.map((v) => v.sku), ...colors].join(" ")),
    colors, sizes: uniq(b.variants.map((v) => v.size)).sort((a, c) => sizeKey(a) - sizeKey(c)),
    min: Math.min(...prices), max: Math.max(...prices), stock: b.variants.reduce((a, v) => a + v.stock, 0),
  };
}
const imagesOf = (imgs: Record<string, string[]>, id: string) => Object.fromEntries(Object.entries(imgs).filter(([k]) => k === id || k.startsWith(id + ":")));

export async function getCatalog(): Promise<{ products: Product[]; updated: string }> {
  const d = await getPublicCatalog();
  const products = d.products.map((x) => build({
    id: x.id, name: x.display_title || x.title, title: x.title, cat: x.category && ICON_OF[x.category] ? x.category : "Phụ kiện thể thao",
    brand: x.vendor, desc: x.description ?? "", feat: !!x.featured,
    variants: x.variants.map((v) => ({ id: v.id, sku: v.sku || v.id, size: v.option1, color: v.option2, price: v.price, stock: Math.max(0, v.inventory_quantity) })),
    images: imagesOf(d.images, x.id),
  }));
  return { products, updated: d.updated ?? "" };   // d.updated đã tính cả CAP_NHAT_NGAY
}

/** Dạng gọn để gửi danh sách sản phẩm xuống trình duyệt (trang chủ): nhỏ hơn khoảng 4 lần, trang tải và chạy nhanh hơn.
 *  Mỗi SP: [mã, tên, tên Sapo ("" nếu giống tên), số thứ tự danh mục, hãng, nổi bật 0/1, các màu, các size,
 *  các phiên bản [mã, số thứ tự màu, số thứ tự size, giá, tồn, (SKU nếu khác mã)]]. Không có mô tả (thẻ không dùng). */
type PackedVariant = [string, number, number, number, number, string?];
export type Packed = { p: [string, string, string, number, string, number, string[], string[], PackedVariant[]][]; i: Record<string, string[]> };
export const pack = (ps: Product[]): Packed => ({
  p: ps.map((p) => [p.id, p.name, p.title === p.name ? "" : p.title, CATEGORIES.findIndex((c) => c.name === p.cat), p.brand, p.feat ? 1 : 0, p.colors, p.sizes,
    p.variants.map((v): PackedVariant => { const t: PackedVariant = [v.id, p.colors.indexOf(v.color), p.sizes.indexOf(v.size), v.price, v.stock]; if (v.sku !== v.id) t.push(v.sku); return t; })]),
  i: Object.assign({}, ...ps.map((p) => p.images)),
});
export const unpack = (d: Packed): Product[] => d.p.map(([id, name, title, ci, brand, feat, colors, sizes, vs]) => build({
  id, name, title: title || name, cat: CATEGORIES[ci]?.name ?? "Phụ kiện thể thao", brand, desc: "", feat: !!feat,
  variants: vs.map(([vid, c, s, price, stock, sku]) => ({ id: vid, sku: sku ?? vid, size: sizes[s], color: colors[c], price, stock })),
  images: imagesOf(d.i, id),
}));

/** Địa chỉ web thật (vd https://sport238.vn), dùng cho Open Graph, canonical, sitemap. Để trống thì bỏ các phần cần URL tuyệt đối. */
export const SITE_URL = (process.env.SITE_URL ?? "").trim().replace(/\/+$/, "");
export const abs = (path: string) => (SITE_URL ? SITE_URL + path : "");

export const money = (n: number) => n.toLocaleString("vi-VN") + "đ";
export const phone = (z: string) => z.replace(/^(\d{4})(\d{3})(\d{3,4})$/, "$1 $2 $3");
/** Kiểu cuộn: "auto" khi người dùng bật giảm chuyển động (lệnh cuộn ghi rõ "smooth" sẽ thắng CSS) */
export const scrollMode = (): ScrollBehavior => (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
export const imgsFor = (p: Product, color: string) => p.images[`${p.id}:${color}`] ?? p.images[p.id] ?? [];
export const priceText = (p: Product) => (p.min !== p.max ? "Từ " : "") + money(p.min);
/** Giá của một màu/loại khi chưa chọn size (mẫu mỗi màu một giá thì không ghi "Từ" theo màu khác); ưu tiên size còn hàng.
 *  gia: đang lọc theo khoảng giá thì chỉ nói giá của các size nằm trong khoảng đó */
export const giaMau = (p: Product, color: string, gia = "") => {
  const all = p.variants.filter((v) => v.color === color), con = all.filter((v) => v.stock > 0), co = con.length ? con : all, hop = co.filter((v) => trongGia(gia, v.price));
  const g = (hop.length ? hop : co).map((v) => v.price);
  return g.length ? { lo: Math.min(...g), hi: Math.max(...g) } : { lo: p.min, hi: p.max };
};
export const priceOfColor = (p: Product, color: string, gia = "") => {
  const { lo, hi } = giaMau(p, color, gia);
  return (lo !== hi ? "Từ " : "") + money(lo);
};
export const stockStatus = (p: Product): [string, string] => (p.stock <= 0 ? ["Hết hàng", "out"] : p.stock <= 5 ? ["Sắp hết", "warn"] : ["Còn hàng", ""]);
export function sizeGroup(cat: string, s: string): string {
  if (cat === "Giày bóng đá" || cat === "Giày thể thao" || !s) return "";
  if (/^\d+$/.test(s)) return "Trẻ em";
  return /^(XS|S|M|L|XL|XXL|XXXL|XXXXL|[2-6]XL)$/i.test(s) ? "Người lớn" : "";
}

export const colorStock = (p: Product, c: string) => p.variants.filter((v) => v.color === c).reduce((a, v) => a + v.stock, 0);
export const defaultColor = (p: Product) => p.colors.find((c) => colorStock(p, c) > 0) ?? p.colors[0];
/** Biến thể có phải là màu không; nếu là mẫu/loại thì gọi là "Loại" thay vì "Màu" */
const COLOR_WORDS = /(trắng|đen|đỏ|xanh|vàng|cam|tím|hồng|xám|nâu|be|kem|navy|sen|bã trầu|cổ vịt|rêu|bích|ghi|bạc|chuối|lam|lục|ngọc|white|black|red|blue)/i;
export const optLabelOf = (colors: string[]) => (colors.every((c) => COLOR_WORDS.test(c)) ? "Màu" : "Loại");
export const optLabel = (p: Product) => optLabelOf(p.colors);
/** Nhãn của món trong giỏ: "Size M · Màu Đỏ" (giống lúc khách bấm Thêm vào giỏ) */
export const itemLabel = (size: string, color: string, colors: string[]) =>
  [size && `Size ${size}`, colors.length > 1 && `${optLabelOf(colors)} ${color}`].filter(Boolean).join(" · ");

/* ===== M8: gửi link giỏ hàng / đơn đội ===== */
/** Giỏ → chữ ngắn cho link: "PVN3939:1,PVN3944:2" */
export const packCart = (c: { id: string; qty: number }[]) => c.map((i) => `${encodeURIComponent(i.id)}:${i.qty}`).join(",");
/** Đọc giỏ từ link; bỏ dòng sai, số lượng 1–99, tối đa 50 món */
export const unpackCart = (s: string) => s.split(",").slice(0, 50).flatMap((x) => {
  const m = x.match(/^(.+):(\d{1,2})$/);
  if (!m) return [];
  let id: string;
  try { id = decodeURIComponent(m[1]); } catch { return []; }
  const qty = Number(m[2]);
  return id && qty >= 1 ? [{ id, qty }] : [];
});
/** Đối tượng → chữ base64 an toàn cho link (có tiếng Việt) và ngược lại */
export const toLink = (o: unknown) => {
  let s = "";
  new TextEncoder().encode(JSON.stringify(o)).forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const fromLink = <T,>(s: string): T | null => {
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))) as T; } catch { return null; }
};
/** Bỏ một tham số khỏi thanh địa chỉ (sau khi đã đọc link được chia sẻ), không tải lại trang */
export const dropParam = (k: string) => {
  const u = new URL(location.href);
  if (!u.searchParams.has(k)) return;
  u.searchParams.delete(k);
  history.replaceState(history.state, "", u.pathname + (u.search || "") + u.hash);
};

/* ===== Màu sản phẩm → mã màu, để tô hình minh họa và chấm màu khi CHƯA có ảnh thật ===== */
const HEX: Record<string, string> = {
  "xanh đen": "#1f2a44", "xanh navy": "#1f2a5c", navy: "#1f2a5c", "xanh dương": "#1e5fc2", "xanh biển": "#1b6cc0", "xanh lam": "#2a63c9",
  "xanh bích": "#2370d8", bích: "#2370d8", "xanh cổ vịt": "#0e7c86", "cổ vịt": "#0e7c86", "xanh ngọc": "#12a594", ngọc: "#12a594",
  "xanh rêu": "#55652e", rêu: "#55652e", "xanh lá": "#2e9d4b", "thiên thanh": "#6cb4e4", "lông công": "#0f6b78", xanh: "#1e5fc2",
  "đỏ đô": "#7f0d1f", đô: "#7f0d1f", đỏ: "#d0202e", trắng: "#f5f5f3", đen: "#1d1d1f", kem: "#efe5cc", be: "#d9c4a0", "bã trầu": "#7a3b22",
  xám: "#8d8d92", ghi: "#8d8d92", bạc: "#c0c0c4", vàng: "#f2c230", cam: "#f07a1c", "tím nhạt": "#b39ddb", tím: "#6d3fa6",
  hồng: "#ec7aa7", sen: "#e4609a", nâu: "#7b5235", white: "#f5f5f3", black: "#1d1d1f", red: "#d0202e", blue: "#1e5fc2",
};
const HEX_RE = new RegExp(String.raw`(?<![\p{L}\p{N}])(` + Object.keys(HEX).sort((a, b) => b.length - a.length).join("|") + String.raw`)(?![\p{L}\p{N}])`, "gu");
/** Các mã màu nhận ra trong một chuỗi ("Trắng-Navy Sen" → trắng, navy, sen), theo thứ tự xuất hiện, không trùng */
const nhoHex = new Map<string, string[]>();                      // cùng một tên màu được hỏi rất nhiều lần khi lọc: nhớ lại kết quả
export function hexesIn(s: string): string[] {
  const cu = nhoHex.get(s);
  if (cu) return cu;
  const out: string[] = [];
  for (const m of (s ?? "").normalize("NFC").toLowerCase().matchAll(HEX_RE)) { const h = HEX[m[1]]; if (!out.includes(h)) out.push(h); }
  nhoHex.set(s, out);
  return out;
}
/** Tên màu khách hay gõ (dùng để hiểu câu tìm "áo đỏ"): chính là các tên màu ở bảng trên, dài trước */
export const TEN_MAU = Object.entries(HEX).sort((a, b) => b[0].length - a[0].length);
/** Màu để tô hình minh họa: theo tên màu/loại đang chọn, nếu không có thì theo tên sản phẩm */
export const artColors = (p: Product, color: string): string[] => {
  const a = hexesIn(color);
  return a.length ? a : hexesIn(p.name);
};
