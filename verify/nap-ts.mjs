// Cho phép chạy thẳng các tệp TypeScript thuần của sport-shop-next/frontend/lib bằng Node (≥ 22.18), không cần build.
import { registerHooks } from "node:module";
registerHooks({
  resolve(s, c, next) { return /^\.\.?\//.test(s) && !/\.\w+$/.test(s) ? next(s + ".ts", c) : next(s, c); },
  load(u, c, next) { return u.endsWith(".json") ? next(u, { ...c, importAttributes: { type: "json" } }) : next(u, c); },
});
/** Số ngẫu nhiên lặp lại được (mulberry32) */
export const xucXac = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Chạy từng quy tắc, in kết quả, thoát 1 nếu có quy tắc sai */
export function ket(ten, so, loi) {
  for (const [k, v] of Object.entries(so)) console.log(`${loi[k] ? "FAIL" : "ok  "} ${k}: ${v} lần thử${loi[k] ? " – ví dụ sai: " + loi[k] : ""}`);
  const n = Object.keys(loi).length; console.log(`${ten}: SAMPLED, ${n ? n + " quy tắc SAI" : "mọi quy tắc đúng"}`); process.exit(n ? 1 : 0);
}
