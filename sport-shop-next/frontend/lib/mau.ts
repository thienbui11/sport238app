/* Lọc theo màu: gom các tên màu của Sapo ("Xanh bích", "xanh biển", "Navy-Tím nhạt"…) thành nhóm màu khách hay gọi.
   Dùng chung bảng mã màu trong lib/shop.ts (hexesIn), nên thêm màu mới ở đó thì khai thêm nhóm ở đây. */
import { artColors, defaultColor, type Product } from "./shop";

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
/** Màu/loại này có thuộc nhóm đang lọc không */
export const hopMau = (p: Product, color: string, id: string) => { const n = nhomCua(p, color); return id === CHUA_GHI ? n.length === 0 : n.includes(id); };

/** Các nhóm màu của một màu/loại trong sản phẩm (tên hai màu "Trắng-Navy" thuộc cả hai nhóm) */
export function nhomCua(p: Product, color: string): string[] {
  const hx = artColors(p, color);
  return NHOM_MAU.filter((n) => n.hexes.some((h) => hx.includes(h))).map((n) => n.id);
}
/** Màu/loại CÒN HÀNG của sản phẩm thuộc nhóm màu đang lọc (và còn đúng size đang lọc, nếu có). Không có thì null. */
export function mauKhop(p: Product, id: string, size = ""): string | null {
  const n = nhom(id);
  if (!n && id !== CHUA_GHI) return null;
  const con = (c: string) => p.variants.some((v) => v.color === c && v.stock > 0 && (!size || v.size === size));
  const khop = p.colors.filter((c) => con(c) && hopMau(p, c, id));
  if (!khop.length) return null;
  // ưu tiên màu chính (đứng đầu tên màu), rồi tới màu mặc định của sản phẩm
  const chinh = n ? khop.filter((c) => (n.hexes as readonly string[]).includes(artColors(p, c)[0])) : [];
  const ds = chinh.length ? chinh : khop, md = defaultColor(p);
  return ds.includes(md) ? md : ds[0];
}
/** Màu, size chọn sẵn trên thẻ khi khách đang lọc theo màu hoặc size: chỉ chọn thứ còn hàng */
export function chonSan(p: Product, id: string, size: string): { c: string; s: string | null } | undefined {
  if (!id && !size) return undefined;
  const con = (c: string) => p.variants.some((v) => v.color === c && v.size === size && v.stock > 0);
  const md = defaultColor(p);
  const c = id ? mauKhop(p, id, size) : con(md) ? md : p.colors.find(con) ?? null;
  return c === null ? undefined : { c, s: size && con(c) ? size : null };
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
/** Màu, size đang chọn của một sản phẩm.
 *  dau: chọn trong lần lọc nào (dauLoc) · tu: có mặt khi WEB chọn sẵn chứ không phải khách bấm, giữ lại lựa chọn trước đó của khách */
export type Pick = { c: string; s: string | null; dau?: string; tu?: Pick | null };
export const dauLoc = (mau: string, size: string) => `${mau}|${size}`;
/** Web chọn sẵn hộ khách (thẻ theo bộ lọc, áo trên giá): đánh dấu để đổi bộ lọc là bỏ, không dính lại như khách tự bấm */
export const tuChon = (moi: { c: string; s: string | null }, cu: Pick | undefined, dau: string): Pick => ({ c: moi.c, s: moi.s, dau, tu: cu?.tu !== undefined ? cu.tu : cu ?? null });
/** Lựa chọn hiện trên thẻ: AI NÓI SAU CÙNG THÌ THEO NGƯỜI ĐÓ. Khách bấm trong lần lọc này → theo khách;
 *  bộ lọc đặt sau lần bấm → theo bộ lọc (giữ màu khách đã bấm nếu màu đó còn đúng size). san: thứ chọn sẵn, mặc định theo bộ lọc */
export function chonTren(p: Product, own: Pick | undefined, id: string, size: string, san = chonSan(p, id, size), dau = dauLoc(id, size)): { c: string; s: string | null } | undefined {
  if (own?.dau === dau) return own;
  const khach = own?.tu !== undefined ? own.tu ?? undefined : own;       // bỏ thứ web tự chọn ở lần lọc trước
  if (!khach || !san) return khach ?? san;
  if (id && !hopMau(p, khach.c, id)) return san;
  if (!size) return khach;
  return p.variants.some((v) => v.color === khach.c && v.size === size && v.stock > 0) ? { c: khach.c, s: size } : san;
}
