"use client";
/* C3: trợ lý chọn đồ – hỏi từng câu, mỗi lựa chọn ghi sẵn số mẫu còn hàng; kết quả là thẻ sản phẩm có size chọn sẵn, thêm giỏ được ngay.
   Câu trả lời nằm trên địa chỉ trang (?can=…&size=…): gửi link cho người khác, hoặc quay lại từ trang sản phẩm vẫn thấy kết quả. */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { answered, askText, clubsIn, countAt, describe, findItems, fromQuery, needOf, NEEDS, poolOf, sizeKind, sizesIn, stepsFor, toQuery, validBody, type Ans, type StepId } from "@/lib/chon-do";
import { artKind } from "@/lib/art";
import { PAGE, PRICE_RANGES, unpack, type Packed } from "@/lib/shop";
import { AskShop } from "./Extras";
import { Art, Icon } from "./Icons";
import { Card } from "./Shop";

/** Màu hình của từng lựa chọn */
const VE: Record<string, string> = { "Quần áo CLB/Đội tuyển": "#c4283f", "Quần áo không logo": "#1e6fc2", "Quần áo trẻ em": "#f2c230", "Vớ/tất ống đồng": "#2e9d4b" };
const count = (n: number) => (n ? `${n} mẫu còn hàng` : "Tạm hết hàng");

export default function ChonDo({ data }: { data: Packed }) {
  const products = useMemo(() => unpack(data), [data]);
  const [a, setA] = useState<Ans>({});
  const [at, setAt] = useState<StepId | "kq">("can");
  const [ready, setReady] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [showNo, setShowNo] = useState(false);
  const [cao, setCao] = useState("");
  const [nang, setNang] = useState("");
  const [err, setErr] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const focusFrom = useRef(-1);

  // Mở bằng link có sẵn câu trả lời: tới thẳng câu chưa trả lời (hoặc kết quả)
  useEffect(() => {
    const x = fromQuery(location.search);
    setA(x);
    if (x.can) setAt(stepsFor(x).find((s) => !answered(x, s)) ?? "kq");
    if (x.cao && x.nang) { setCao(String(x.cao)); setNang(String(x.nang)); }
    setReady(true);
  }, []);
  // Ghi câu trả lời lên địa chỉ trang (không tải lại trang)
  useEffect(() => {
    if (!ready) return;
    const q = toQuery(a);
    history.replaceState(history.state, "", location.pathname + (q ? "?" + q : ""));
  }, [a, ready]);
  // Sang câu mới: đưa con trỏ (và trình đọc màn hình) tới tiêu đề câu đó
  useEffect(() => { if (moved.current) { moved.current = false; head.current?.focus(); } }, [at]);
  // Bấm "Xem thêm": con trỏ tới mẫu đầu tiên vừa hiện
  useEffect(() => {
    if (focusFrom.current < 0) return;
    (grid.current?.children[focusFrom.current]?.querySelector("a.nm") as HTMLElement | null)?.focus();
    focusFrom.current = -1;
  }, [limit]);

  const steps = stepsFor(a);
  const n = needOf(a.can), kind = sizeKind(a), d = describe(a);
  const answer = (patch: Partial<Ans>) => {
    let nx: Ans = { ...a, ...patch };
    if (patch.can && patch.can !== a.can) nx = { can: patch.can };                       // đổi món cần mua: hỏi lại từ đầu
    else if (patch.ai && patch.ai !== a.ai) nx = { can: a.can, ai: patch.ai, gia: a.gia };  // đổi người lớn/trẻ em: size khác hẳn
    moved.current = true; setLimit(PAGE); setShowNo(false); setErr("");
    setA(nx); setAt(stepsFor(nx).find((s) => !answered(nx, s)) ?? "kq");
  };
  const goto = (s: StepId | "kq") => { moved.current = true; setErr(""); setAt(s); };
  const back = () => goto(at === "kq" ? steps[steps.length - 1] : steps[Math.max(0, steps.indexOf(at) - 1)]);
  const restart = () => { moved.current = true; setA({}); setCao(""); setNang(""); setErr(""); setAt("can"); };
  const byBody = (e: FormEvent) => {
    e.preventDefault();
    const h = Number(cao), w = Number(nang);
    if (!validBody(h, w)) { setErr("Nhập chiều cao từ 60 đến 230 cm và cân nặng từ 8 đến 200 kg."); return; }
    answer({ size: undefined, cao: h, nang: w });
  };

  const idx = at === "kq" ? steps.length : steps.indexOf(at);
  const title: Record<StepId, string> = {
    can: "Bạn cần mua gì?", ai: "Mua cho ai?", doi: "Bạn thích đội nào?",
    size: kind === "giay" ? "Bạn mang giày size mấy?" : "Bạn mặc size nào?", gia: "Tầm giá bạn muốn?",
  };
  const res = useMemo(() => (at === "kq" ? findItems(products, a) : null), [at, products, a]);

  return (
    <div className="cd" id="cd">
      {at !== "kq" && (
        <div className="cd-prog">
          <span id="cd-buoc">{n ? `Câu ${idx + 1}/${steps.length}` : "Câu 1"}</span>
          <span className="cd-bar" aria-hidden="true"><i style={{ width: `${((idx + 1) / Math.max(steps.length, 4)) * 100}%` }} /></span>
        </div>
      )}

      {at !== "kq" && (
        <section className="cd-step" aria-labelledby="cd-q" data-step={at}>
          <h2 id="cd-q" ref={head} tabIndex={-1}>{title[at]}</h2>

          {at === "can" && (
            <div className="cd-opts" role="group" aria-labelledby="cd-q">
              {NEEDS.map((x) => {
                const c = poolOf(products, { can: x.id, ai: "lon" }).length;
                return (
                  <button key={x.id} type="button" className="cd-opt" data-can={x.id} aria-pressed={a.can === x.id} disabled={!c && !x.ao} onClick={() => answer({ can: x.id })}>
                    <i><Art kind={artKind("", x.cat)} c1={VE[x.cat]} /></i><b>{x.label}</b><span>{x.sub}</span><em>{x.ao ? `${c} mẫu người lớn, có cả trẻ em` : count(c)}</em>
                  </button>
                );
              })}
            </div>
          )}

          {at === "ai" && (
            <div className="cd-opts two" role="group" aria-labelledby="cd-q">
              {(["lon", "nho"] as const).map((v) => {
                const c = poolOf(products, { can: a.can, ai: v }).length;
                return (
                  <button key={v} type="button" className="cd-opt" data-ai={v} aria-pressed={a.ai === v} disabled={!c} onClick={() => answer({ ai: v })}>
                    <i><Art kind={v === "lon" ? "tee" : "kids"} c1={v === "lon" ? "#1e6fc2" : "#f2c230"} /></i><b>{v === "lon" ? "Người lớn" : "Trẻ em"}</b><span>{count(c)}</span>
                  </button>
                );
              })}
            </div>
          )}

          {at === "doi" && (
            <div className="cd-chips" role="group" aria-labelledby="cd-q">
              <button type="button" className="chip" data-doi="" aria-pressed={a.doi === ""} onClick={() => answer({ doi: "" })}>Đội nào cũng được ({poolOf(products, { ...a, doi: undefined }).length})</button>
              {clubsIn(products, a).map(([c, k]) => (
                <button key={c.q} type="button" className="chip" data-doi={c.q} aria-pressed={a.doi === c.q} onClick={() => answer({ doi: c.q })}>{c.name} ({k})</button>
              ))}
            </div>
          )}

          {at === "size" && (
            <>
              <p className="cd-hint">{kind === "giay" ? "Chọn theo size giày bạn đang mang. Chỉ hiện size còn hàng." : "Chỉ hiện size còn hàng. Số trong ngoặc là số mẫu còn size đó."}</p>
              <div className="cd-sizes" role="group" aria-label="Size còn hàng">
                {sizesIn(products, a).map(([s, k]) => (
                  <button key={s} type="button" className="cd-sz" data-size={s} aria-pressed={a.size === s} onClick={() => answer({ size: s, cao: undefined, nang: undefined })}>
                    <b>{s}</b> <small>{k} mẫu</small>
                  </button>
                ))}
              </div>
              {kind !== "giay" && (
                <form className="cd-body" onSubmit={byBody} noValidate>
                  <p className="fh"><Icon n="ruler" /><b>Chưa biết size? Nhập chiều cao, cân nặng</b></p>
                  <div className="frow">
                    <label className="fld"><span>Chiều cao (cm)</span><input className="inp" id="cd-cao" type="number" inputMode="numeric" min={60} max={230} placeholder={kind === "nho" ? "vd 120" : "vd 168"} value={cao} onChange={(e) => setCao(e.target.value)} aria-invalid={!!err} aria-describedby={err ? "cd-err" : undefined} /></label>
                    <label className="fld"><span>Cân nặng (kg)</span><input className="inp" id="cd-nang" type="number" inputMode="numeric" min={8} max={200} placeholder={kind === "nho" ? "vd 25" : "vd 62"} value={nang} onChange={(e) => setNang(e.target.value)} aria-invalid={!!err} aria-describedby={err ? "cd-err" : undefined} /></label>
                    <button type="submit" className="btn" id="cd-goi-y">Gợi ý size<Icon n="arrow" /></button>
                  </div>
                  {err && <p className="cd-err" id="cd-err" role="alert">{err}</p>}
                  <p className="small muted">Tra theo bảng size của từng hãng, mang tính tham khảo. Mẫu chưa có bảng size sẽ ghi riêng.</p>
                </form>
              )}
              <button type="button" className="btn ghost cd-skip" data-size="" onClick={() => answer({ size: "", cao: undefined, nang: undefined })}>Chưa rõ size, xem tất cả mẫu</button>
            </>
          )}

          {at === "gia" && (
            <div className="cd-opts prices" role="group" aria-labelledby="cd-q">
              <button type="button" className="cd-opt" data-gia="" aria-pressed={a.gia === ""} onClick={() => answer({ gia: "" })}><b>Giá nào cũng được</b><span>{count(countAt(products, a, ""))}</span></button>
              {PRICE_RANGES.map((r) => ({ r, c: countAt(products, a, r.id) })).filter((x) => x.c > 0).map(({ r, c }) => (
                <button key={r.id} type="button" className="cd-opt" data-gia={r.id} aria-pressed={a.gia === r.id} onClick={() => answer({ gia: r.id })}><b>{r.label}</b><span>{count(c)}</span></button>
              ))}
            </div>
          )}

          {at !== "can" && <button type="button" className="cd-back" id="cd-back" onClick={back}><Icon n="left" />Câu trước</button>}
        </section>
      )}

      {at === "kq" && res && (
        <section className="cd-kq" aria-labelledby="cd-q">
          <h2 id="cd-q" ref={head} tabIndex={-1}>{res.hits.length ? `Có ${res.hits.length} mẫu còn hàng hợp với bạn` : "Chưa có mẫu còn hàng đúng ý bạn"}</h2>
          <ul className="cd-sum" aria-label="Lựa chọn của bạn (bấm để đổi)">
            {steps.map((s) => d[s] && (
              <li key={s}><button type="button" data-sua={s} onClick={() => goto(s)} aria-label={`Đổi: ${d[s]}`}><span>{d[s]}</span><Icon n="edit" /></button></li>
            ))}
          </ul>

          {res.hits.length > 0 ? (
            <>
              <div className="grid" id="grid" ref={grid}>
                {res.hits.slice(0, limit).map((h) => <Card key={h.p.id} p={h.p} preset={h.size ? { c: h.color!, s: h.size } : undefined} note={h.note} />)}
              </div>
              <div className="more" id="more" hidden={res.hits.length <= limit}>
                <button type="button" className="btn ghost" onClick={() => { focusFrom.current = limit; setLimit(limit + PAGE); }}>Xem thêm {Math.min(PAGE, res.hits.length - limit)} mẫu (còn {res.hits.length - limit})</button>
              </div>
            </>
          ) : (
            <div className="cd-empty" id="cd-empty">
              <p>{res.noChart.length ? "Chưa gợi ý được size cho các mẫu còn hàng." : "Không có mẫu còn hàng khớp tất cả lựa chọn."} Thử nới bớt một lựa chọn:</p>
              <div className="cd-fix">
                {a.gia && <button type="button" className="btn ghost sm" data-fix="gia" onClick={() => answer({ gia: "" })}>Xem mọi mức giá</button>}
                {(a.size || a.cao) && <button type="button" className="btn ghost sm" data-fix="size" onClick={() => answer({ size: "", cao: undefined, nang: undefined })}>Bỏ chọn size</button>}
                {a.doi && <button type="button" className="btn ghost sm" data-fix="doi" onClick={() => answer({ doi: "" })}>Xem áo mọi đội</button>}
              </div>
            </div>
          )}

          {res.noChart.length > 0 && (
            <div className="cd-nochart" id="cd-nochart">
              <p><b>{res.noChart.length} mẫu chưa gợi ý được size</b> (hãng chưa có bảng size, hoặc số đo nằm ngoài bảng). Bạn có thể <button type="button" className="lnk" onClick={() => goto("size")}>chọn size bạn hay mặc</button> hoặc nhắn shop để được tư vấn.</p>
              {!showNo
                ? <button type="button" className="btn ghost sm" id="cd-xem-no" onClick={() => setShowNo(true)}>Xem {res.noChart.length} mẫu này</button>
                : <div className="grid">{res.noChart.map((p) => <Card key={p.id} p={p} />)}</div>}
            </div>
          )}

          <div className="cd-ask">
            <p><b>Chưa ưng mẫu nào?</b> Nhắn shop, câu hỏi đã viết sẵn theo lựa chọn của bạn.</p>
            <AskShop question={() => askText(a, res.hits.length, location.href)} />
          </div>
          <div className="cd-again">
            <button type="button" className="cd-back" id="cd-back" onClick={back}><Icon n="left" />Câu trước</button>
            <button type="button" className="btn ghost sm" id="cd-lai" onClick={restart}>Chọn lại từ đầu</button>
          </div>
        </section>
      )}
    </div>
  );
}
