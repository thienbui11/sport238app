// Quy tắc lọc theo màu/size/giá và hiểu câu "áo đỏ" (lib/mau.ts), thử trên dữ liệu mẫu thật + 600 sản phẩm bịa: không bao giờ chọn sẵn thứ đã hết hoặc sai giá, số ghi cạnh màu đúng.
import { readFileSync } from "node:fs";
import { ket, xucXac } from "./nap-ts.mjs";
const S = await import("../sport-shop-next/frontend/lib/shop.ts"), M = await import("../sport-shop-next/frontend/lib/mau.ts");
const r = xucXac(238), lay = (a) => a[Math.floor(r() * a.length)], so = {}, loi = {};
const xet = (k, dung, vd) => { so[k] = (so[k] ?? 0) + 1; if (!dung && !loi[k]) loi[k] = JSON.stringify(vd()); };
const lam = (id, name, vs) => { const u = (a) => [...new Set(a)]; return { id, name, title: name, colors: u(vs.map((v) => v.color)), sizes: u(vs.map((v) => v.size)), variants: vs, stock: vs.reduce((a, v) => a + v.stock, 0) }; };
const that = JSON.parse(readFileSync(new URL("../sport-shop-app/data/seed-products.json", import.meta.url))).products
  .map((p) => lam(p.id, p.display_title || p.title, p.variants.map((v) => ({ id: v.id, size: v.option1 ?? "", color: v.option2 ?? "", stock: Math.max(0, v.inventory_quantity), price: v.price }))));
const TEN = ["Đỏ", "Đỏ đô", "Trắng-Navy", "Xanh bích", "Xanh lá", "Đen", "Vàng-đen", "Kem", "Hồng", "Mizuno", "F50", "Tím nhạt", "Navy-tím nhạt", "Đỏ-đen", ""], CO = ["S", "M", "L", "XL", "3XL", "XXXL", "39", "42", ""], GIA = [50_000, 99_000, 100_000, 150_000, 199_000, 250_000, 400_000];
const bia = Array.from({ length: 600 }, (_, i) => lam("B" + i, lay(["Áo Đỏ", "Quần áo AMAC", "Giày Air", "Áo xanh ngọc"]), Array.from({ length: 1 + Math.floor(r() * 8) }, (_, j) => ({ id: `B${i}-${j}`, size: lay(CO), color: lay(TEN), stock: r() < 0.45 ? 0 : 1 + Math.floor(r() * 5), price: lay(GIA) }))));
const ps = [...that, ...bia], ids = M.NHOM_MAU.map((n) => n.id), nhomHex = new Map(M.NHOM_MAU.flatMap((n) => n.hexes.map((h) => [h, n.id])));
// Định nghĩa viết lại độc lập với mã thật: nhóm màu của một màu = nhóm của từng mã màu đọc được trong tên màu (không có thì trong tên sản phẩm)
const nhom = (p, c) => { const a = S.hexesIn(c), hx = a.length ? a : S.hexesIn(p.name); return new Set(hx.length ? hx.map((h) => nhomHex.get(h)) : [M.CHUA_GHI]); };
const LON = { XXXL: "3XL" }, cung = (a, b) => (LON[a] ?? a) === (LON[b] ?? b), KHOANG = new Map(S.PRICE_RANGES.map((x) => [x.id, x]));
const vua = (v, s, g) => (!s || cung(v.size, s)) && (!g || (v.price >= KHOANG.get(g).lo && v.price <= KHOANG.get(g).hi));
// phiên bản được tính: còn hàng; món đã hết sạch thì mọi phiên bản (để tìm vẫn ra, ghi "Hết hàng")
const con = (p, c, s = "", g = "") => p.variants.some((v) => v.color === c && vua(v, s, g) && (v.stock > 0 || p.stock === 0));
const XANH = ["xanh-duong", "xanh-troi", "xanh-la", "xanh-ngoc", "navy"], thuoc = (p, c, id) => id.split("+").every((k) => (k === "xanh" ? XANH.some((x) => nhom(p, c).has(x)) : nhom(p, c).has(k)));
for (const x of ps) for (const c of [...x.colors, x.name]) for (const h of S.hexesIn(c)) xet("mọi mã màu của web đều thuộc một nhóm", nhomHex.has(h), () => ({ c, h }));
xet("không mã màu nào thuộc hai nhóm", nhomHex.size === M.NHOM_MAU.flatMap((n) => n.hexes).length, () => "trùng");
xet("mã nhóm và tên nhóm không trùng nhau", new Set(ids).size === ids.length && new Set(M.NHOM_MAU.map((n) => n.label)).size === ids.length, () => ids);
for (const [ten, nhan] of [["Đỏ", "Đỏ"], ["Đỏ đô", "Đỏ"], ["Cam", "Cam"], ["Vàng", "Vàng"], ["Xanh lá", "Xanh lá"], ["Xanh ngọc", "Xanh ngọc"], ["Thiên thanh", "Xanh da trời"], ["Xanh bích", "Xanh dương"], ["Xanh biển", "Xanh dương"],
  ["Navy", "Xanh navy"], ["Tím nhạt", "Tím"], ["Hồng", "Hồng"], ["Sen", "Hồng"], ["Trắng", "Trắng"], ["Kem", "Kem, be"], ["Be", "Kem, be"], ["Xám", "Xám"], ["Bạc", "Xám"], ["Đen", "Đen"], ["Nâu", "Nâu"]]) {
  const p = lam("T", "Áo", [{ id: "T", size: "M", color: ten, stock: 1, price: 1 }]), d = M.demMau([p]);
  xet("tên màu của Sapo vào đúng nhóm khách hay gọi", d.length === 1 && d[0].label === nhan && M.nhomCua(p, ten).join() === d[0].id, () => ({ ten, nhan, d }));
}
for (const p of ps) for (const id of ["", ...ids, M.CHUA_GHI, "xanh", "do+den"]) for (const s of ["", ...p.sizes.filter(Boolean), "KHÔNG CÓ"]) for (const g of ["", lay(S.PRICE_RANGES).id]) {
  const l = { mau: id, size: s, gia: g }, dung = p.colors.filter((c) => con(p, c, s, g) && (!id || thuoc(p, c, id))), vd = () => ({ p: p.id, l, dung });
  const vs = M.dungLoc(p, l); xet("món đúng bộ lọc: có phiên bản đúng màu, size, giá", (vs.length > 0) === dung.length > 0 && vs.every((v) => dung.includes(v.color) && vua(v, s, g)), vd);
  xet("món còn hàng thì phiên bản được tính phải còn hàng", p.stock === 0 || vs.every((v) => v.stock > 0), vd);
  xet("bấm chấm màu, chọn size: chỉ ra món còn hàng", M.conLoc(p, l) === (p.stock > 0 && dung.length > 0), vd);
  const san = M.chonSan(p, l);
  if (!id && !s && !g) xet("không lọc: không chọn sẵn gì", san === undefined, vd);
  else {
    xet("chọn sẵn: đúng màu, đúng size, đúng giá, còn hàng; không có thì thôi", dung.length ? san && dung.includes(san.c) && (s && p.stock > 0 ? p.variants.some((v) => v.color === san.c && v.size === san.s && v.stock > 0 && vua(v, s, g)) : san.s === null) : san === undefined, () => ({ ...vd(), san }));
    if (dung.length) {
      const dau = id.split("+")[0], md = S.defaultColor(p), chinh = dung.filter((c) => { const a = S.hexesIn(c); return nhomHex.get((a.length ? a : S.hexesIn(p.name))[0]) === dau; });
      xet("ưu tiên màu chính, rồi màu mặc định của món", chinh.length ? chinh.includes(san.c) && (!chinh.includes(md) || san.c === md) : !dung.includes(md) || san.c === md, () => ({ ...vd(), san }));
      const { lo, hi } = S.giaMau(p, san.c, g); xet("giá ghi trên thẻ nằm trong khoảng giá đang lọc", !g || (lo >= KHOANG.get(g).lo && hi <= KHOANG.get(g).hi), () => ({ ...vd(), san, lo, hi }));
    }
  }
  const own = { c: lay(p.colors), s: r() < 0.5 ? null : lay(p.sizes) || null }, t = M.chonTren(p, own, l);
  xet("khách chưa bấm gì: dùng lựa chọn sẵn", JSON.stringify(M.chonTren(p, undefined, l)) === JSON.stringify(san), vd);
  // Ai nói sau cùng thì theo người đó. own ở trên là khách bấm TRƯỚC khi đặt bộ lọc này
  if (!id && !s && !g) xet("không lọc: giữ đúng thứ khách đã bấm", t === own, vd);
  else if (dung.length) {
    if (!dung.includes(own.c)) xet("khách bấm màu không hợp bộ lọc: chuyển sang thứ chọn sẵn, còn hàng", JSON.stringify(t) === JSON.stringify(san), () => ({ ...vd(), own, t }));
    else if (s && p.stock > 0) xet("lọc size sau: đổi sang size đang lọc, giữ màu khách đã bấm", t.c === own.c && cung(t.s, s) && p.variants.some((v) => v.color === t.c && v.size === t.s && v.stock > 0 && vua(v, s, g)), () => ({ ...vd(), own, t }));
    else if (g && own.s && !p.variants.some((v) => v.color === own.c && v.size === own.s && vua(v, s, g) && (v.stock > 0 || p.stock === 0))) xet("lọc giá sau, size khách bấm không nằm trong khoảng giá: giữ màu, bỏ size", t.c === own.c && t.s === null, () => ({ ...vd(), own, t }));
    else xet("lọc sau mà thứ khách bấm vẫn hợp: giữ nguyên màu, size của khách", t === own, () => ({ ...vd(), own, t }));
  }
  else xet("không có gì hợp bộ lọc: giữ thứ khách đã bấm", t === own, () => ({ ...vd(), own, t }));
  const sau = { ...own, dau: M.dauLoc(l) }; xet("khách bấm SAU khi lọc: theo khách, kể cả màu, size ngoài bộ lọc", M.chonTren(p, sau, l) === sau, vd);
  // web tự chọn ở lần lọc khác: coi như không có, chỉ còn lựa chọn thật của khách (nếu có)
  const web = (cu) => M.tuChon({ c: lay(p.colors), s: lay(p.sizes) || null }, cu, "lần lọc khác"), kq = (o) => JSON.stringify(M.chonTren(p, o, l));
  xet("thứ web tự chọn không dính sang lần lọc sau", kq(web(undefined)) === JSON.stringify(san) && kq(web(own)) === JSON.stringify(t) && kq(web(web(own))) === JSON.stringify(t) && kq(web(web(undefined))) === JSON.stringify(san), () => ({ ...vd(), own }));
}
xet("mỗi bộ lọc một dấu riêng", new Set(["", "do"].flatMap((mau) => ["", "M"].flatMap((size) => ["", "duoi-100"].map((gia) => M.dauLoc({ mau, size, gia }))))).size === 8 && M.dauLoc() === M.dauLoc(M.KHONG_LOC), () => M.dauLoc());
// Hiểu tên màu trong câu khách gõ
for (const [c, mau, conLai, chu = ""] of [["áo đỏ", "do", "áo", "đỏ"], ["ao do", "do", "ao", "do"], ["Áo ĐỎ", "do", "áo", "đỏ"], ["đỏ", "do", "", "đỏ"], ["do", "do", "", "do"], ["đồ bóng đá", "", "đồ bóng đá"], ["do bong da", "", "do bong da"], ["áo đỏ đô", "do", "áo", "đỏ đô"], ["áo màu trắng", "trang", "áo", "trắng"], ["ao mau trang", "trang", "ao", "trang"],
  ["áo xanh", "xanh", "áo", "xanh"], ["áo xanh navy", "navy", "áo", "xanh navy"], ["áo xanh lá", "xanh-la", "áo", "xanh lá"], ["ao xanh duong size L", "xanh-duong", "ao size l", "xanh duong"], ["áo đỏ đen", "do+den", "áo", "đỏ|đen"], ["áo đen đỏ", "den+do", "áo", "đen|đỏ"], ["áo tím nhạt", "tim", "áo", "tím nhạt"], ["giày 42", "", "giày 42"], ["đội tuyển", "", "đội tuyển"], ["giày tornado", "", "giày tornado"], ["màu", "", "màu"], ["", "", ""], ["đo đỏ", "do", "đo", "đỏ"]]) {
  const x = M.mauTrongCau(c); xet("câu khách gõ: nhận đúng tên màu, giữ đúng phần còn lại", x.mau === mau && x.con === conLai && x.chu.join("|") === chu, () => ({ c, x }));
}
for (const [ten, hex] of S.TEN_MAU) { const x = M.mauTrongCau("áo " + ten); xet("mọi tên màu của Sapo đều gõ tìm được", x.mau === (ten === "xanh" ? "xanh" : nhomHex.get(hex)) && x.con === "áo", () => ({ ten, x })); }
xet("chữ trên nút đang lọc màu", M.NHOM_MAU.every((n) => M.tenLocMau(n.id) === `Màu ${n.label.toLowerCase()}`) && M.tenLocMau(M.CHUA_GHI) === "Chưa ghi màu", () => M.tenLocMau(M.CHUA_GHI));
for (let i = 0; i < 60; i++) { const ds = i ? ps.filter(() => r() < 0.3) : ps, d = M.demMau(ds);
  for (const id of ids) { const n = ds.filter((p) => p.stock > 0 && p.colors.some((c) => con(p, c) && nhom(p, c).has(id))).length; xet("số ghi cạnh màu = số món hiện ra; màu không có món thì ẩn", (d.find((x) => x.id === id)?.n ?? 0) === n && !(d.some((x) => x.id === id) && !n), () => ({ id, n })); } }
{ const thu = (a) => [...a].sort((x, y) => S.sizeKey(x) - S.sizeKey(y)).join(" "); xet("thứ tự size", thu(["3XL", "XL", "S", "4XL", "XXL", "M", "L"]) === "S M L XL XXL 3XL 4XL" && thu(["42", "39", "S", "5"]) === "5 39 42 S", () => thu(["3XL", "XL", "S", "4XL", "XXL", "M", "L"])); }
xet("size ghi hai kiểu là một", S.sameSize("XXXL", "3XL") && S.sameSize("2XL", "XXL") && S.sameSize("4xl", "XXXXL") && !S.sameSize("XL", "XXL") && S.sizeChung("m") === "M" && S.sizeChung(" 42 ") === "42" && S.sizeChung("S-Hồng") === "S-Hồng", () => S.sizeChung("XXXL"));
ket("lọc màu", so, loi);
