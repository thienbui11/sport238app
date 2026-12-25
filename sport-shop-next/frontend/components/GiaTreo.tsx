"use client";
/* Giá treo áo ở đầu trang chủ. Kéo/vuốt/bấm mũi tên thì cả giá trượt, áo văng ngược chiều rồi lắc nhẹ và dừng hẳn;
   áo đứng giữa hiện mác ghi tên, giá, size còn. Lướt chuột qua áo nào áo đó đung đưa.
   - Không có JavaScript hoặc máy bật "giảm chuyển động": giá áo vẫn hiện đủ, đứng yên, bấm được.
   - Bàn phím: Tab qua từng áo (áo được chọn tự ra giữa), Enter để mở.
   - Vòng vẽ (requestAnimationFrame) chỉ chạy khi có gì đang động, tự dừng. */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { giamChuyenDong } from "@/lib/chuyen-dong";
import { buoc, day, DUNG, dungYen, type Lac } from "@/lib/lac";
import { tuChon } from "@/lib/mau";
import type { AoTreo } from "@/lib/treo";
import { Gia } from "./Gia";
import { Art, Icon } from "./Icons";
import { useShop } from "./Providers";

const PHONG = 1.17;                                                    // áo đứng giữa to hơn (khớp .gt-ao[data-giua] trong CSS)
const heSo = (i: number) => 0.85 + ((i * 7) % 5) * 0.075;              // mỗi áo lắc hơi khác nhau, không đều tăm tắp

export default function GiaTreo({ items }: { items: AoTreo[] }) {
  const giua0 = Math.floor((items.length - 1) / 2);
  const { picks, setPick } = useShop();
  const [i, setI] = useState(giua0);
  const thanh = useRef<HTMLUListElement>(null);
  const mac = useRef<HTMLDivElement>(null);
  const m = useRef({ x: 0, v: 0, dich: giua0, keo: false, daKeo: false, px: 0, x0: 0, bd: 0, t: 0, vt: 0, lac: items.map(() => DUNG) as Lac[], raf: 0, truoc: 0 });

  const buocAo = () => { const a = thanh.current?.children; return a && a.length > 1 ? (a[1] as HTMLElement).offsetLeft - (a[0] as HTMLElement).offsetLeft : 1; };
  /** Vẽ một lần theo trạng thái hiện tại */
  const ve = useCallback(() => {
    const s = m.current, ul = thanh.current;
    if (!ul) return;
    const w = buocAo();
    ul.style.transform = `translate3d(${s.x}px,0,0)`;
    let gan = 0, gd = Infinity;
    [...ul.children].forEach((li, k) => {
      const d = Math.abs((k - giua0) * w + s.x) / w, ao = li.firstElementChild as HTMLElement;
      if (d < gd) { gd = d; gan = k; }
      ao.style.transform = `rotate(${s.lac[k].goc.toFixed(2)}deg) scale(${(1 + (PHONG - 1) * Math.max(0, 1 - d)).toFixed(3)})`;
      (li as HTMLElement).style.zIndex = String(20 - Math.round(d * 2));
    });
    if (mac.current) mac.current.style.transform = `rotate(${(s.lac[gan].goc * 0.7).toFixed(2)}deg)`;
    setI(gan);
  }, [giua0]);

  const chay = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.truoc = performance.now();
    const khung = (t: number) => {
      // khung đầu tiên có thể mang mốc giờ sớm hơn lúc bấm (thời gian âm): luôn tính ít nhất 1/240 giây
      const dt = Math.max(1 / 240, Math.min(0.05, (t - s.truoc) / 1000)), v0 = s.v;
      let toiNoi = true;
      s.truoc = t;
      if (!s.keo) {
        const xt = (giua0 - s.dich) * buocAo();
        for (let con = dt; con > 0; con -= 1 / 120) { const h = Math.min(con, 1 / 120); s.v += (-150 * (s.x - xt) - 22 * s.v) * h; s.x += s.v * h; }
        if (Math.abs(s.x - xt) < 0.3 && Math.abs(s.v) < 4) { s.x = xt; s.v = 0; } else toiNoi = false;
      } else { s.v = s.vt; s.vt *= 0.8; }
      const dv = s.v - v0;                                             // giá tăng tốc bên này thì áo văng bên kia
      s.lac = s.lac.map((l, k) => buoc(Math.abs(dv) > 1 ? day(l, dv * 0.11 * heSo(k)) : l, dt));
      ve();
      s.raf = s.keo || !toiNoi || s.lac.some((l) => !dungYen(l)) ? requestAnimationFrame(khung) : 0;
    };
    s.raf = requestAnimationFrame(khung);
  }, [giua0, ve]);

  const toi = useCallback((k: number) => {
    const s = m.current;
    s.dich = Math.max(0, Math.min(items.length - 1, k));
    if (giamChuyenDong()) { s.x = (giua0 - s.dich) * buocAo(); s.v = 0; ve(); } else chay();
  }, [items.length, giua0, chay, ve]);

  // Vào trang: như có người vừa lướt tay qua giá áo – từng áo lắc nhẹ một lần, chỗ đứng không đổi
  useEffect(() => {
    const s = m.current, hen: ReturnType<typeof setTimeout>[] = [];
    if (!giamChuyenDong()) items.forEach((_, k) => hen.push(setTimeout(() => { s.lac[k] = day(s.lac[k], 78 * heSo(k)); chay(); }, 250 + k * 70)));
    const doi = () => { s.x = (giua0 - s.dich) * buocAo(); s.v = 0; ve(); };
    window.addEventListener("resize", doi);
    return () => { hen.forEach(clearTimeout); window.removeEventListener("resize", doi); cancelAnimationFrame(s.raf); s.raf = 0; };
  }, [items, giua0, chay, ve]);

  const xuong = (e: PointerEvent) => {
    if (e.button || !e.isPrimary || (e.target as Element).closest(".gt-nut")) return;
    Object.assign(m.current, { bd: 1, daKeo: false, px: e.clientX, x0: m.current.x, t: e.timeStamp, vt: 0 });
  };
  const keo = (e: PointerEvent) => {
    const s = m.current;
    if (!s.bd) return;
    const dx = e.clientX - s.px;
    if (!s.keo) {
      if (Math.abs(dx) < 7) return;
      s.keo = s.daKeo = true; s.px = e.clientX; s.x0 = s.x; s.t = e.timeStamp;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      if (!giamChuyenDong()) chay();
      return;
    }
    const w = buocAo(), max = giua0 * w, min = (giua0 - items.length + 1) * w;
    let x = s.x0 + dx;
    if (x > max) x = max + (x - max) * 0.35; else if (x < min) x = min + (x - min) * 0.35;      // hết áo: kéo nặng tay dần
    const dt = Math.max(1, e.timeStamp - s.t) / 1000;
    s.vt = 0.6 * s.vt + 0.4 * ((x - s.x) / dt);
    s.x = x; s.t = e.timeStamp;
    if (giamChuyenDong()) ve();
  };
  const tha = () => {
    const s = m.current;
    s.bd = 0;
    if (!s.keo) return;
    s.keo = false; s.v = Math.max(-2600, Math.min(2600, s.vt));
    toi(Math.round(giua0 - (s.x + s.v * 0.16) / buocAo()));
  };
  // Áo đang ở bên cạnh: bấm chuột/chạm thì đưa ra giữa trước, bấm lần nữa mới mở trang sản phẩm
  // Mở trang chi tiết thì mang theo đúng màu áo đang treo (mẫu nhiều màu)
  const mo = (x: AoTreo) => setPick(x.id, tuChon({ c: x.c, s: null }, picks[x.id], "gia"));
  const bam = (e: MouseEvent, k: number) => { if (m.current.daKeo || (e.detail > 0 && k !== i)) { e.preventDefault(); if (!m.current.daKeo) toi(k); } else mo(items[k]); };
  const phim = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    (thanh.current?.children[Math.max(0, Math.min(items.length - 1, i + d))]?.querySelector("a") as HTMLElement | null)?.focus();
  };
  if (!items.length) return null;
  const a = items[i];
  return (
    <div className="gt" role="group" aria-label="Áo đang treo tại shop, còn hàng" onPointerDown={xuong} onPointerMove={keo} onPointerUp={tha} onPointerCancel={tha} onDragStart={(e) => e.preventDefault()}>
      <div className="gt-khung" onKeyDown={phim}>
        <span className="gt-thanh" aria-hidden="true" />
        <ul ref={thanh}>
          {items.map((x, k) => (
            <li key={x.id} style={{ zIndex: 20 - Math.abs(k - giua0) * 2 }}>
              <Link className="gt-ao" data-ao={x.id} data-giua={k === i} href={`/san-pham/${encodeURIComponent(x.id)}`} draggable={false}
                aria-label={`${x.name}${x.color ? `, màu ${x.color}` : ""}, ${x.price}, còn size ${x.sizes.join(", ")}`}
                onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) toi(k); }} onClick={(e) => bam(e, k)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse" && !m.current.keo && !giamChuyenDong()) { m.current.lac[k] = day(m.current.lac[k], Math.max(-70, Math.min(70, e.movementX * 9 || 30))); chay(); } }}>
                <Art kind="treo" c1={x.c1} c2={x.c2} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {/* Mác áo: cùng nội dung với nhãn của từng áo nên trình đọc màn hình bỏ qua */}
      <div className="gt-duoi" aria-hidden="true">
        <button type="button" className="gt-nut" data-gt="-1" tabIndex={-1} disabled={i === 0} onClick={() => toi(m.current.dich - 1)}><Icon n="left" /></button>
        <div className="gt-mac" ref={mac}>
          <Link href={`/san-pham/${encodeURIComponent(a.id)}`} tabIndex={-1} id="gt-mac" draggable={false} onClick={(e) => { if (m.current.daKeo) e.preventDefault(); else mo(a); }}>
            <b>{a.name.replace(/^quần áo\s+/i, "")}</b>
            <span className="gt-gia"><Gia t={a.price} /></span>
            <span className="gt-sz">{a.color ? `${a.color}, còn` : "Còn"} size {a.sizes.join(", ")}</span>
          </Link>
        </div>
        <button type="button" className="gt-nut" data-gt="1" tabIndex={-1} disabled={i === items.length - 1} onClick={() => toi(m.current.dich + 1)}><Icon n="right" /></button>
      </div>
      <p className="gt-ghi">Hình vẽ theo màu áo thật trong kho. Kéo để xem thêm.</p>
    </div>
  );
}
