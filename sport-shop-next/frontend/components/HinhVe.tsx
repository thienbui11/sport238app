import type { CSSProperties } from "react";
import type { ArtKind } from "@/lib/art";
import { Art, artPair } from "./Icons";

/** Độ rực của màu (0 = xám/đen/trắng) */
const ruc = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
/** Màu nhuộm nền: lấy màu rực của sản phẩm; áo đen, trắng, xám thì để nền trung tính (nhuộm đen chỉ làm ô xỉn đi) */
const nhuom = (a: string, b: string) => (ruc(a) > 45 ? a : ruc(b) > 45 ? `color-mix(in oklab,${b} 45%,var(--ph-bg))` : "var(--ph-bg)");

/** Ô hình minh họa (khi chưa có ảnh thật): hình theo loại hàng, nền nhuộm nhạt theo màu sản phẩm. Không có chữ bên trong. */
export function HinhVe({ k, c1, c2 }: { k: ArtKind; c1?: string; c2?: string }) {
  return <i className="ph" style={{ "--t": nhuom(...artPair(k, c1, c2)) } as CSSProperties}><Art kind={k} c1={c1} c2={c2} /></i>;
}
