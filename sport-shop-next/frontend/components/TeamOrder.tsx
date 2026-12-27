"use client";
/* B2: Đặt đồng phục đội — chọn mẫu, màu, số lượng theo size, danh sách in tên + số, logo đội → tin nhắn gửi shop.
   Giá in tên + số do chủ shop xác nhận (24/11/2026): từ 5 bộ 15.000đ/bộ, từ 10 bộ 10.000đ/bộ; dưới 5 bộ shop báo giá.
   Logo đội: shop báo giá. Không thanh toán online. */
import { useEffect, useMemo, useState } from "react";
import { artColors, colorStock, defaultColor, dropParam, fromLink, links, money, PRINT_PRICES, sameSize, sizeChung, sizeKey, toLink, type Product } from "@/lib/shop";
import { Gia } from "./Gia";
import JerseyPreview, { bestInk, contrast, FONTS, INK, LOGO, type FontId, type InkId, type LogoId } from "./JerseyPreview";
import { copyText, shareLink } from "./Extras";
import { Icon } from "./Icons";
import { danMess, useMess } from "./Mess";
import { useShop } from "./Providers";

type Player = { name: string; num: string; size: string };
const MAX_NAME = 15;
/** M8: đơn đội gói vào link (?don=…) để đội trưởng gửi đồng đội kiểm tra hoặc gửi shop */
type SharedOrder = { v: 1; p: string; c?: string; q?: Record<string, number>; pr?: boolean; n?: [string, string, string][]; l?: boolean; t?: string; w?: string; g?: string; f?: string; k?: string; lp?: string };
const cleanName = (s: unknown) => String(s ?? "").toUpperCase().slice(0, MAX_NAME);
const cleanNum = (s: unknown) => String(s ?? "").replace(/\D/g, "").slice(0, 2);
const cleanText = (s: unknown) => String(s ?? "").slice(0, 200);
const SIZE_THAT = /^(\d{1,2}|XS|S|M|L|XL|XXL|XXXL|[2-6]XL)$/;

/** Giá in tên + số mỗi bộ theo tổng số bộ; null = shop báo giá */
export function printPrice(sets: number): number | null {
  const t = PRINT_PRICES.find((x) => sets >= x.min);
  return t ? t.price : null;
}

export default function TeamOrder({ products }: { products: Product[] }) {
  const { site, toast } = useShop();
  const l = links(site);
  const [pid, setPid] = useState("");
  const p = products.find((x) => x.id === pid);
  const [color, setColor] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [print, setPrint] = useState(true);
  const [players, setPlayers] = useState<Player[]>([]);
  const [logo, setLogo] = useState(false);
  const [team, setTeam] = useState("");
  const [who, setWho] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; where: string } | null>(null);
  // T1: xem trước áo in – kiểu chữ, màu chữ (tự chọn màu dễ đọc theo màu áo cho tới khi khách tự chọn), vị trí logo
  const [font, setFont] = useState<FontId>("dam");
  const [ink, setInk] = useState<InkId | "">("");
  const [logoPos, setLogoPos] = useState<LogoId>("trai");
  const [side, setSide] = useState<"sau" | "truoc">("sau");
  const [xem, setXem] = useState(0);
  // T3: tìm mẫu đủ hàng cho cả đội
  const [nhom, setNhom] = useState<"lon" | "nho">("lon");
  const [can, setCan] = useState<Record<string, number>>({});

  // Mở link đơn đội được chia sẻ: điền lại mẫu, màu, số lượng, danh sách in, logo, tên đội, liên hệ, ghi chú
  useEffect(() => {
    const raw = new URLSearchParams(location.search).get("don");
    if (raw === null) return;
    dropParam("don");
    const d = fromLink<SharedOrder>(raw);
    const x = d && typeof d === "object" ? products.find((y) => y.id === d.p) : undefined;
    if (!d || !x) { toast("Link đơn đội không đúng hoặc mẫu áo không còn bán."); return; }
    const sz = x.sizes.filter(Boolean);
    setPid(x.id);
    setColor(d.c && x.colors.includes(d.c) ? d.c : defaultColor(x));
    setQty(Object.fromEntries(Object.entries(d.q ?? {}).filter(([s, n]) => sz.includes(s) && Number.isInteger(n) && n > 0).map(([s, n]) => [s, Math.min(999, n)])));
    setPrint(d.pr !== false);
    setPlayers((Array.isArray(d.n) ? d.n : []).slice(0, 60).map((r) => ({ name: cleanName(r?.[0]), num: cleanNum(r?.[1]), size: sz.includes(String(r?.[2])) ? String(r?.[2]) : "" })));
    setLogo(!!d.l); setTeam(cleanText(d.t)); setWho(cleanText(d.w)); setNote(cleanText(d.g));
    if (FONTS.some((y) => y.id === d.f)) setFont(d.f as FontId);
    if (INK.some((y) => y.id === d.k)) setInk(d.k as InkId);
    if (LOGO.some((y) => y.id === d.lp)) setLogoPos(d.lp as LogoId);
    toast("Đã mở đơn đặt đội được chia sẻ. Kiểm tra lại rồi gửi shop.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shareOrder = () => {
    if (!p) return;
    const o: SharedOrder = { v: 1, p: p.id, c: color, q: Object.fromEntries(Object.entries(qty).filter(([, n]) => n > 0)), pr: print,
      n: players.filter((x) => x.name || x.num || x.size).map((x) => [x.name, x.num, x.size]), l: logo, t: team, w: who, g: note, f: font, k: inkId, lp: logoPos };
    void shareLink(`${location.origin}/dat-doi/?don=${toLink(o)}`, "Đơn đặt đồng phục đội – SPORT 238", toast);
  };

  const choose = (id: string) => {
    const x = products.find((y) => y.id === id);
    setPid(id); setColor(x ? defaultColor(x) : ""); setQty({}); setMsg(null);
  };
  const sizes = p ? p.sizes.filter(Boolean) : [];
  const variantOf = (s: string) => p?.variants.find((v) => v.color === color && v.size === s);
  const sets = sizes.reduce((a, s) => a + (qty[s] || 0), 0);
  const shirt = sizes.reduce((a, s) => a + (qty[s] || 0) * (variantOf(s)?.price ?? 0), 0);
  const unit = print ? printPrice(sets) : 0;
  const printTotal = print && unit ? unit * sets : 0;
  const over = sizes.filter((s) => (qty[s] || 0) > (variantOf(s)?.stock ?? 0));
  const named = players.filter((x) => x.name.trim() || x.num.trim());
  const dupNums = [...new Set(named.map((x) => x.num.trim()).filter((n, i, a) => n && a.indexOf(n) !== i))];
  const hx = p ? artColors(p, color) : [], body = hx[0] ?? "#d9d6d6", trim = hx[1] ?? (contrast(body, "#ffffff") > 3 ? "#ffffff" : "#222222");
  const inkId: InkId = ink || bestInk(body), inkHex = INK.find((x) => x.id === inkId)!.hex, kho = contrast(inkHex, body) < 2.2;
  const shown = named[Math.min(xem, Math.max(0, named.length - 1))];
  const fontLb = FONTS.find((x) => x.id === font)!.label, inkLb = INK.find((x) => x.id === inkId)!.label, logoLb = LOGO.find((x) => x.id === logoPos)!.label;
  // T3: mỗi mẫu + màu trong nhóm: còn đủ hàng cho số lượng đội cần không, thiếu size nào
  const pool = products.filter((x) => (nhom === "nho") === (x.cat === "Quần áo trẻ em"));
  // chỉ size thật (Sapo có vài "size" nhập lộn như "S-Hồng"), xếp S → M → L → XL → XXL → 3XL…; trẻ em: số tăng dần
  const canSizes = [...new Set(pool.flatMap((x) => x.sizes.filter((z) => SIZE_THAT.test(z)).map(sizeChung)))].sort((a, b) => sizeKey(a) - sizeKey(b));
  const canTong = canSizes.reduce((a, z) => a + (can[z] || 0), 0);
  const ketQua = useMemo(() => {
    if (!canTong) return [];
    return pool.flatMap((x) => x.colors.map((c) => {
      const thieu = canSizes.filter((z) => can[z]).map((z) => [z, Math.max(0, (can[z] || 0) - x.variants.filter((v) => v.color === c && sameSize(v.size, z)).reduce((a, v) => a + v.stock, 0))] as const).filter(([, k]) => k > 0);
      const gia = Math.min(...x.variants.filter((v) => v.color === c).map((v) => v.price));
      return { x, c, thieu, tong: thieu.reduce((a, [, k]) => a + k, 0), gia };
    })).filter((r) => r.tong < canTong).sort((a, b) => a.tong - b.tong || a.gia - b.gia || a.x.name.localeCompare(b.x.name, "vi")).slice(0, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [can, nhom, products]);
  const chonMau = (x: Product, c: string) => {
    setPid(x.id); setColor(c); setMsg(null);
    setQty(Object.fromEntries(Object.entries(can).flatMap(([z, k]) => { const s = x.sizes.find((y) => sameSize(y, z)); return k > 0 && s ? [[s, k]] : []; })));
    setTimeout(() => document.getElementById("tm-b2")?.scrollIntoView({ block: "start" }), 50);
  };

  const text = useMemo(() => {
    if (!p) return "";
    const v0 = p.variants.find((v) => v.color === color);
    const lines = [
      "Chào shop, đội mình muốn đặt đồng phục:",
      `Mẫu: ${p.name}${p.colors.length > 1 || color !== "Mặc định" ? ` – màu ${color}` : ""} [${v0?.sku ?? p.id}]`,
      `Số lượng: ${sizes.filter((s) => qty[s]).map((s) => `${s} × ${qty[s]}`).join(", ") || "chưa chọn"} (tổng ${sets} bộ)`,
      `Tiền áo (tạm tính): ${money(shirt)}`,
      print ? `In tên + số: có – ${unit ? `${sets} bộ × ${money(unit)} = ${money(printTotal)}` : "dưới 5 bộ, nhờ shop báo giá"}` : "In tên + số: không",
      ...(print && named.length ? ["Danh sách in:", ...named.map((x, i) => `${i + 1}. ${x.name.trim() || "(không tên)"} – số ${x.num.trim() || "?"} – size ${x.size || "?"}`)] : []),
      ...(print ? [`Kiểu in mình chọn trên web: ${fontLb.toLowerCase()}, màu chữ ${inkLb.toLowerCase()} (shop xác nhận khi chốt)`] : []),
      `Logo đội: ${logo ? `có – ${logoLb.toLowerCase()} (mình gửi file logo qua Zalo, nhờ shop báo giá)` : "không"}`,
      `Tạm tính: ${money(shirt + printTotal)}${(print && !unit) || logo ? " (chưa gồm phần shop báo giá)" : ""}`,
      ...(over.length ? [`Lưu ý: size ${over.join(", ")} vượt tồn kho trên web, nhờ shop kiểm tra lại.`] : []),
      ...(team.trim() ? [`Tên đội: ${team.trim()}`] : []),
      ...(who.trim() ? [`Người liên hệ: ${who.trim()}`] : []),
      ...(note.trim() ? [`Ghi chú: ${note.trim()}`] : []),
      "Shop xác nhận giúp mình nhé!",
    ];
    return lines.join(String.fromCharCode(10));
  }, [p, color, qty, sets, shirt, print, unit, printTotal, named, logo, team, who, note, over, sizes, fontLb, inkLb, logoLb]);
  const mess = useMess(sets ? text : "");

  const send = async (where: string) => {
    const ok = await copyText(text);
    setMsg({ ok, where });
    toast(ok ? "Đã sao chép đơn đặt đội" : "Chưa sao chép được, hãy sao chép thủ công");
  };
  const setP = (i: number, k: keyof Player, val: string) => setPlayers((a) => a.map((x, j) => (j === i ? { ...x, [k]: val } : x)));
  const groups = ["Quần áo không logo", "Quần áo CLB/Đội tuyển", "Quần áo trẻ em"].map((c) => [c, products.filter((x) => x.cat === c)] as const);

  return (
    <div className="team">
      <section className="tim" id="tm-tim" aria-labelledby="tm-tim-h">
        <h2 id="tm-tim-h">Tìm mẫu còn đủ hàng cho cả đội</h2>
        <p className="muted small">Nhập số áo đội cần theo từng size: web chỉ hiện mẫu, màu còn hàng, mẫu đủ hàng ở trên cùng.</p>
        <div className="seg" role="group" aria-label="Áo cho">
          <button type="button" id="tm-lon" aria-pressed={nhom === "lon"} onClick={() => { setNhom("lon"); setCan({}); }}>Người lớn</button>
          <button type="button" id="tm-nho" aria-pressed={nhom === "nho"} onClick={() => { setNhom("nho"); setCan({}); }}>Trẻ em</button>
        </div>
        <div className="qgrid">
          {canSizes.map((z) => (
            <label key={z} className="qcell"><span>Size {z}</span>
              <input className="inp" type="number" inputMode="numeric" min={0} max={999} data-can={z} value={can[z] || ""} placeholder="0"
                onChange={(e) => { const k = Math.max(0, Math.min(999, Math.floor(Number(e.target.value) || 0))); setCan((o) => ({ ...o, [z]: k })); }} />
            </label>
          ))}
        </div>
        {canTong > 0 && (
          <div className="kqs" aria-live="polite">
            <p><b>{canTong} bộ</b> – {ketQua.filter((r) => !r.tong).length ? `${ketQua.filter((r) => !r.tong).length} mẫu/màu còn đủ hàng` : "chưa có mẫu nào đủ hết, dưới đây là mẫu thiếu ít nhất"}:</p>
            <ul>{ketQua.map((r) => (
              <li key={r.x.id + r.c} className={"kq" + (r.tong ? " thieu" : "")} data-kq={`${r.x.id}|${r.c}`}>
                <span className="sw" style={{ background: artColors(r.x, r.c)[0] ?? "var(--surface-2)" }} aria-hidden="true" />
                <span className="kt"><b>{r.x.name}</b><small>{r.c !== "Mặc định" ? `Màu ${r.c} · ` : ""}từ {money(r.gia)}</small>
                  <small className={r.tong ? "bad" : "ok"}>{r.tong ? `Thiếu: ${r.thieu.map(([z, k]) => `size ${z} ${k} áo`).join(", ")}` : "Còn đủ hàng"}</small></span>
                <button type="button" className="btn ghost sm" data-chon={`${r.x.id}|${r.c}`} onClick={() => chonMau(r.x, r.c)}>Chọn mẫu này</button>
              </li>))}
            </ul>
          </div>
        )}
      </section>
      <ol className="steps2">
        <li>
          <h2>1. Chọn mẫu áo</h2>
          <label className="fld"><span>Mẫu áo</span>
            <select className="sel" id="tm-sp" value={pid} onChange={(e) => choose(e.target.value)}>
              <option value="">— Chọn mẫu áo —</option>
              {groups.map(([c, list]) => list.length > 0 && <optgroup key={c} label={c}>{list.map((x) => <option key={x.id} value={x.id}>{x.name} – {money(x.min)}{x.stock > 0 ? "" : " (tạm hết)"}</option>)}</optgroup>)}
            </select>
          </label>
          <p className="muted small">Không thấy mẫu ưng ý? Nhắn shop để được tư vấn thêm mẫu.</p>
          {p && p.colors.length > 1 && (
            <div className="grp"><div className="lab">Màu: <small>{color}</small></div>
              <div className="opts">{p.colors.map((c) => <button key={c} type="button" className="opt" data-tcol={c} aria-pressed={c === color} onClick={() => { setColor(c); setMsg(null); }}>{c}<small> còn {colorStock(p, c)}</small></button>)}</div>
            </div>
          )}
        </li>
        {p && (
          <li id="tm-b2">
            <h2>2. Số lượng theo size</h2>
            {sizes.length ? (
              <div className="qgrid">
                {sizes.map((s) => {
                  const v = variantOf(s), st = v?.stock ?? 0;
                  return (
                    <label key={s} className="qcell"><span>Size {s} <small>{st ? `còn ${st}` : "hết"}</small></span>
                      <input className="inp" type="number" inputMode="numeric" min={0} max={999} data-tq={s} value={qty[s] || ""} placeholder="0"
                        onChange={(e) => { const n = Math.max(0, Math.min(999, Math.floor(Number(e.target.value) || 0))); setQty((q) => ({ ...q, [s]: n })); setMsg(null); }} />
                    </label>
                  );
                })}
              </div>
            ) : <p className="note">Mẫu này chưa có thông tin size. Nhắn shop để được tư vấn.</p>}
            {over.length > 0 && <p className="ow" id="tm-over"><Icon n="warn" />Size {over.join(", ")} vượt tồn kho trên web, shop sẽ kiểm tra lại khi chốt đơn.</p>}
          </li>
        )}
        {p && (
          <li>
            <h2>3. In tên, số áo và logo</h2>
            <label className="ck"><input type="checkbox" id="tm-in" checked={print} onChange={(e) => setPrint(e.target.checked)} />In tên và số áo</label>
            {print && (
              <>
                <p className="muted small" id="tm-gia-in">Giá in tên + số: từ 5 bộ {money(PRINT_PRICES.find((x) => x.min === 5)!.price)}/bộ, từ 10 bộ {money(PRINT_PRICES.find((x) => x.min === 10)!.price)}/bộ; dưới 5 bộ shop báo giá.</p>
                <div className="plist">
                  {players.map((x, i) => (
                    <div className="prow" key={i}>
                      <label className="fld"><span>Tên in (tối đa {MAX_NAME} ký tự)</span><input className="inp" data-pn={i} maxLength={MAX_NAME} value={x.name} onChange={(e) => setP(i, "name", e.target.value.toUpperCase())} /></label>
                      <label className="fld sm"><span>Số áo</span><input className="inp" data-pnum={i} inputMode="numeric" value={x.num} onChange={(e) => setP(i, "num", e.target.value.replace(/\D/g, "").slice(0, 2))} /></label>
                      <label className="fld sm"><span>Size</span>
                        <select className="sel" data-psz={i} value={x.size} onChange={(e) => setP(i, "size", e.target.value)}><option value="">–</option>{sizes.map((s) => <option key={s}>{s}</option>)}</select>
                      </label>
                      <button type="button" className="rmi" aria-label={`Xóa cầu thủ thứ ${i + 1}`} onClick={() => setPlayers((a) => a.filter((_, j) => j !== i))}><Icon n="trash" /></button>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn ghost sm" id="tm-them" onClick={() => setPlayers((a) => [...a, { name: "", num: "", size: "" }])}><Icon n="plus" />Thêm cầu thủ</button>
                {named.length > 0 && named.length !== sets && <p className="ow" id="tm-lech"><Icon n="warn" />Danh sách in có {named.length} người, số lượng áo là {sets} bộ.</p>}
                {dupNums.length > 0 && <p className="ow" id="tm-trung"><Icon n="warn" />Trùng số áo: {dupNums.join(", ")}.</p>}
              </>
            )}
            <label className="ck"><input type="checkbox" id="tm-logo" checked={logo} onChange={(e) => setLogo(e.target.checked)} />In logo đội (gửi file logo cho shop qua Zalo; shop báo giá)</label>
            {(print || logo) && (
              <div className="jpv" id="tm-xem">
                <div className="jpa">
                  {/* đổi mặt trước/sau: áo xoay một vòng nửa */}
                  <div className="lat" key={side}><JerseyPreview body={body} trim={trim} name={shown?.name ?? ""} num={shown?.num ?? ""} font={font} ink={inkId} logo={logo ? logoPos : ""} side={side} /></div>
                  <div className="seg" role="group" aria-label="Xem mặt áo">
                    <button type="button" id="tm-sau" aria-pressed={side === "sau"} onClick={() => setSide("sau")}>Mặt sau</button>
                    <button type="button" id="tm-truoc" aria-pressed={side === "truoc"} onClick={() => setSide("truoc")}>Mặt trước</button>
                  </div>
                </div>
                <div className="jpo">
                  <p className="muted small">Hình minh họa để đội hình dung. Kiểu chữ, cỡ chữ thật do shop in và xác nhận khi chốt đơn.</p>
                  {named.length > 1 && (
                    <label className="fld"><span>Xem áo của</span>
                      <select className="sel" id="tm-ai" value={Math.min(xem, named.length - 1)} onChange={(e) => setXem(+e.target.value)}>
                        {named.map((x, i) => <option key={i} value={i}>{x.name || "(chưa có tên)"} – số {x.num || "?"}</option>)}
                      </select>
                    </label>
                  )}
                  {print && (
                    <>
                      <div className="lab">Kiểu chữ</div>
                      <div className="opts">{FONTS.map((x) => <button key={x.id} type="button" className="opt" data-font={x.id} aria-pressed={font === x.id} onClick={() => setFont(x.id)}>{x.label}</button>)}</div>
                      <div className="lab">Màu chữ</div>
                      <div className="opts">{INK.map((x) => <button key={x.id} type="button" className="opt" data-ink={x.id} aria-pressed={inkId === x.id} style={{ ["--sw" as string]: x.hex }} onClick={() => setInk(x.id)}>{x.label}</button>)}</div>
                      {kho && <p className="ow" id="tm-kho"><Icon n="warn" />Chữ {inkLb.toLowerCase()} khó đọc trên màu áo này, nên chọn màu chữ khác.</p>}
                    </>
                  )}
                  {logo && (
                    <>
                      <div className="lab">Vị trí logo</div>
                      <div className="opts">{LOGO.map((x) => <button key={x.id} type="button" className="opt" data-logo={x.id} aria-pressed={logoPos === x.id} onClick={() => { setLogoPos(x.id); setSide("truoc"); }}>{x.label}</button>)}</div>
                    </>
                  )}
                </div>
              </div>
            )}
          </li>
        )}
        {p && (
          <li>
            <h2>4. Thông tin đội và gửi đơn</h2>
            <div className="frow">
              <label className="fld"><span>Tên đội (không bắt buộc)</span><input className="inp" id="tm-doi" value={team} onChange={(e) => setTeam(e.target.value)} /></label>
              <label className="fld"><span>Người liên hệ (không bắt buộc)</span><input className="inp" id="tm-ten" value={who} onChange={(e) => setWho(e.target.value)} /></label>
            </div>
            <label className="fld"><span>Ghi chú (không bắt buộc)</span><textarea className="inp ta" id="tm-gc" rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
            <div className="tsum" aria-live="polite">
              <p><span>Tổng số bộ</span><b id="tm-bo">{sets}</b></p>
              <p><span>Tiền áo (tạm tính)</span><b id="tm-ao">{money(shirt)}</b></p>
              {print && <p><span>In tên + số</span><b id="tm-in-tien">{sets === 0 ? "–" : unit ? `${money(unit)} × ${sets} = ${money(printTotal)}` : "Shop báo giá (dưới 5 bộ)"}</b></p>}
              <p className="tt"><span>Tạm tính</span><b id="tm-tong"><Gia t={money(shirt + printTotal)} /></b></p>
            </div>
            <textarea className="inp ta" id="tm-msg" readOnly rows={8} value={text} aria-label="Tin nhắn đặt đồng phục gửi shop" />
            {msg && <p className={"cpok " + (msg.ok ? "ok" : "bad")} role="status">{msg.ok ? (msg.where === "Messenger" ? mess.may ? `Đã sao chép. ${danMess()}` : "Messenger đã điền sẵn đơn, bạn chỉ cần bấm Gửi. Nếu khung chat trống: bấm giữ rồi chọn Dán." : `Đã sao chép. ${msg.where ? `Trong ${msg.where}, dán vào khung chat rồi gửi cho shop.` : "Mở Zalo hoặc Messenger, dán rồi gửi."}`) : "Chưa sao chép được tự động. Hãy chọn hết chữ trong khung trên, sao chép rồi dán vào chat."}</p>}
            <div className="tact">
              <a className="btn" id="tm-zalo" data-zl href={l.zalo} target="_blank" rel="noopener" onClick={(e) => { if (!sets) { e.preventDefault(); toast("Bạn chưa nhập số lượng"); return; } void send("Zalo"); }}><Icon n="chat" />Sao chép đơn & mở Zalo</a>
              <a className="btn ghost" id="tm-mess" href={mess.href} target="_blank" rel="noopener" onClick={(e) => { if (!sets) { e.preventDefault(); toast("Bạn chưa nhập số lượng"); return; } void send("Messenger"); }}><Icon n="messenger" />{mess.may ? "Sao chép đơn & mở Messenger" : "Mở Messenger (đơn điền sẵn)"}</a>
              <button type="button" className="btn ghost" id="tm-link" onClick={shareOrder}><Icon n="share" />Gửi link đơn cho đồng đội</button>
            </div>
            <p className="muted small">Link đơn giữ đủ mẫu áo, số lượng, danh sách in tên số: đồng đội mở ra kiểm tra, sửa rồi gửi shop.</p>
          </li>
        )}
      </ol>
    </div>
  );
}
