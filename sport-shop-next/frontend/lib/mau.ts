/* Lọc theo màu: gom các tên màu của Sapo ("Xanh bích", "xanh biển", "Navy-Tím nhạt"…) thành nhóm màu khách hay gọi.
   Dùng chung bảng mã màu trong lib/shop.ts (hexesIn), nên thêm màu mới ở đó thì khai thêm nhóm ở đây. */
import { artColors, defaultColor, fold, sameSize, TEN_MAU, trongGia, type Product } from "./shop";

export const NHOM_MAU = [
  { id: "do", label: "Đỏ", hex: "#d0202e", hexes: ["#d0202e", "#7f0d1f"] },
  { id: "cam", label: "Cam", hex: "#f07a1c", hexes: ["#f07a1c"] },
  { id: "vang", label: "Vàng", hex: "#f2c230", hexes: ["#f2c230"] },
  { id: "xanh-la", label: "Xanh lá", hex: "#2e9d4b", hexes: ["#2e9d4b", "#55652e"] },
  { id: "xanh-ngoc", label: "Xanh ngọc", hex: "#12a594", hexes: ["#12a594", "#0e7c86", "#0f6b78"] },
  { id: "xanh-troi", label: "Xanh da trời", hex: "#6cb4e4", hexes: ["#6cb4e4"] },
  { id: "xanh-duong", label: "Xanh dương", hex: "#1e5fc2", hexes: ["#1e5fc2", "#1b6cc0", "#2a63c9", "#2370d8"] },
  { id: "navy", label: "Xanh navy", hex: "#1f2a5c", hexes: ["#1f2a5c", "#1f2a44"] },
  { id: "tim", label: "Tím", hex: "#6d3fa6", hexes: ["#6d3fa6", "#b39ddb"] },
  { id: "hong", label: "Hồng", hex: "#ec7aa7", hexes: ["#ec7aa7", "#e4609a"] },
  { id: "trang", label: "Trắng", hex: "#f5f5f3", hexes: ["#f5f5f3"] },
  { id: "kem", label: "Kem, be", hex: "#efe5cc", hexes: ["#efe5cc", "#d9c4a0"] },
  { id: "xam", label: "Xám", hex: "#8d8d92", hexes: ["#8d8d92", "#c0c0c4"] },
  { id: "den", label: "Đen", hex: "#1d1d1f", hexes: ["#1d1d1f"] },
  { id: "nau", label: "Nâu", hex: "#7b5235", hexes: ["#7b5235", "#7a3b22"] },
] as const;
export type MauId = (typeof NHOM_MAU)[number]["id"];
const nhom = (id: string) => NHOM_MAU.find((n) => n.id === id);
/** Nhóm riêng cho các màu/loại mà tên không cho biết màu ("Mặc định", "Papola"…), để khách lọc màu vẫn tìm ra được chúng */
export const CHUA_GHI = "chua-ghi";
/** Chữ hiện cho bộ lọc màu: "Màu đỏ", "Chưa ghi màu" */
export const tenLocMau = (id: string) => (id === CHUA_GHI ? "Chưa ghi màu" : `Màu ${nhom(id)?.label.toLowerCase() ?? ""}`);
/** Bộ lọc đang bật · mau: nhóm màu, nhiều màu ghép bằng "+" ("do+den": áo có cả đỏ và đen), "xanh": mọi loại xanh · size · gia: mã khoảng giá */
export type Loc = { mau: string; size: string; gia: string };
export const KHONG_LOC: Loc = { mau: "", size: "", gia: "" };

/** Các nhóm màu của một màu/loại trong sản phẩm (tên hai màu "Trắng-Navy" thuộc cả hai nhóm) */
const nho = new WeakMap<Product, Map<string, string[]>>();              // hỏi lại rất nhiều lần khi lọc: nhớ kết quả
export function nhomCua(p: Product, color: string): string[] {
  let m = nho.get(p);
  if (!m) nho.set(p, (m = new Map()));
  const cu = m.get(color);
  if (cu) return cu;
  const hx = artColors(p, color), n = NHOM_MAU.filter((x) => x.hexes.some((h) => hx.includes(h))).map((x) => x.id as string);
  m.set(color, n);
  return n;
}
/** Màu/loại này có thuộc (các) nhóm đang lọc không */
export const hopMau = (p: Product, color: string, id: string) => {
  const n = nhomCua(p, color);
  return id.split("+").every((k) => (k === CHUA_GHI ? n.length === 0 : k === "xanh" ? n.some((x) => x.startsWith("xanh-") || x === "navy") : n.includes(k)));
};
/** Các phiên bản đúng bộ lọc. Món còn hàng thì chỉ tính phiên bản còn hàng; món đã hết sạch thì xét mọi phiên bản (để tìm vẫn ra, ghi "Hết hàng") */
export const dungLoc = (p: Product, l: Loc) =>
  p.variants.filter((v) => (v.stock > 0 || p.stock <= 0) && (!l.size || sameSize(v.size, l.size)) && trongGia(l.gia, v.price) && (!l.mau || hopMau(p, v.color, l.mau)));
/** Còn hàng đúng bộ lọc không (chấm màu, ô size: chỉ hiện món còn hàng) */
export const conLoc = (p: Product, l: Loc) => p.stock > 0 && dungLoc(p, l).length > 0;

/** Màu, size hiện sẵn trên thẻ khi khách đang lọc: chỉ chọn thứ còn hàng, đúng giá. Không lọc hoặc không có thì thôi.
 *  Lọc theo giá chỉ đổi màu, không tự chọn size (khách chưa nói size nào) */
export function chonSan(p: Product, l: Loc): { c: string; s: string | null } | undefined {
  if (!l.mau && !l.size && !l.gia) return undefined;
  const vs = dungLoc(p, l), khop = p.colors.filter((c) => vs.some((v) => v.color === c));
  if (!khop.length) return undefined;
  // ưu tiên màu chính (đứng đầu tên màu), rồi tới màu mặc định của sản phẩm
  const n = nhom(l.mau.split("+")[0]), chinh = n ? khop.filter((c) => (n.hexes as readonly string[]).includes(artColors(p, c)[0])) : [];
  const ds = chinh.length ? chinh : khop, md = defaultColor(p), c = ds.includes(md) ? md : ds[0];
  return { c, s: l.size && p.stock > 0 ? vs.find((v) => v.color === c)!.size : null };
}
/** Số sản phẩm theo từng nhóm màu (để chỉ hiện các màu đang có hàng) */
export function demMau(ps: Product[]): { id: string; label: string; hex: string; n: number }[] {
  const dem = new Map<string, number>();
  for (const p of ps) {
    const co = new Set(p.colors.filter((c) => p.variants.some((v) => v.color === c && v.stock > 0)).flatMap((c) => nhomCua(p, c)));
    for (const id of co) dem.set(id, (dem.get(id) ?? 0) + 1);
  }
  return NHOM_MAU.map((x) => ({ id: x.id, label: x.label, hex: x.hex, n: dem.get(x.id) ?? 0 })).filter((x) => x.n > 0);
}

/** Tìm tên màu trong câu khách gõ: "áo đỏ" → { mau: "do", con: "áo" }. Gõ không dấu cũng hiểu ("ao do"), trừ "do …" đứng đầu câu (là "đồ": "do bong da").
 *  chu: các cụm màu đúng như khách gõ, để bỏ khỏi ô tìm khi cần */
export function mauTrongCau(cau: string): { mau: string; con: string; chu: string[] } {
  const ws = cau.normalize("NFC").toLowerCase().split(/\s+/).filter(Boolean), dung = ws.map(() => false), thay: [number, string, string][] = [];
  const giong = (go: string, ten: string) => go === ten || (go === fold(go) && go === fold(ten));
  for (const [ten, hex] of TEN_MAU) {
    const ts = ten.split(" ");
    for (let i = 0; i + ts.length <= ws.length; i++) {
      if (!ts.every((t, k) => !dung[i + k] && giong(ws[i + k], t))) continue;
      const co = ws.slice(i, i + ts.length).join(" ");
      if (co === "do" && (ten !== "đỏ" || (i === 0 && ws.length > 1))) continue;
      ts.forEach((_, k) => { dung[i + k] = true; });
      thay.push([i, ten === "xanh" ? "xanh" : NHOM_MAU.find((n) => (n.hexes as readonly string[]).includes(hex))!.id, co]);
    }
  }
  thay.sort((a, b) => a[0] - b[0]);
  return { mau: [...new Set(thay.map((x) => x[1]))].join("+"), con: ws.filter((w, i) => !dung[i] && !(thay.length && (w === "màu" || w === "mau"))).join(" "), chu: thay.map((x) => x[2]) };
}

/** Màu, size đang chọn của một sản phẩm.
 *  dau: chọn trong lần lọc nào (dauLoc) · tu: có mặt khi WEB chọn sẵn chứ không phải khách bấm, giữ lại lựa chọn trước đó của khách */
export type Pick = { c: string; s: string | null; dau?: string; tu?: Pick | null };
export const dauLoc = (l: Loc = KHONG_LOC) => `${l.mau}|${l.size}|${l.gia}`;
/** Web chọn sẵn hộ khách (thẻ theo bộ lọc, áo trên giá): đánh dấu để đổi bộ lọc là bỏ, không dính lại như khách tự bấm */
export const tuChon = (moi: { c: string; s: string | null }, cu: Pick | undefined, dau: string): Pick => ({ c: moi.c, s: moi.s, dau, tu: cu?.tu !== undefined ? cu.tu : cu ?? null });
/** Lựa chọn hiện trên thẻ: AI NÓI SAU CÙNG THÌ THEO NGƯỜI ĐÓ. Khách bấm trong lần lọc này → theo khách;
 *  bộ lọc đặt sau lần bấm → theo bộ lọc (giữ màu khách đã bấm nếu màu đó còn đúng bộ lọc). */
export function chonTren(p: Product, own: Pick | undefined, l: Loc): { c: string; s: string | null } | undefined {
  if (own?.dau === dauLoc(l)) return own;
  const khach = own?.tu !== undefined ? own.tu ?? undefined : own;       // bỏ thứ web tự chọn ở lần lọc trước
  const san = chonSan(p, l);
  if (!khach || !san) return khach ?? san;
  const vs = dungLoc(p, l).filter((v) => v.color === khach.c);
  if (!vs.length) return san;
  if (l.size && p.stock > 0) return { c: khach.c, s: vs[0].size };
  // lọc giá sau khi đã bấm size: size đó không nằm trong khoảng giá thì bỏ chọn
  return !l.gia || !khach.s || vs.some((v) => v.size === khach.s) ? khach : { c: khach.c, s: null };
}
