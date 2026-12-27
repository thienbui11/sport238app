/* Vật lý "áo treo móc đung đưa": con lắc tắt dần. Hàm thuần (không đụng trình duyệt) để kiểm thử được.
   Đẩy giá treo → áo văng ngược chiều rồi lắc nhẹ và DỪNG HẲN (không lặp mãi, không tốn pin). */
export type Lac = { goc: number; toc: number };                 // góc (độ), tốc độ góc (độ/giây)
export const GOC_MAX = 16;                                      // không văng quá góc này
const CUNG = 62, CAN = 3.4;                                     // độ "kéo về" và độ tắt dần
const NGHI_GOC = 0.06, NGHI_TOC = 0.6;                          // nhỏ hơn mức này coi như đã đứng yên
export const DUNG: Lac = { goc: 0, toc: 0 };

const kep = (x: number, m: number) => Math.max(-m, Math.min(m, x));

/** Đẩy một cái: v = tốc độ góc cộng thêm. Giá trị lạ (NaN, vô cực) bị bỏ qua. */
export function day(l: Lac, v: number): Lac {
  return Number.isFinite(v) ? { goc: l.goc, toc: kep(l.toc + v, 180) } : l;
}
/** Tính trạng thái sau dt giây. dt quá lớn (máy vừa ngủ dậy) thì chia nhỏ, tối đa 0,1 giây một lần gọi. */
export function buoc(l: Lac, dt: number): Lac {
  if (!(dt > 0)) return l;
  let { goc, toc } = l;
  let con = Math.min(dt, 0.1);
  while (con > 0) {
    const h = Math.min(con, 1 / 120);
    toc += (-CUNG * goc - CAN * toc) * h;
    goc += toc * h;
    if (Math.abs(goc) >= GOC_MAX) { goc = kep(goc, GOC_MAX); if (toc * goc > 0) toc = 0; }
    con -= h;
  }
  return dungYen({ goc, toc }) ? DUNG : { goc, toc };
}
export const dungYen = (l: Lac) => Math.abs(l.goc) < NGHI_GOC && Math.abs(l.toc) < NGHI_TOC;
