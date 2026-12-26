/* Ghép ảnh các món trong đơn thành MỘT hình PNG để khách dán thẳng (Ctrl+V) vào khung chat Zalo, Messenger trên máy tính.
   Bộ nhớ sao chép của trình duyệt chỉ nhận PNG và chỉ một hình mỗi lần (chủ shop yêu cầu 25/12/2026: dán hình, không dán link).
   Hình phải ghi đủ mọi món kèm giá: có khung chat dán ra hình mà bỏ chữ, khi đó hình chính là cả đơn. */
/** Một món trong hình: `phu` là các dòng "size, màu, số lượng, giá" (cùng ảnh khác size thì nhiều dòng); chưa có ảnh thì `src` trống */
export type MonHinh = { src?: string; ten: string; phu: string[] };

const doc = async (src: string) => {
  // Ảnh ở trang khác không cho đọc (CORS) thì bỏ qua; ảnh trên web của shop luôn đọc được
  try { const r = await fetch(src); return r.ok ? await createImageBitmap(await r.blob()) : null; } catch { return null; }
};

/** Chữ vừa khung: tối đa `dong` dòng, dài hơn thì cắt bằng dấu … */
function xuongDong(c: CanvasRenderingContext2D, t: string, rong: number, dong: number) {
  const ra: string[] = [];
  let d = "";
  for (const tu of t.split(/\s+/)) {
    if (d && c.measureText(`${d} ${tu}`).width > rong) { ra.push(d); d = tu; } else d = d ? `${d} ${tu}` : tu;
  }
  ra.push(d);
  const kq = ra.slice(0, dong);
  let cuoi = kq[kq.length - 1] + (ra.length > dong ? "…" : "");
  while (cuoi.length > 2 && c.measureText(cuoi).width > rong) cuoi = cuoi.replace(/.…?$/u, "") + "…";
  kq[kq.length - 1] = cuoi;
  return kq;
}

/** Trả về hình và số dòng trong đơn có ảnh (cùng ảnh khác size tính riêng). Món không có ảnh ghi bằng chữ bên dưới; không đọc được ảnh nào thì báo lỗi */
export async function hinhDon(mon: MonHinh[], luuY = ""): Promise<{ blob: Blob; so: number }> {
  const anh = await Promise.all(mon.map((m) => (m.src ? doc(m.src) : null)));
  const o = mon.flatMap((m, i) => (anh[i] ? [{ ...m, anh: anh[i] }] : []));
  if (!o.length) throw new Error("không đọc được ảnh nào");
  const cot = o.length === 1 ? 1 : o.length <= 4 ? 2 : 3, rong = cot === 1 ? 800 : 460, le = 24, co = 26, cao1 = 36;
  const cv = document.createElement("canvas"), c = cv.getContext("2d")!;
  const phong = getComputedStyle(document.body).fontFamily, dam = `700 ${co}px ${phong}`, thuong = `400 ${co - 3}px ${phong}`;
  const the = o.map((m) => {
    c.font = dam; const ten = xuongDong(c, m.ten, rong, 6);
    c.font = thuong; const phu = m.phu.flatMap((x) => xuongDong(c, x, rong, 6));
    return { ...m, ten, phu, cao: Math.min(rong * 1.4, (m.anh.height * rong) / m.anh.width) };
  });
  // Mỗi hàng cao theo ảnh cao nhất và phần chữ dài nhất trong hàng
  const hang = Array.from({ length: Math.ceil(the.length / cot) }, (_, i) => {
    const h = the.slice(i * cot, i * cot + cot);
    return { h, anh: Math.max(...h.map((x) => x.cao)), chu: Math.max(...h.map((x) => (x.ten.length + x.phu.length) * cao1)) + 12 };
  });
  cv.width = cot * rong + (cot + 1) * le;
  // Dưới cùng: món không có ảnh và lưu ý vượt tồn, ghi bằng chữ
  c.font = thuong;
  const chuoi = mon.flatMap((m, i) => (anh[i] ? [] : m.phu.map((x) => `+ ${m.ten}${/^x\d/.test(x) ? " " : " – "}${x}`))).concat(luuY || []).flatMap((x) => xuongDong(c, x, cv.width - 2 * le, 6));
  cv.height = hang.reduce((a, h) => a + h.anh + h.chu + le, le) + (chuoi.length ? chuoi.length * cao1 + le : 0);
  c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height); c.textBaseline = "top";
  let y = le;
  for (const { h, anh: ca, chu } of hang) {
    h.forEach((m, i) => {
      const x = le + i * (rong + le), tl = Math.min(rong / m.anh.width, ca / m.anh.height), w = m.anh.width * tl, hh = m.anh.height * tl;
      c.drawImage(m.anh, x + (rong - w) / 2, y, w, hh);
      let ty = y + ca + 12;
      c.fillStyle = "#1b1c20"; c.font = dam; for (const d of m.ten) { c.fillText(d, x, ty); ty += cao1; }
      c.fillStyle = "#4a4d55"; c.font = thuong; for (const d of m.phu) { c.fillText(d, x, ty); ty += cao1; }
    });
    y += ca + chu + le;
  }
  c.fillStyle = "#1b1c20"; c.font = thuong;
  for (const d of chuoi) { c.fillText(d, le, y); y += cao1; }
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/png"));
  if (!blob) throw new Error("không tạo được hình");
  return { blob, so: o.reduce((a, m) => a + m.phu.length, 0) };
}
