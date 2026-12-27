/* Chuyển động trả lời thao tác của khách (Web Animations API, không thư viện).
   Quy tắc: ngắn (≤ 0,6 giây), chạy một lần, không chặn bấm, tắt hết khi máy bật "giảm chuyển động". */
export const giamChuyenDong = () => typeof window === "undefined" || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || typeof Element.prototype.animate !== "function";
const MUOT = "cubic-bezier(.2,.7,.2,1)";
const hien = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight; };

/** Nảy nhẹ một cái (tim, số trên giỏ) */
export function nay(e: Element | null | undefined, manh = 1.28) {
  if (!e || giamChuyenDong()) return;
  e.animate([{ transform: "scale(1)" }, { transform: `scale(${manh})`, offset: 0.4 }, { transform: "scale(1)" }], { duration: 320, easing: MUOT });
}

/** Thêm vào giỏ: hình sản phẩm bay một vòng cung vào nút giỏ đang thấy trên màn hình, rồi nút giỏ nảy lên */
export function bayVaoGio(khung: Element | null | undefined) {
  if (giamChuyenDong()) return;
  const dich = ["[data-gio]", "#bc", "#cb"].flatMap((s) => [...document.querySelectorAll(s)]).find(hien);
  const hinh = khung?.querySelector("img, svg.art");
  if (!dich) return;
  if (!hinh || !hien(hinh)) return nay(dich.querySelector(".i"));
  const a = hinh.getBoundingClientRect(), g = (dich.querySelector(".i") ?? dich).getBoundingClientRect();
  const canh = Math.min(a.width, a.height, 220), x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
  // lớp ngoài đi ngang đều, lớp trong đi dọc nhanh dần: ghép lại thành đường cong như ném vào giỏ
  const ngoai = document.createElement("div"), trong = document.createElement("div"), ban = hinh.cloneNode(true) as HTMLElement;
  ngoai.className = "bay"; ngoai.setAttribute("aria-hidden", "true");
  ngoai.style.cssText = `left:${x0 - canh / 2}px;top:${y0 - canh / 2}px;width:${canh}px;height:${canh}px`;
  ban.removeAttribute("id"); ban.removeAttribute("loading");
  trong.append(ban); ngoai.append(trong); document.body.append(ngoai);
  const dx = g.left + g.width / 2 - x0, dy = g.top + g.height / 2 - y0, t = 560;
  const nhac = Math.min(90, Math.max(30, Math.abs(dy) * 0.18)) * (dy < 0 ? 0 : -1);
  ngoai.animate([{ transform: "none" }, { transform: `translateX(${dx}px)` }], { duration: t, easing: "cubic-bezier(.4,.1,.7,1)", fill: "forwards" });
  const bay = trong.animate([
    { transform: "translateY(0) scale(1)", opacity: 1, easing: "cubic-bezier(.3,0,.6,1)" },
    { transform: `translateY(${nhac}px) scale(.72) rotate(${dx < 0 ? -8 : 8}deg)`, opacity: 1, offset: 0.35, easing: "cubic-bezier(.5,0,.9,.7)" },
    { transform: `translateY(${dy}px) scale(.1) rotate(${dx < 0 ? -30 : 30}deg)`, opacity: 0.6 },
  ], { duration: t, fill: "forwards" });
  const xong = () => { ngoai.remove(); nay(dich.querySelector(".i")); };
  bay.finished.then(xong, xong);
}

/** Ghi lại chỗ đứng của các thẻ trước khi lọc/sắp xếp */
export function ghiCho(luoi: Element | null): Map<string, DOMRect> | null {
  if (!luoi || giamChuyenDong()) return null;
  return new Map([...luoi.querySelectorAll<HTMLElement>(":scope > [data-pid]")].map((e) => [e.dataset.pid!, e.getBoundingClientRect()]));
}
/** Sau khi lọc/sắp xếp: thẻ còn lại trượt từ chỗ cũ sang chỗ mới, thẻ mới hiện dần. Chỉ các thẻ đang thấy. */
export function luotToi(luoi: Element | null, cu: Map<string, DOMRect> | null) {
  if (!luoi || !cu) return;
  const cao = window.innerHeight;
  for (const e of luoi.querySelectorAll<HTMLElement>(":scope > [data-pid]")) {
    const r = e.getBoundingClientRect();
    if (r.top > cao + 100) break;
    if (r.bottom < -100) continue;
    const o = cu.get(e.dataset.pid!), dx = o ? o.left - r.left : 0, dy = o ? o.top - r.top : 0;
    if (o && Math.abs(dy) < cao * 1.2) { if (dx || dy) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 340, easing: MUOT }); }
    else e.animate([{ opacity: 0, transform: "scale(.95)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: MUOT });
  }
}
