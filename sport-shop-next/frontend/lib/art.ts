/* Chọn hình minh họa cho sản phẩm CHƯA có ảnh thật: theo danh mục, riêng phụ kiện, cờ cúp và cầu lông theo tên
   (bóng ra quả bóng, băng đội trưởng ra băng tay…). Không nhận ra thì vẽ hộp trơn. */
import { hexesIn, NEED_SIZE, type CatIconName } from "./shop";

export type ArtKind = CatIconName | "bib" | "brief" | "medal" | "pennant" | "ball" | "glove" | "sleeve" | "wristband" | "armband" | "spray" | "cards" | "bands" | "laces" | "sack" | "insole" | "tape" | "shorts" | "pants" | "brace" | "box" | "treo";

const plain = (s: string) => (s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const BY_CAT: Record<string, ArtKind> = {
  "Quần áo CLB/Đội tuyển": "jersey", "Quần áo không logo": "tee", "Quần áo trẻ em": "kids", "Giày bóng đá": "boot", "Giày thể thao": "sneaker",
  "Cờ, Cúp, Huy Chương": "trophy", "Phụ kiện thể thao": "bag", "Vớ/tất ống đồng": "sock", "Cầu lông": "shuttle",
};
/** Thứ tự quan trọng: "Huy chương Quả Bóng" là huy chương, "Găng tay chống nắng" là ống tay */
const BY_NAME: [RegExp, ArtKind][] = [
  [/huy chuong/, "medal"], [/\bcup\b/, "trophy"], [/\bco luu niem\b|\bco\b.*\bdoi\b/, "pennant"],
  [/\bbo (goi|got|khuyu|co chan|bap)/, "brace"], [/gang tay.*nang|ong tay/, "sleeve"], [/gang/, "glove"], [/bang (co tay|tran)/, "wristband"], [/bang doi truong/, "armband"],
  [/\bxit\b|spray/, "spray"], [/the trong tai|the phat/, "cards"], [/khang luc/, "bands"], [/day giay/, "laces"], [/tui rut/, "sack"], [/tui|ba ?lo/, "bag"],
  [/lot giay/, "insole"], [/\bkeo\b|bang dan/, "tape"], [/\bbib\b/, "bib"], [/quan lot/, "brief"], [/\bao\b/, "tee"], [/\bvo\b|\btat\b/, "sock"],
  [/bong da|\bbanh\b|qua bong/, "ball"],
];
const NAMED = ["Phụ kiện thể thao", "Cờ, Cúp, Huy Chương", "Cầu lông"];
const AO = ["Quần áo CLB/Đội tuyển", "Quần áo không logo", "Quần áo trẻ em"];
export function artKind(name: string, cat: string): ArtKind {
  const n = plain(name);
  // "Quần áo …" là cả bộ, vẽ áo; chỉ "quần" thì vẽ quần
  if (AO.includes(cat) && /\bquan (?!ao)/.test(n) && !/\bao\b/.test(n)) return /lot/.test(n) ? "brief" : /dai/.test(n) ? "pants" : "shorts";
  if (NAMED.includes(cat) && n) {
    for (const [re, k] of BY_NAME) if (re.test(n)) return k;
    if (cat === "Phụ kiện thể thao") return "box";                    // không nhận ra món gì: hộp trơn, đừng đoán bừa
  }
  return BY_CAT[cat] ?? "box";
}
/** Danh mục mà màu là thứ khách cần biết (bóng, cúp, bình xịt… thì không) */
const CO_MAU = [...NEED_SIZE, "Vớ/tất ống đồng"];
/** Chữ ghi trên hình thay ảnh: nói rõ đây không phải ảnh chụp; tên không cho biết màu thì nói luôn để khách khỏi tưởng món màu xám */
export const nhanHinh = (name: string, cat: string, color: string) => (CO_MAU.includes(cat) && !veCua(name, cat, color).c1 ? "Chưa rõ màu" : "Hình vẽ");
/** Hình minh họa của một sản phẩm theo màu đang chọn: loại hình + màu chính, màu phụ (nếu tên màu nhận ra được) */
export function veCua(name: string, cat: string, color: string): { k: ArtKind; c1?: string; c2?: string } {
  const a = hexesIn(color), hx = a.length ? a : hexesIn(name);
  // món gộp nhiều loại ("Phụ kiện Iwin": bó gối, bó gót…): loại đang chọn cho biết hình
  return { k: artKind(cat === "Phụ kiện thể thao" && color !== "Mặc định" ? `${color} ${name}` : name, cat), c1: hx[0], c2: hx[1] };
}
