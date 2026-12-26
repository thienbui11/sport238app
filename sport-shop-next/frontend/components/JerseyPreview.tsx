"use client";
/* T1 (chủ shop duyệt 05/12/2026): xem trước áo đội in tên + số ngay trên web – HÌNH MINH HỌA để khách hình dung.
   Màu áo lấy theo tên màu của mẫu (hexesIn). Kiểu chữ, màu chữ, vị trí logo là lựa chọn của khách, ghi vào tin nhắn; shop xác nhận khi chốt đơn. */
import { useId } from "react";

export const FONTS = [
  { id: "dam", label: "Chữ đậm", family: "'Arial Black','Segoe UI Black',Impact,system-ui,sans-serif", weight: 900, outline: false },
  { id: "vien", label: "Chữ viền", family: "'Arial Black','Segoe UI Black',Impact,system-ui,sans-serif", weight: 900, outline: true },
  { id: "co-dien", label: "Chữ cổ điển", family: "Georgia,'Times New Roman',serif", weight: 700, outline: false },
] as const;
export const INK = [
  { id: "trang", label: "Trắng", hex: "#ffffff" },
  { id: "den", label: "Đen", hex: "#151515" },
  { id: "do", label: "Đỏ", hex: "#c8102e" },
  { id: "vang", label: "Vàng", hex: "#f5c400" },
  { id: "navy", label: "Xanh navy", hex: "#1b2a59" },
] as const;
export const LOGO = [
  { id: "trai", label: "Ngực trái" },
  { id: "phai", label: "Ngực phải" },
  { id: "giua", label: "Giữa ngực" },
] as const;
export type FontId = (typeof FONTS)[number]["id"];
export type InkId = (typeof INK)[number]["id"];
export type LogoId = (typeof LOGO)[number]["id"];

const lum = (hex: string) => {
  const c = hex.replace("#", "").match(/../g)!.map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
/** Độ tương phản giữa hai màu (1–21) */
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** Màu chữ dễ đọc nhất trên màu áo */
export const bestInk = (body: string): InkId => INK.reduce((b, i) => (contrast(i.hex, body) > contrast(INK.find((x) => x.id === b)!.hex, body) ? i.id : b), "trang" as InkId);

type Props = { body: string; trim: string; name: string; num: string; font: FontId; ink: InkId; logo: LogoId | ""; side: "sau" | "truoc" };

/** Áo đấu nhìn thẳng (viewBox 240×260): thân + tay + cổ, viền tay/cổ màu phụ */
export default function JerseyPreview({ body, trim, name, num, font, ink, logo, side }: Props) {
  const f = FONTS.find((x) => x.id === font)!, c = INK.find((x) => x.id === ink)!.hex;
  const edge = contrast(c, "#ffffff") > contrast(c, "#151515") ? "#ffffff" : "#151515";
  const uid = useId().replace(/:/g, "");
  const nm = (name || "TÊN CẦU THỦ").toUpperCase(), n = num || "10";
  const txt = (x: number, y: number, size: number, s: string, extra: object = {}) => (
    <text x={x} y={y} textAnchor="middle" fontFamily={f.family} fontWeight={f.weight} fontSize={size} fill={f.outline ? "none" : c}
      stroke={f.outline ? c : edge} strokeWidth={f.outline ? Math.max(2, size / 14) : size / 60} paintOrder="stroke" {...extra}>{s}</text>
  );
  const lx = logo === "trai" ? 150 : logo === "phai" ? 90 : 120;   // nhìn thẳng mặt trước: ngực trái của người mặc nằm bên phải hình
  return (
    <svg viewBox="0 0 240 260" role="img" aria-label={`Xem trước áo ${side === "sau" ? "mặt sau" : "mặt trước"}: ${nm}, số ${n}`} className="jp">
      <defs><clipPath id={`b${uid}`}><path d="M70 22 30 40 6 92l30 14 14-20v158h140V86l14 20 30-14-24-52-40-18c-6 16-22 26-50 26S76 38 70 22z" /></clipPath></defs>
      <path d="M70 22 30 40 6 92l30 14 14-20v158h140V86l14 20 30-14-24-52-40-18c-6 16-22 26-50 26S76 38 70 22z" fill={body} stroke="rgba(0,0,0,.35)" strokeWidth="2" />
      <g clipPath={`url(#b${uid})`} fill="none" stroke={trim} strokeWidth="7">
        <path d="M8 90 34 103M232 90 206 103" />
        <path d={side === "sau" ? "M74 22c8 12 24 18 46 18s38-6 46-18" : "M72 22c6 16 22 28 48 28s42-12 48-28"} />
      </g>
      {side === "sau" ? (
        <>
          {txt(120, 86, nm.length > 11 ? 15 : 19, nm, { textLength: nm.length > 8 ? 120 : undefined, lengthAdjust: "spacingAndGlyphs" })}
          {txt(120, 188, n.length > 1 ? 88 : 96, n)}
        </>
      ) : (
        <>
          {logo && <g aria-hidden="true"><circle cx={lx} cy={logo === "giua" ? 92 : 82} r={logo === "giua" ? 22 : 15} fill="rgba(255,255,255,.85)" stroke="rgba(0,0,0,.35)" strokeDasharray="3 3" />
            <text x={lx} y={(logo === "giua" ? 92 : 82) + 4} textAnchor="middle" fontSize={logo === "giua" ? 11 : 8} fontFamily="system-ui,sans-serif" fontWeight={700} fill="#333">LOGO</text></g>}
          {txt(logo === "phai" ? 150 : 90, logo === "giua" ? 168 : 110, 30, n)}
        </>
      )}
    </svg>
  );
}
