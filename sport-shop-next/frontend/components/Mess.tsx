"use client";
/* Mở khung chat Messenger với shop. Điện thoại: m.me (mở ứng dụng, điền sẵn tin). Máy tính: facebook.com/messages, vì m.me
   chuyển sang messenger.com và bắt đăng nhập lại; trang này không điền sẵn được nên khách dán tin đã sao chép (chủ shop báo lỗi 25/12/2026). */
import { useSyncExternalStore, type ReactNode } from "react";
import { links, mText } from "@/lib/shop";
import { useShop } from "./Providers";

const CAM_UNG = "(pointer: coarse)";
const theoDoi = (bao: () => void) => { const m = matchMedia(CAM_UNG); m.addEventListener("change", bao); return () => m.removeEventListener("change", bao); };

/** `may` = đang dùng máy tính. Trang dựng sẵn (chưa có JavaScript) coi như điện thoại: m.me vẫn mở được ở mọi máy. */
export function useMess(tin = "") {
  const { site } = useShop();
  const may = useSyncExternalStore(theoDoi, () => !matchMedia(CAM_UNG).matches, () => false);
  const l = links(site);
  return { may, href: may ? l.chatMay : mText(l.messenger, tin) };
}

/** Hướng dẫn sau khi bấm Messenger trên máy tính (tin đã sao chép); `them` chen ngay sau cách dán */
export const danMess = (them = "") => `Trong Messenger, bấm vào khung chat rồi dán (Ctrl+V) và gửi.${them} Facebook có thể hỏi đăng nhập; nếu bạn không dùng Facebook, hãy gửi qua Zalo.`;

export function NutMess({ className, children }: { className?: string; children: ReactNode }) {
  return <a className={className} data-fb href={useMess().href} target="_blank" rel="noopener">{children}</a>;
}
