/* Chọn hình minh họa cho sản phẩm CHƯA có ảnh thật: theo danh mục, riêng phụ kiện, cờ cúp và cầu lông theo tên
   (bóng ra quả bóng, băng đội trưởng ra băng tay…). Không nhận ra thì dùng hình túi. */
import { hexesIn, type CatIconName } from "./shop";

export type ArtKind = CatIconName | "bib" | "brief" | "medal" | "pennant" | "ball" | "glove" | "sleeve" | "wristband" | "armband" | "spray" | "cards" | "bands" | "laces" | "sack" | "insole" | "tape" | "treo";

const plain = (s: string) => (s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const BY_CAT: Record<string, ArtKind> = {
  "Quần áo CLB/Đội tuyển": "jersey", "Quần áo không logo": "tee", "Quần áo trẻ em": "kids", "Giày bóng đá": "boot", "Giày thể thao": "sneaker",
  "Cờ, Cúp, Huy Chương": "trophy", "Phụ kiện thể thao": "bag", "Vớ/tất ống đồng": "sock", "Cầu lông": "shuttle",
};
/** Thứ tự quan trọng: "Huy chương Quả Bóng" là huy chương, "Găng tay chống nắng" là ống tay */
const BY_NAME: [RegExp, ArtKind][] = [
  [/huy chuong/, "medal"], [/\bcup\b/, "trophy"], [/\bco luu niem\b|\bco\b.*\bdoi\b/, "pennant"],
  [/gang tay.*nang|ong tay/, "sleeve"], [/gang/, "glove"], [/bang (co tay|tran)/, "wristband"], [/bang doi truong/, "armband"],
  [/\bxit\b|spray/, "spray"], [/the trong tai|the phat/, "cards"], [/khang luc/, "bands"], [/day giay/, "laces"], [/tui rut/, "sack"], [/tui|ba ?lo/, "bag"],
  [/lot giay/, "insole"], [/\bkeo\b|bang dan/, "tape"], [/\bbib\b/, "bib"], [/quan lot/, "brief"], [/\bao\b/, "tee"], [/\bvo\b|\btat\b/, "sock"],
  [/bong da|\bbanh\b|qua bong/, "ball"],
];
const NAMED = ["Phụ kiện thể thao", "Cờ, Cúp, Huy Chương", "Cầu lông"];
export function artKind(name: string, cat: string): ArtKind {
  if (NAMED.includes(cat)) { const n = plain(name); for (const [re, k] of BY_NAME) if (re.test(n)) return k; }
  return BY_CAT[cat] ?? "bag";
}
/** Hình minh họa của một sản phẩm theo màu đang chọn: loại hình + màu chính, màu phụ (nếu tên màu nhận ra được) */
export function veCua(name: string, cat: string, color: string): { k: ArtKind; c1?: string; c2?: string } {
  const a = hexesIn(color), hx = a.length ? a : hexesIn(name);
  return { k: artKind(name, cat), c1: hx[0], c2: hx[1] };
}
