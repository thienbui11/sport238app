// Quy tắc lọc theo màu/size (lib/mau.ts), thử trên dữ liệu mẫu thật + 600 sản phẩm bịa: không bao giờ chọn sẵn thứ đã hết, số ghi cạnh màu đúng.
import { readFileSync } from "node:fs";
import { ket, xucXac } from "./nap-ts.mjs";
const S = await import("../sport-shop-next/frontend/lib/shop.ts"), M = await import("../sport-shop-next/frontend/lib/mau.ts");
const r = xucXac(238), lay = (a) => a[Math.floor(r() * a.length)], so = {}, loi = {};
const xet = (k, dung, vd) => { so[k] = (so[k] ?? 0) + 1; if (!dung && !loi[k]) loi[k] = JSON.stringify(vd()); };
const lam = (id, name, vs) => { const u = (a) => [...new Set(a)]; return { id, name, title: name, colors: u(vs.map((v) => v.color)), sizes: u(vs.map((v) => v.size)), variants: vs, stock: vs.reduce((a, v) => a + v.stock, 0) }; };
const that = JSON.parse(readFileSync(new URL("../sport-shop-app/data/seed-products.json", import.meta.url))).products
  .map((p) => lam(p.id, p.display_title || p.title, p.variants.map((v) => ({ id: v.id, size: v.option1 ?? "", color: v.option2 ?? "", stock: Math.max(0, v.inventory_quantity), price: v.price }))));
const TEN = ["Đỏ", "Đỏ đô", "Trắng-Navy", "Xanh bích", "Xanh lá", "Đen", "Vàng-đen", "Kem", "Hồng", "Mizuno", "F50", "Tím nhạt", "Navy-tím nhạt", ""], CO = ["S", "M", "L", "XL", "3XL", "39", "42", ""];
const bia = Array.from({ length: 600 }, (_, i) => lam("B" + i, lay(["Áo Đỏ", "Quần áo AMAC", "Giày Air", "Áo xanh ngọc"]), Array.from({ length: 1 + Math.floor(r() * 8) }, (_, j) => ({ id: `B${i}-${j}`, size: lay(CO), color: lay(TEN), stock: r() < 0.45 ? 0 : 1 + Math.floor(r() * 5), price: 1000 }))));
const ps = [...that, ...bia], ids = M.NHOM_MAU.map((n) => n.id), nhomHex = new Map(M.NHOM_MAU.flatMap((n) => n.hexes.map((h) => [h, n.id])));
// Định nghĩa viết lại độc lập với mã thật: nhóm màu của một màu = nhóm của từng mã màu đọc được trong tên màu (không có thì trong tên sản phẩm)
const nhom = (p, c) => { const a = S.hexesIn(c), hx = a.length ? a : S.hexesIn(p.name); return new Set(hx.length ? hx.map((h) => nhomHex.get(h)) : [M.CHUA_GHI]); };
const con = (p, c, s) => p.variants.some((v) => v.color === c && (!s || v.size === s) && v.stock > 0);
for (const x of ps) for (const c of [...x.colors, x.name]) for (const h of S.hexesIn(c)) xet("mọi mã màu của web đều thuộc một nhóm", nhomHex.has(h), () => ({ c, h }));
xet("không mã màu nào thuộc hai nhóm", nhomHex.size === M.NHOM_MAU.flatMap((n) => n.hexes).length, () => "trùng");
xet("mã nhóm và tên nhóm không trùng nhau", new Set(ids).size === ids.length && new Set(M.NHOM_MAU.map((n) => n.label)).size === ids.length, () => ids);
for (const [ten, nhan] of [["Đỏ", "Đỏ"], ["Đỏ đô", "Đỏ"], ["Cam", "Cam"], ["Vàng", "Vàng"], ["Xanh lá", "Xanh lá"], ["Xanh ngọc", "Xanh ngọc"], ["Thiên thanh", "Xanh da trời"], ["Xanh bích", "Xanh dương"], ["Xanh biển", "Xanh dương"],
  ["Navy", "Xanh navy"], ["Tím nhạt", "Tím"], ["Hồng", "Hồng"], ["Sen", "Hồng"], ["Trắng", "Trắng"], ["Kem", "Kem, be"], ["Be", "Kem, be"], ["Xám", "Xám"], ["Bạc", "Xám"], ["Đen", "Đen"], ["Nâu", "Nâu"]]) {
  const p = lam("T", "Áo", [{ id: "T", size: "M", color: ten, stock: 1, price: 1 }]), d = M.demMau([p]);
  xet("tên màu của Sapo vào đúng nhóm khách hay gọi", d.length === 1 && d[0].label === nhan && M.nhomCua(p, ten).join() === d[0].id, () => ({ ten, nhan, d }));
}
for (const p of ps) for (const id of ["", ...ids, M.CHUA_GHI]) for (const s of ["", ...p.sizes.filter(Boolean), "KHÔNG CÓ"]) {
  const dung = p.colors.filter((c) => con(p, c, s) && (!id || nhom(p, c).has(id))), vd = () => ({ p: p.id, id, s, dung });
  if (id) {
    const k = M.mauKhop(p, id, s); xet("món hiện ra khi và chỉ khi có màu đó còn hàng đúng size", (k !== null) === dung.length > 0, vd);
    if (k !== null) { xet("màu tự hiện trên thẻ: còn hàng, đúng màu lọc", dung.includes(k), vd);
      const chinh = dung.filter((c) => { const a = S.hexesIn(c); return nhomHex.get((a.length ? a : S.hexesIn(p.name))[0]) === id; });
      xet("ưu tiên màu chính, rồi màu mặc định của món", chinh.length ? chinh.includes(k) && (!chinh.includes(S.defaultColor(p)) || k === S.defaultColor(p)) : !dung.includes(S.defaultColor(p)) || k === S.defaultColor(p), () => ({ ...vd(), k })); }
  }
  const san = M.chonSan(p, id, s);
  if (!id && !s) { xet("không lọc: không chọn sẵn gì", san === undefined, vd); }
  else xet("chọn sẵn: đúng màu, đúng size, còn hàng; không có thì thôi", dung.length ? san && dung.includes(san.c) && san.s === (s || null) : san === undefined, () => ({ ...vd(), san }));
  const own = { c: lay(p.colors), s: r() < 0.5 ? null : lay(p.sizes) || null }, t = M.chonTren(p, own, id, s);
  xet("khách chưa bấm gì: dùng lựa chọn sẵn", JSON.stringify(M.chonTren(p, undefined, id, s)) === JSON.stringify(san), vd);
  // Ai nói sau cùng thì theo người đó. own ở trên là khách bấm TRƯỚC khi đặt bộ lọc này
  if (!id && !s) xet("không lọc: giữ đúng thứ khách đã bấm", t === own, vd);
  else if (dung.length) {
    const hop = !id || nhom(p, own.c).has(id);
    if (hop && !s) xet("lọc màu sau, màu khách bấm vẫn hợp: giữ nguyên màu, size của khách", t === own, () => ({ ...vd(), own, t }));
    else if (hop && con(p, own.c, s)) xet("lọc size sau: đổi sang size đang lọc, giữ màu khách đã bấm", t.c === own.c && t.s === s, () => ({ ...vd(), own, t }));
    else xet("khách bấm màu không hợp bộ lọc: chuyển sang thứ chọn sẵn, còn hàng", JSON.stringify(t) === JSON.stringify(san), () => ({ ...vd(), own, t }));
  }
  else xet("không có gì hợp bộ lọc: giữ thứ khách đã bấm", t === own, () => ({ ...vd(), own, t }));
  const sau = { ...own, dau: M.dauLoc(id, s) }; xet("khách bấm SAU khi lọc: theo khách, kể cả màu, size ngoài bộ lọc", M.chonTren(p, sau, id, s) === sau, vd);
  // web tự chọn ở lần lọc khác: coi như không có, chỉ còn lựa chọn thật của khách (nếu có)
  const web = (cu) => M.tuChon({ c: lay(p.colors), s: lay(p.sizes) || null }, cu, "lần lọc khác"), kq = (o) => JSON.stringify(M.chonTren(p, o, id, s));
  xet("thứ web tự chọn không dính sang lần lọc sau", kq(web(undefined)) === JSON.stringify(san) && kq(web(own)) === JSON.stringify(t) && kq(web(web(own))) === JSON.stringify(t) && kq(web(web(undefined))) === JSON.stringify(san), () => ({ ...vd(), own }));
}
xet("chữ trên nút đang lọc màu", M.NHOM_MAU.every((n) => M.tenLocMau(n.id) === `Màu ${n.label.toLowerCase()}`) && M.tenLocMau(M.CHUA_GHI) === "Chưa ghi màu", () => M.tenLocMau(M.CHUA_GHI));
for (let i = 0; i < 60; i++) { const ds = i ? ps.filter(() => r() < 0.3) : ps, d = M.demMau(ds);
  for (const id of ids) { const n = ds.filter((p) => p.colors.some((c) => con(p, c, "") && nhom(p, c).has(id))).length; xet("số ghi cạnh màu = số món hiện ra; màu không có món thì ẩn", (d.find((x) => x.id === id)?.n ?? 0) === n && !(d.some((x) => x.id === id) && !n), () => ({ id, n })); } }
{ const thu = (a) => [...a].sort((x, y) => S.sizeKey(x) - S.sizeKey(y)).join(" "); xet("thứ tự size", thu(["3XL", "XL", "S", "4XL", "XXL", "M", "L"]) === "S M L XL XXL 3XL 4XL" && thu(["42", "39", "S", "5"]) === "5 39 42 S", () => thu(["3XL", "XL", "S", "4XL", "XXL", "M", "L"])); }
ket("lọc màu", so, loi);
