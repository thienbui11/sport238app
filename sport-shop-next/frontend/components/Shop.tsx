"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, ViewTransition, type CSSProperties } from "react";
import { artKind, nhanHinh, veCua } from "@/lib/art";
import { bayVaoGio, ghiCho, luotToi, nay } from "@/lib/chuyen-dong";
import { clubsOf, parseClubQuery, suggestClubs } from "@/lib/clubs";
import { chonSan, chonTren, CHUA_GHI, conLoc, dauLoc, demMau, dungLoc, KHONG_LOC, mauTrongCau, tenLocMau, tuChon, type Loc } from "@/lib/mau";
import { CATEGORIES, scrollMode, PRICE_RANGES, sizeKey, chuTim, colorStock, defaultColor, giaMau, hexesIn, imgsFor, links, money, optLabel, PAGE, priceOfColor, sameSize, sizeChung, unpack, type Packed, type Product } from "@/lib/shop";
import { focusSearch, searchIntent } from "./Header";
import { HinhVe } from "./HinhVe";
import { Art, Icon } from "./Icons";
import { Gia } from "./Gia";
import { useShop } from "./Providers";

/** Ô giữ chỗ khi CHƯA có ảnh thật: hình minh họa theo loại hàng, tô theo màu đang chọn (nếu biết) */
export function Placeholder({ p, color }: { p: Product; color: string }) {
  return <HinhVe {...veCua(p.name, p.cat, color)} />;
}
/** Tên chung của ảnh trên thẻ và ảnh ở trang chi tiết, để ảnh phóng từ thẻ sang trang */
export const tenHinh = (id: string) => `sp-${id.replace(/[^\w-]/g, "_")}`;
/** Chấm màu cạnh tên màu (chỉ khi tên màu nhận ra được) */
export const swatch = (c: string): CSSProperties | undefined => { const h = hexesIn(c)[0]; return h ? ({ "--sw": h } as CSSProperties) : undefined; };

/** Ghi nhớ vị trí đang xem trước khi mở trang chi tiết, để bấm quay lại thì về đúng chỗ */
function useRemember() {
  const { ret } = useShop();
  return () => { ret.current = { y: window.scrollY, url: location.pathname + location.hash }; };
}

/** C1: nút yêu thích (lưu trên máy khách) */
export function FavButton({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const { favs, toggleFav } = useShop();
  const on = favs.includes(id);
  return (
    <button type="button" className={"fav " + className} data-fav={id} aria-pressed={on} aria-label={on ? `Bỏ ${name} khỏi Yêu thích` : `Lưu ${name} vào Yêu thích`} onClick={(e) => { if (!on) nay(e.currentTarget.firstElementChild, 1.4); toggleFav(id, name); }}>
      <Icon n={on ? "heart-on" : "heart"} />
    </button>
  );
}

/** preset: size/màu chọn sẵn (trợ lý chọn đồ); khách bấm size khác thì theo lựa chọn của khách · note: một dòng ghi chú dưới tồn kho
 *  loc: đang lọc theo màu/size ở trang chủ → thẻ tự hiện đúng màu, chọn sẵn đúng size (lib/mau.ts) */
export function Card({ p, preset, note, loc }: { p: Product; preset?: { c: string; s: string | null }; note?: string; loc?: Loc }) {
  const { add, toast, picks, setPick } = useShop();
  const remember = useRemember();
  // Ai nói sau cùng thì theo người đó: khách bấm trên thẻ, hoặc bộ lọc/trợ lý đặt sau đó (lib/mau.ts)
  const dau = preset ? `cd|${preset.c}|${preset.s}` : dauLoc(loc);
  const own = picks[p.id], pk = preset ? (own?.dau === dau ? own : preset) : chonTren(p, own, loc ?? KHONG_LOC);
  const color = pk?.c ?? defaultColor(p), size = pk?.s ?? null;
  const [need, setNeed] = useState(false);
  const khung = useRef<HTMLElement>(null);
  // Lọc màu: hàng màu của thẻ tự cuộn tới đúng màu đang chọn (chỉ cuộn trong thẻ, không cuộn trang)
  useEffect(() => {
    const b = loc && khung.current?.querySelector<HTMLElement>(".clb[aria-pressed=true]"), h = b?.parentElement;
    if (b && h) h.scrollLeft = Math.max(0, b.offsetLeft - 2);
  }, [loc]);
  // Nhãn chỉ dành cho tin đáng chú ý: hai phần ba mẫu còn ≤ 5 cái nên "Sắp hết" ở mọi thẻ không nói lên điều gì (số tồn ghi ngay dưới)
  const nhan = p.stock <= 0 ? ["Hết hàng", "out"] : p.stock === 1 ? ["Chỉ còn 1", "warn"] : null;
  const sizes = p.sizes.filter(Boolean);
  const hasSize = sizes.length > 0, multi = p.colors.length > 1, lbl = optLabel(p);
  const href = `/san-pham/${encodeURIComponent(p.id)}`;
  const ofColor = p.variants.filter((v) => v.color === color);
  const con = (s: string) => ofColor.some((x) => x.size === s && x.stock > 0);
  const het = sizes.filter((s) => !con(s));
  const chosen = hasSize ? (size ? ofColor.find((v) => v.size === size) : undefined) : ofColor[0];
  const tot = colorStock(p, color), out = chosen ? chosen.stock <= 0 : tot <= 0;
  const first = imgsFor(p, color)[0], ve = veCua(p.name, p.cat, color);
  // Mở trang chi tiết: mang theo màu, size đang hiện trên thẻ (kể cả thứ được chọn sẵn) và nhớ chỗ đang xem
  const mo = () => { if (pk && pk !== own) setPick(p.id, tuChon(pk, own, dau)); remember(); };
  const pickColor = (c: string) => {
    setNeed(false);
    setPick(p.id, { c, s: size && p.variants.some((v) => v.color === c && v.size === size && v.stock > 0) ? size : null, dau });
  };
  const addQuick = () => {
    if (hasSize && !size) { setNeed(true); toast("Bạn chưa chọn size. Bấm vào một size ở trên thẻ."); return; }
    if (!chosen || chosen.stock <= 0) { toast(multi ? `${lbl} này tạm hết hàng, hãy chọn ${lbl.toLowerCase()} khác` : "Sản phẩm tạm hết hàng"); return; }
    const label = [chosen.size && `Size ${chosen.size}`, multi && `${lbl} ${chosen.color}`].filter(Boolean).join(" · ");
    add({ id: chosen.id, name: p.name, label, sku: chosen.sku, price: chosen.price, stock: chosen.stock, img: imgsFor(p, chosen.color)[0], ve: veCua(p.name, p.cat, chosen.color) });
    bayVaoGio(khung.current?.querySelector(".thumb"));
  };
  return (
    <article className={"card" + (need ? " need" : "")} data-pid={p.id} ref={khung}>
      {/* ảnh là link trùng với tên SP: ẩn với trình đọc màn hình, không dừng phím Tab */}
      <Link className="thumb" href={href} aria-hidden="true" tabIndex={-1} onClick={mo}>
        {(nhan || p.feat) && (
          <span className="badges">
            {nhan && <span className={`badge ${nhan[1]}`}>{nhan[0]}</span>}
            {p.feat && <span className="badge r">Nổi bật</span>}
          </span>
        )}
        <ViewTransition name={tenHinh(p.id)} share="morph" default="none">
          {first ? <img src={first} alt={p.name} loading="lazy" decoding="async" width={400} height={400} /> : <HinhVe {...ve} />}
        </ViewTransition>
        {!first && <span className="badge hinh">{nhanHinh(p.name, p.cat, color)}</span>}
        {p.colors.length > 2 && <span className="badge nm-mau">{p.colors.length} {lbl.toLowerCase()}</span>}
      </Link>
      <FavButton id={p.id} name={p.name} />
      <div className="cinfo">
        <h3><Link href={href} className="nm" onClick={mo}>{p.name}</Link></h3>
        <small className={p.brand ? "hb" : undefined}><span className="mc">{p.cat}</span>{p.brand && <span className="mbr"><span className="sep">, </span>{p.brand}</span>}</small>
        <div className="price"><Gia t={chosen ? money(chosen.price) : priceOfColor(p, color, loc?.gia)} /></div>
        {/* nhiều màu/loại: một hàng vuốt ngang */}
        {multi && (
          <div className="cl" role="group" aria-label={`Chọn ${lbl.toLowerCase()}: ${p.name}`}>
            {p.colors.map((c) => (
              <button key={c} type="button" className={"clb" + (colorStock(p, c) ? "" : " x")} data-col={c} style={swatch(c)} aria-pressed={c === color} onClick={() => pickColor(c)}>{c}</button>
            ))}
          </div>
        )}
        {hasSize && (
          <div className="sz" role="group" aria-label={`Chọn size: ${p.name}`}>
            {sizes.map((s) => {
              const ok = con(s);
              return (
                <button key={s} type="button" className={"szb" + (ok ? "" : " x")} data-sz={s} aria-pressed={size === s} disabled={!ok} title={ok ? undefined : "Hết hàng"}
                  aria-label={ok ? `Size ${s}` : `Size ${s}, hết hàng`} onClick={() => { setPick(p.id, { c: color, s, dau }); setNeed(false); }}>{s}</button>
              );
            })}
            {/* size hết hàng gom lại một dòng chữ, thẻ chỉ còn các size bấm được */}
            {het.length > 0 && het.length < sizes.length && <span className="hetsz">Hết {het.join(", ")}</span>}
          </div>
        )}
        <div className={"stk" + (out ? " out" : "")}>
          {chosen
            ? chosen.stock > 0 ? <>{chosen.size && `Size ${chosen.size} · `}Còn <b>{chosen.stock}</b> sản phẩm</> : "Tạm hết hàng"
            : tot > 0 ? <>Tồn kho{multi && ` ${lbl.toLowerCase()} này`}: <b>{tot}</b> sản phẩm</> : "Tạm hết hàng"}
        </div>
        {note && <p className="cnote">{note}</p>}
        {p.stock <= 0 ? <Link className="btn ghost" href={href} onClick={mo} aria-label={`Xem chi tiết: ${p.name}`}>Xem chi tiết</Link>
          : <button type="button" className={"btn" + (hasSize && chosen && !out ? " du" : " cho")} data-quick="1" aria-label={`Thêm vào giỏ: ${p.name}`} onClick={addQuick}><Icon n="cart" />Thêm vào giỏ</button>}
      </div>
    </article>
  );
}

/** Danh mục + toàn bộ sản phẩm (lọc, tìm không cần dấu, xem thêm) + khối đồng phục đội */
/** Màu hình trên kệ danh mục */
const KE: Record<string, { c1?: string; c2?: string }> = {
  "Quần áo CLB/Đội tuyển": { c1: "#c4283f", c2: "#f2c230" }, "Quần áo không logo": { c1: "#1e6fc2", c2: "#f5f5f3" }, "Quần áo trẻ em": { c1: "#f2c230", c2: "#1f2a5c" },
  "Giày bóng đá": { c1: "#26272b", c2: "#e8455c" }, "Giày thể thao": { c1: "#ece9e4", c2: "#a3122a" }, "Vớ/tất ống đồng": { c1: "#2e9d4b", c2: "#f5f5f3" },
};
/** So tên theo bảng chữ cái tiếng Việt, số theo giá trị ("CV" cạnh "CV Glac") */
const byName = new Intl.Collator("vi", { sensitivity: "base", numeric: true }).compare;

export default function Storefront({ data, updated }: { data: Packed; updated: string }) {
  const { site, list: S, setList, ret, favs } = useShop();
  const [fopen, setFopen] = useState(false);
  const products = useMemo(() => unpack(data), [data]);
  const l = links(site);
  const grid = useRef<HTMLDivElement>(null);
  const focusFrom = useRef(-1);
  const cu = useRef<Map<string, DOMRect> | null>(null);

  const range = PRICE_RANGES.find((r) => r.id === S.price);
  // A6: lựa chọn lọc theo danh mục đang xem: size đang còn hàng, hãng (kèm số SP)
  const inCat = useMemo(() => products.filter((p) => S.cat === "Tất cả" || p.cat === S.cat), [products, S.cat]);
  const sizeOpts = useMemo(() => [...new Set(inCat.flatMap((p) => p.variants.filter((v) => v.size && v.stock > 0).map((v) => sizeChung(v.size))))].sort((a, b) => sizeKey(a) - sizeKey(b) || a.localeCompare(b)), [inCat]);
  const brandOpts = useMemo(() => Object.entries(inCat.reduce<Record<string, number>>((a, p) => { if (p.brand) a[p.brand] = (a[p.brand] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]), [inCat]);
  const mauOpts = useMemo(() => demMau(inCat), [inCat]);
  const nFilter = [S.brand, S.fav, S.st].filter(Boolean).length;   // giá, size, màu nằm ngoài "Lọc thêm" nên không đếm
  // M7: tên CLB/đội tuyển quen gọi ("mu", "man u", "barcelona"…) → đúng áo của đội đó; phần chữ còn lại tìm như thường
  // (chỉ dò tên đội của từng món khi khách gõ tìm, để mở trang nhanh)
  const doiCua = useMemo(() => { let m: Map<string, ReturnType<typeof clubsOf>> | null = null; return (id: string) => (m ??= new Map(products.map((p) => [p.id, clubsOf(p.title, p.name)]))).get(id)!; }, [products]);
  // Hiểu câu khách gõ: tên đội, tên màu ("áo đỏ"), size đứng cuối ("giày 42", "áo size L"); còn lại là chữ để tìm
  const cau = useMemo(() => {
    const { clubs, tho } = parseClubQuery(S.q), m = mauTrongCau(tho), w = m.con.split(/\s+/).filter(Boolean), z = sizeChung(w.at(-1) ?? "");
    const size = z && (w.length > 1 || m.mau || clubs.length) && products.some((p) => p.variants.some((v) => v.size && sameSize(v.size, z))) ? z : "";
    if (size) w.pop();
    return { clubs, mau: m.mau, chu: m.chu, size, tu: chuTim(w.filter((x) => x !== "size" && x !== "cỡ").join(" ")).split(" ").filter(Boolean), ca: chuTim(tho).split(" ").filter(Boolean) };
  }, [S.q, products]);
  /** Bộ lọc khách bấm, và bộ lọc tính cả màu, size khách gõ trong ô tìm (thẻ tự hiện đúng màu, chọn sẵn đúng size, đúng giá) */
  const bam = useMemo<Loc>(() => ({ mau: S.mau, size: S.size, gia: S.price }), [S.mau, S.size, S.price]);
  const loc = useMemo<Loc>(() => ({ ...bam, mau: [...new Set([bam.mau, cau.mau].filter(Boolean))].join("+"), size: bam.size || cau.size }), [bam, cau]);
  const { found, chuaGhi } = useMemo(() => {
    const { clubs, size, tu, ca } = cau, hop = (p: Product, l: Loc) => (bam.mau || l.size ? conLoc(p, l) : dungLoc(p, l).length > 0);   // chấm màu, size: chỉ món còn hàng; gõ tên màu, lọc giá: món hết vẫn ra, xếp sau
    const ten = new Map<string, string>(), tenCua = (p: Product) => ten.get(p.id) ?? ten.set(p.id, ` ${chuTim(`${p.name} ${p.title}`)} `).get(p.id)!;
    const ds = products.filter((p) => (S.cat === "Tất cả" || p.cat === S.cat) && (!S.st || (S.st === "in") === p.stock > 0) && (!clubs.length || doiCua(p.id).some((c) => clubs.includes(c)))
      && (!S.brand || p.brand === S.brand) && (!S.fav || favs.includes(p.id)));
    const coChu = (p: Product) => tu.every((w) => ` ${p.key}`.includes(` ${w}`));                       // đầu từ: gõ dở "barc" vẫn ra, "do" không khớp giữa chữ "tornado"
    const theo = (l: Loc) => ds.filter((p) => (coChu(p) && (hop(p, l) || (size && !bam.size && tenCua(p).includes(` ${size.toLowerCase()} `) && hop(p, { ...l, size: "" }))))
      || (ca.length > 1 && tenCua(p).includes(` ${ca.join(" ")} `) && hop(p, bam)));                       // dán đúng một đoạn tên sản phẩm
    let kq = theo(loc);
    if (!kq.length && ca.length) kq = ds.filter((p) => ca.every((w) => (cau.mau ? tenCua(p) : p.key).includes(w)) && hop(p, bam));   // không ra gì: tìm rộng hơn, cả giữa từ
    // lọc màu thì báo luôn số mẫu mà tên không ghi màu, để khách biết chúng không nằm trong kết quả
    const chuaGhi = loc.mau && S.mau !== CHUA_GHI ? ds.filter((p) => coChu(p) && conLoc(p, { ...loc, mau: CHUA_GHI })).length : 0;
    // xếp theo đúng giá đang ghi trên thẻ
    const gia = new Map(kq.map((p) => [p.id, giaMau(p, chonSan(p, loc)?.c ?? defaultColor(p), loc.gia).lo]));
    kq.sort((a, b) => (S.sort === "asc" ? gia.get(a.id)! - gia.get(b.id)! : S.sort === "desc" ? gia.get(b.id)! - gia.get(a.id)! : Number(b.feat) - Number(a.feat) || byName(a.name, b.name)))
      // hàng hết luôn xếp sau hàng còn (chủ shop yêu cầu 25/11); trong mỗi nhóm: theo giá nếu khách chọn, mặc định nổi bật trước rồi tên A–Z
      .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
    return { found: kq, chuaGhi };
  }, [products, doiCua, cau, bam, loc, S.cat, S.st, S.sort, S.brand, S.fav, S.mau, favs]);
  // Lọc, sắp xếp: thẻ trượt từ chỗ cũ sang chỗ mới (gõ tìm thì không, để chữ hiện kịp tay gõ)
  useLayoutEffect(() => { luotToi(grid.current, cu.current); cu.current = null; }, [found]);
  // Gợi ý đội khi đang gõ (chỉ đội đang có hàng trên web); câu tìm đã là tên đội thì thôi gợi ý
  const sugg = useMemo(() => {
    const q = S.q.trim(), pq = parseClubQuery(q);
    if (q.length < 2 || (pq.clubs.length && !pq.rest)) return [];
    return suggestClubs(q).map((c) => [c, products.filter((p) => doiCua(p.id).includes(c)).length] as const).filter(([, n]) => n > 0).slice(0, 6);
  }, [S.q, products, doiCua]);
  const shown = found.slice(0, S.limit), rest = found.length - shown.length, q = S.q.trim();
  const perCat = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.name, products.filter((p) => p.cat === c.name).length])), [products]);

  // Quay lại từ trang chi tiết: về đúng chỗ đang xem (trước khi vẽ nên không thấy trang nháy)
  useLayoutEffect(() => {
    const r = ret.current;
    ret.current = null;
    if (!r || r.url !== location.pathname + location.hash) return;
    const go = () => window.scrollTo({ top: r.y, left: 0, behavior: "instant" as ScrollBehavior });
    go(); requestAnimationFrame(go); const t = setTimeout(go, 80);
    return () => clearTimeout(t);
  }, [ret]);
  // Bấm nút tìm ở đầu trang khi đang ở trang khác: tới đây rồi đặt con trỏ vào ô tìm
  useEffect(() => {
    const fresh = searchIntent.at && Date.now() - searchIntent.at < 3000;
    searchIntent.at = 0;
    if (!fresh) return;
    const t = setTimeout(focusSearch, 60);
    return () => clearTimeout(t);
  }, []);
  // Bấm "Xem thêm": đưa con trỏ bàn phím tới sản phẩm đầu tiên vừa hiện
  useEffect(() => {
    if (focusFrom.current < 0) return;
    (grid.current?.children[focusFrom.current]?.querySelector("a.nm") as HTMLElement | null)?.focus();
    focusFrom.current = -1;
  }, [S.limit]);

  const set = (patch: Partial<typeof S>) => { if (!("q" in patch)) cu.current = ghiCho(grid.current); setList((s) => ({ ...s, ...patch, limit: PAGE })); };
  // Đổi danh mục: bỏ các bộ lọc không còn món nào ở danh mục mới (đỡ rơi vào danh sách trống)
  const doiDM = (c: string) => {
    const ps = products.filter((p) => c === "Tất cả" || p.cat === c);
    set({
      cat: c, ...(S.mau && !ps.some((p) => conLoc(p, { ...KHONG_LOC, mau: S.mau })) ? { mau: "" } : {}), ...(S.brand && !ps.some((p) => p.brand === S.brand) ? { brand: "" } : {}),
      ...(S.size && !ps.some((p) => conLoc(p, { ...KHONG_LOC, size: S.size })) ? { size: "" } : {}),
    });
  };
  const goCat = (c: string) => { doiDM(c); document.getElementById("san-pham")?.scrollIntoView({ behavior: scrollMode() }); };
  // Các mục đang lọc, bấm để bỏ từng mục
  const dang: [string, string, Partial<typeof S>][] = [];
  if (q) dang.push(["q", `“${q}”`, { q: "" }]);
  if (S.mau) dang.push(["mau", tenLocMau(S.mau), { mau: "" }]);
  if (S.size) dang.push(["size", `Size ${S.size}`, { size: "" }]);
  if (range) dang.push(["price", range.label, { price: "" }]);
  if (S.brand) dang.push(["brand", S.brand, { brand: "" }]);
  if (S.st) dang.push(["st", S.st === "in" ? "Còn hàng" : "Hết hàng", { st: "" }]);
  if (S.fav) dang.push(["fav", "Yêu thích", { fav: false }]);
  const boLoc = (patch: Partial<typeof S>) => { set(patch); document.getElementById("cnt")?.focus({ preventScroll: true }); };
  // "Xem các mẫu chưa ghi màu": bỏ chữ chỉ màu khỏi ô tìm, giữ phần còn lại
  const boMau = cau.chu.reduce((t, c) => t.replace(new RegExp(`(^|\\s)${c}(?=\\s|$)`, "i"), " "), S.q.normalize("NFC")).replace(cau.chu.length ? /(^|\s)m[àa]u(?=\s|$)/i : /$^/, " ").trim();

  return (
    <>
      <section id="danh-muc" className="sec wrap" aria-labelledby="dm-h">
        <div className="sh"><div><h2 id="dm-h">Danh mục</h2></div></div>
        <div className="cats">
          {CATEGORIES.map((c) => (
            <button key={c.name} type="button" className="cat" data-go={c.name} onClick={() => goCat(c.name)}>
              <i><Art kind={artKind("", c.name)} {...KE[c.name]} /></i><b>{c.name}</b><span>{perCat[c.name] ? `${perCat[c.name]} sản phẩm` : "Đang cập nhật"}</span>
            </button>
          ))}
        </div>
        {/* C3: trợ lý chọn đồ */}
        <Link className="cd-cta" href="/chon-do/" id="go-chon-do">
          <b>Chưa biết chọn gì?</b><span className="go">Trả lời vài câu, web tìm mẫu đúng size<Icon n="arrow" /></span>
        </Link>
      </section>

      <section id="san-pham" className="sec wrap" aria-labelledby="sp-h">
        <div className="sh"><div><h2 id="sp-h">Sản phẩm đang bán</h2><p className="sub">Chọn size, màu rồi thêm vào giỏ.{updated && ` Tồn kho cập nhật ngày ${updated}.`}</p></div></div>
        <div className="tools">
          <label className="search"><Icon n="search" /><input id="q" type="search" placeholder="Tìm: giày, áo, tất, mã SP…" aria-label="Tìm sản phẩm" value={S.q} onChange={(e) => set({ q: e.target.value })} /></label>
          {/* Lọc giá luôn hiện (chủ shop yêu cầu 24/11): không cần mở "Lọc thêm" */}
          <select className="sel gia" id="fgia" aria-label="Lọc theo giá" value={S.price} onChange={(e) => set({ price: e.target.value })}>
            <option value="">Mọi mức giá</option>{PRICE_RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
          {/* Size cũng luôn hiện: đó là câu hỏi đầu tiên của người mua giày, áo */}
          <select className="sel" id="fsz" aria-label="Lọc theo size còn hàng" value={S.size} onChange={(e) => set({ size: e.target.value })}>
            <option value="">Mọi size</option>{sizeOpts.map((s) => <option key={s} value={s}>Size {s} còn hàng</option>)}
          </select>
        </div>
        {sugg.length > 0 && (
          <div className="sugg" id="sugg" role="group" aria-label="Gợi ý tìm theo đội bóng">
            <span>Gợi ý:</span>
            {sugg.map(([c, n]) => <button key={c.name} type="button" className="chip" data-sg={c.q} onClick={() => set({ q: c.q })}>{c.name} ({n})</button>)}
          </div>
        )}
        <div className="filters">
          <button type="button" className="fbtn" id="flt" aria-expanded={fopen} aria-controls="fpanel" onClick={() => setFopen(!fopen)}>
            <Icon n="filter" />Lọc thêm{nFilter > 0 && <b className="cnt">{nFilter}</b>}
          </button>
          {/* Lọc theo màu: chấm màu có trong danh mục đang xem, chỉ tính màu còn hàng */}
          {mauOpts.length > 1 && (
            <div className="maus" id="maus" role="group" aria-label="Lọc theo màu còn hàng">
              {mauOpts.map((x) => (
                <button key={x.id} type="button" className="mau" data-mau={x.id} style={{ "--sw": x.hex } as CSSProperties} aria-pressed={S.mau === x.id} title={x.label}
                  aria-label={`Màu ${x.label.toLowerCase()}, ${x.n} sản phẩm`} onClick={() => set({ mau: S.mau === x.id ? "" : x.id })} />
              ))}
            </div>
          )}
          <div className="fpanel" id="fpanel" data-open={fopen}>
            <select className="sel" id="st" aria-label="Tình trạng" value={S.st} onChange={(e) => set({ st: e.target.value })}>
              <option value="">Mọi tình trạng</option><option value="in">Còn hàng</option><option value="out">Hết hàng</option>
            </select>
            <select className="sel" id="fhang" aria-label="Lọc theo hãng" value={S.brand} onChange={(e) => set({ brand: e.target.value })}>
              <option value="">Mọi hãng</option>{brandOpts.map(([b, n]) => <option key={b} value={b}>{b} ({n})</option>)}
            </select>
            <select className="sel" id="so" aria-label="Sắp xếp" value={S.sort} onChange={(e) => set({ sort: e.target.value })}>
              <option value="">Sắp xếp</option><option value="asc">Giá thấp → cao</option><option value="desc">Giá cao → thấp</option>
            </select>
            <button type="button" className="chip" id="ffav" aria-pressed={S.fav} onClick={() => set({ fav: !S.fav })}><Icon n={S.fav ? "heart-on" : "heart"} />Yêu thích ({favs.length})</button>
          </div>
        </div>
        <div className="chips" role="group" aria-label="Lọc theo danh mục">
          {["Tất cả", ...CATEGORIES.map((c) => c.name)].map((c) => (
            <button key={c} type="button" className="chip" data-c={c} aria-pressed={c === S.cat} onClick={() => doiDM(c)}>{c}</button>
          ))}
        </div>
        {dang.length > 0 && (
          <div className="dang" id="dang" role="group" aria-label="Đang lọc, bấm để bỏ từng mục">
            {dang.map(([k, t, bo]) => <button key={k} type="button" className="chip bo" data-bo={k} aria-label={`Bỏ lọc: ${t}`} onClick={() => boLoc(bo)}>{t}<Icon n="close" /></button>)}
            {(nFilter > 0 || S.price || S.size || S.mau) && <button type="button" className="clr" id="fclear" onClick={() => boLoc({ size: "", price: "", brand: "", fav: false, st: "", mau: "" })}>Xóa lọc</button>}
          </div>
        )}
        <p className="count" id="cnt" aria-live="polite" tabIndex={-1}>{rest > 0 && `Đang xem ${shown.length}/`}{found.length} sản phẩm{S.cat !== "Tất cả" && ` trong “${S.cat}”`}{q && ` cho “${q}”`}{S.mau && `, ${tenLocMau(S.mau).toLowerCase()}`}{S.size && `, còn size ${S.size}`}{range && `, giá ${range.label.toLowerCase()}`}{S.brand && `, hãng ${S.brand}`}{S.fav && ", trong Yêu thích"}</p>
        {chuaGhi > 0 && (
          <p className="chuaghi" id="chuaghi">{chuaGhi} mẫu khác chưa ghi màu. <button type="button" className="clr" onClick={() => boLoc({ mau: CHUA_GHI, q: boMau })}>Xem các mẫu đó</button></p>
        )}
        <div className="grid" id="grid" ref={grid}>
          {shown.length ? shown.map((p) => <Card key={p.id} p={p} loc={loc} />) : <p className="empty">{S.fav && !favs.length ? "Bạn chưa lưu sản phẩm nào vào Yêu thích. Bấm hình trái tim trên sản phẩm để lưu." : sugg.length ? <>Chưa thấy sản phẩm cho “{q}”. Bấm một gợi ý đội bóng ở trên nhé.</> : <>Không tìm thấy sản phẩm phù hợp{q && ` với “${q}”`}. Thử bỏ bớt bộ lọc, hoặc nhắn shop để hỏi nhé.</>}</p>}
        </div>
        <div className="more" id="more" hidden={rest <= 0}>
          <button type="button" className="btn ghost" id="moreb" onClick={() => { focusFrom.current = shown.length; setList((s) => ({ ...s, limit: s.limit + PAGE })); }}>
            Xem thêm {Math.min(PAGE, rest)} sản phẩm (còn {rest})
          </button>
        </div>
      </section>

      <section className="sec wrap" aria-labelledby="dp-h">
        <div className="promo">
          <div>
            <h2 id="dp-h">Đồng phục đội nhóm, công ty</h2>
            <p>Chọn mẫu, số lượng theo size, danh sách in tên số rồi gửi đơn cho shop. In tên + số từ 5 bộ 15.000đ/bộ, từ 10 bộ 10.000đ/bộ.</p>
            <div className="hbtns2">
              <Link className="btn" href="/dat-doi/" id="go-dat-doi"><Icon n="tag" />Đặt đồng phục đội</Link>
              <a className="btn ghost light" data-zl href={l.zalo} target="_blank" rel="noopener"><Icon n="chat" />Nhắn Zalo tư vấn</a>
            </div>
          </div>
          {/* Đội hình: áo tản ra thành hàng khi cuộn tới */}
          <div className="kit" aria-hidden="true">{["#f2c230", "#f5f5f3", "#f5f5f3", "#f5f5f3", "#f5f5f3"].map((c, k) => <Art key={k} kind="jersey" c1={c} c2={k ? "#1f2a5c" : "#26272b"} />)}</div>
        </div>
      </section>
    </>
  );
}
