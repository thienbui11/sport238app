"use client";
/* Lượt truy cập hôm nay, tuần, tháng, năm ở góc dưới bên phải chân trang (chủ shop yêu cầu 26/12/2026).
   Số do sport-shop-app/tools/cloudflare/_worker.js đếm; web chưa bật đếm hoặc mất mạng thì không hiện gì.
   Một lượt = một lần khách vào web; xem nhiều trang liền nhau vẫn là một lượt, nghỉ quá 30 phút rồi quay lại là lượt mới. */
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const NGHI = 30 * 60e3, KHOA = "luot";
const COT = [["ngay", "Hôm nay"], ["tuan", "Tuần này"], ["thang", "Tháng này"], ["nam", "Năm nay"]] as const;
type So = Record<(typeof COT)[number][0], number> & { tu?: string };

export default function LuotXem() {
  const [so, setSo] = useState<So | null>(null);
  const trang = usePathname(), luc = useRef(0);
  useEffect(() => {
    if (/^(localhost|[\d.]+|\[.*\])$/.test(location.hostname)) return;   // mở thử trên máy shop: không đếm
    const nay = Date.now(), daHoi = luc.current > 0;
    let cu = luc.current;
    try { cu ||= Number(localStorage.getItem(KHOA)) || 0; localStorage.setItem(KHOA, String(nay)); } catch {}
    luc.current = nay;
    const moi = Math.abs(nay - cu) > NGHI;
    if (daHoi && !moi) return;
    fetch("/api/luot", { method: moi ? "POST" : "GET", keepalive: true, priority: "low" })
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => { if (x && COT.every(([k]) => Number.isFinite(x[k]))) setSo(x); })
      .catch(() => {});
  }, [trang]);
  if (!so) return null;
  return (
    <div className="luot" id="luot">
      <p><b id="luotb">Lượt truy cập</b>{/^\d{4}-\d\d-\d\d$/.test(so.tu ?? "") && <>, đếm từ {so.tu!.split("-").reverse().join("/")}</>}</p>
      <dl aria-labelledby="luotb">{COT.map(([k, ten]) => <div key={k}><dt>{ten}</dt><dd>{so[k].toLocaleString("vi-VN")}</dd></div>)}</dl>
    </div>
  );
}
