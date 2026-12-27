// Quy tắc của con lắc áo treo (lib/lac.ts): không văng quá giới hạn, ngừng đẩy thì dừng hẳn trong 4 giây, số lạ không làm hỏng.
import { ket, xucXac } from "./nap-ts.mjs";
const { buoc, day, DUNG, dungYen, GOC_MAX } = await import("../sport-shop-next/frontend/lib/lac.ts");
const r = xucXac(238), so = {}, loi = {};
const xet = (k, dung, vd) => { so[k] = (so[k] ?? 0) + 1; if (!dung && !loi[k]) loi[k] = JSON.stringify(vd()); };
const huu = (l) => Number.isFinite(l.goc) && Number.isFinite(l.toc);
for (let lan = 0; lan < 1500; lan++) {
  let l = DUNG; const nhip = [1 / 240, 1 / 120, 1 / 60, 1 / 30, 0.05, 0.1][lan % 6];
  for (let k = 0; k < 40; k++) {                                         // khách kéo giá lung tung
    const v = r() < 0.04 ? [NaN, Infinity, -Infinity][k % 3] : (r() - 0.5) * 900, cu = l;
    l = day(l, v);
    xet("đẩy: góc chưa đổi", l.goc === cu.goc, () => ({ cu, v, l }));
    if (Number.isFinite(v)) xet("đẩy xong tốc độ không quá 180", Math.abs(l.toc) <= 180, () => ({ cu, v, l }));
    if (!Number.isFinite(v)) xet("đẩy bằng số lạ: giữ nguyên", l === cu, () => ({ cu, v: String(v), l }));
    else if (Math.abs(cu.toc + v) <= 180) xet("đẩy nhẹ: tốc độ cộng đúng lực", Math.abs(l.toc - cu.toc - v) < 1e-9, () => ({ cu, v, l }));
    for (let j = 0; j < 1 + r() * 6; j++) { l = buoc(l, nhip); xet("góc luôn trong giới hạn", huu(l) && Math.abs(l.goc) <= GOC_MAX, () => l); if (Math.abs(l.goc) === GOC_MAX) xet("chạm giới hạn thì không cố đi tiếp ra ngoài", l.toc * l.goc <= 0, () => l); }
  }
  xet("máy khựng lâu: chỉ tính như 0,1 giây", JSON.stringify(buoc(l, 5)) === JSON.stringify(buoc(l, 0.1)), () => l);
  xet("thời gian đứng hoặc lùi: giữ nguyên", buoc(l, 0) === l && buoc(l, -1) === l && buoc(l, NaN) === l, () => l);
  let t = 0; const dau = l, chua = !dungYen(l);
  while (!(l.goc === 0 && l.toc === 0) && t < 10) { l = buoc(l, nhip); t += nhip; }
  xet("ngừng đẩy: về đúng 0 trong 4 giây", t <= 4, () => ({ dau, nhip, t }));
  if (chua && Math.abs(dau.toc) > 60) xet("đang lắc mạnh thì không dừng đột ngột (> 0,8 giây)", t > 0.8, () => ({ dau, nhip, t }));
}
{ // áo phải lắc QUA LẠI (đổi chiều ít nhất 3 lần), không phải trượt về
  for (const v of [40, 80, 120, 180, -90]) { let l = day(DUNG, v), doi = 0, d = Math.sign(v), cao = 0; for (let i = 0; i < 600; i++) { l = buoc(l, 1 / 120); cao = Math.max(cao, Math.abs(l.goc)); if (l.goc && Math.sign(l.goc) !== d) { doi++; d = Math.sign(l.goc); } }
    xet("lắc qua lại ít nhất 3 lần", doi >= 3, () => ({ v, doi })); xet("đẩy mạnh hơn 40 thì thấy được (góc ≥ 3°)", cao >= 3, () => ({ v, cao })); }
}
ket("con lắc", so, loi);
