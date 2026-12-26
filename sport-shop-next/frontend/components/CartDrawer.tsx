"use client";
import { useEffect, useRef, useState } from "react";
import { hinhDon, type MonHinh } from "@/lib/hinh-don";
import { HOURS, links, money, OVER } from "@/lib/shop";
import { HinhVe } from "./HinhVe";
import { Icon } from "./Icons";
import { shareLink } from "./Extras";
import { Gia } from "./Gia";
import { danMess, useMess } from "./Mess";
import { useShop } from "./Providers";

export default function CartDrawer() {
  const { site, count: daLuu, taiLai, items, total, change, clear, open, setOpen, orderText, toast, cartLink, incoming, takeIncoming } = useShop();
  const l = links(site);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const dr = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; where: string; shared?: boolean; hinh?: string; kem?: "cho" | "co" | "khong" } | null>(null);
  const [ask, setAsk] = useState(false);
  const has = items.length > 0;
  const text = has ? orderText() : "";
  const mess = useMess(text);
  const count = items.reduce((a, i) => a + i.qty, 0);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      // Tab quay vòng trong giỏ khi giỏ đang mở
      if (e.key === "Tab" && open && dr.current) {
        const f = [...dr.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], textarea")].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [setOpen, open]);
  // Số thứ tự lần sao chép: giỏ đổi hoặc bấm lại thì lần cũ (đang chờ tải ảnh) phải bỏ, không được đè đơn cũ lên đơn mới trong bộ nhớ
  const lan = useRef(0);
  const [dangChep, setDangChep] = useState(false);
  const lanMoi = () => { setDangChep(false); return ++lan.current; };
  useEffect(() => { lanMoi(); setMsg(null); }, [text]);
  // Giỏ nhiều món: dòng báo kết quả nằm dưới phần cuộn → đưa vào tầm mắt
  useEffect(() => { if (msg) document.getElementById("cpok")?.scrollIntoView({ block: "nearest" }); }, [msg]);
  useEffect(() => { if (!has) setAsk(false); }, [has]);

  // Khi giỏ mở: phần còn lại của trang không bấm/Tab được; con trỏ vào giỏ; đóng thì trả con trỏ về chỗ cũ
  useEffect(() => {
    const d = dr.current;
    if (!d) return;
    d.inert = !open;
    document.querySelectorAll<HTMLElement>("body > *").forEach((e) => { if (e !== d && e.id !== "toast" && e.id !== "veil" && e.tagName !== "SCRIPT") e.inert = open; });
    if (open) { opener.current = document.activeElement as HTMLElement; d.querySelector<HTMLElement>("#dx")?.focus(); }
    else { setAsk(false); opener.current?.focus?.(); opener.current = null; }
  }, [open]);

  // Sao chép chắc chắn: dùng Clipboard API, nếu trình duyệt không cho thì chọn chữ trong khung và dùng lệnh copy cũ
  const copyText = async (t: string): Promise<boolean> => {
    const legacy = () => {
      const a = taRef.current;
      if (!a) return false;
      try { a.focus(); a.select(); a.setSelectionRange(0, t.length); const ok = document.execCommand("copy"); a.blur(); return ok; } catch { return false; }
    };
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(t); return true; } catch { return legacy(); }
    }
    return legacy();
  };
  // N1 + "không cần dán": trên điện thoại, nút Chia sẻ của máy đưa sẵn chữ đơn (và ảnh từng món nếu có) vào Zalo/Messenger,
  // khách chỉ chọn Zalo → chọn shop → Gửi. Web không thể tự dán vào khung chat Zalo (Zalo không cho), nên đây là cách gần nhất.
  // Chép chữ trước: một số ứng dụng bỏ chữ khi nhận ảnh.
  const [canShare, setCanShare] = useState(false);
  const [canFiles, setCanFiles] = useState(false);
  const [canHinh, setCanHinh] = useState(false);
  useEffect(() => {
    setCanHinh(typeof ClipboardItem === "function" && !!navigator.clipboard?.write);
    setCanShare(typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches);
    try { setCanFiles(!!navigator.canShare?.({ files: [new File([new Blob(["x"])], "a.jpg", { type: "image/jpeg" })] })); } catch { setCanFiles(false); }
  }, []);
  const withImg = canFiles ? items.filter((i) => i.img) : [];
  const shareOrder = async () => {
    const ok = await copyText(text);
    try {
      // Ảnh nào không đọc được thì bỏ qua, vẫn gửi các ảnh còn lại và chữ đơn
      const files = (await Promise.all([...new Map(withImg.map((i) => [i.img!, i])).values()].map(async (i) => {
        try {
          const r = await fetch(i.img!), b = await r.blob();
          return r.ok ? [new File([b], `${i.sku}.${(b.type.split("/")[1] || "jpg").replace("jpeg", "jpg")}`, { type: b.type || "image/jpeg" })] : [];
        } catch { return []; }
      }))).flat();
      await navigator.share(files.length ? { files, text } : { text });
      const du = new Set(withImg.map((i) => i.img)).size;
      setMsg({ ok, where: "", shared: true, ...(files.length < du ? { hinh: `Đơn đã được điền sẵn trong ứng dụng bạn chọn, kèm ${files.length}/${du} ảnh (ảnh còn lại chưa tải được). Chọn Sport 238 rồi bấm Gửi.` } : {}) });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") toast("Máy chưa chia sẻ được. Hãy dùng nút Sao chép đơn & mở Zalo.");
    }
  };
  // Máy không gửi được ảnh qua bảng Chia sẻ (máy tính, một số trình duyệt trên điện thoại): chép hình thật để khách dán vào khung chat.
  // Cùng món, cùng ảnh thì vẽ một lần; món chưa có ảnh vẫn được ghi bằng chữ trong hình.
  const monHinh = [...items.reduce((m, i) => {
    const phu = `${i.lb ? i.lb + " " : ""}x${i.qty} = ${money(i.price * i.qty)}${i.qty > i.stock ? " (vượt tồn kho trên web)" : ""}`, k = `${i.img ?? ""}|${i.name}`, cu = m.get(k);
    if (cu) cu.phu.push(phu); else m.set(k, { src: i.img || undefined, ten: i.name, phu: [phu] });
    return m;
  }, new Map<string, MonHinh>()).values()];
  const luuY = text.match(/^Lưu ý: .*$/m)?.[0] ?? "";
  const coHinh = canHinh && !(canShare && canFiles) && monHinh.some((m) => m.src);
  const kemHinh = coHinh && mess.may;     // máy tính: nút sao chép đưa cả chữ và hình vào bộ nhớ (chủ shop yêu cầu 26/12/2026)
  const khoa = JSON.stringify([monHinh, luuY]);
  const kho = useRef<{ k: string; h: ReturnType<typeof hinhDon> } | null>(null);
  const taoHinh = () => {
    if (kho.current?.k === khoa) return kho.current.h;
    const o = { k: khoa, h: hinhDon(monHinh, luuY) };
    // Hỏng cả hình, hoặc có ảnh chưa tải được: lần sau bấm thì thử lại
    const quen = () => { if (kho.current === o) kho.current = null; };
    o.h.then((x) => { if (x.so < monHinh.reduce((a, m) => a + (m.src ? m.phu.length : 0), 0)) quen(); }, quen);
    kho.current = o;
    return o.h;
  };
  // Tạo sẵn hình khi giỏ đang mở: bấm sao chép là có ngay, trước khi khách kịp dán
  useEffect(() => {
    if (!open || !kemHinh) return;
    const t = setTimeout(() => void taoHinh().catch(() => {}), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, kemHinh, khoa]);

  // `cho` mili giây chưa xong thì thôi: hình về quá muộn có thể đè lên thứ khách vừa sao chép ở chỗ khác
  const hinhLan = (n: number, cho: number) => Promise.race([taoHinh(), new Promise<never>((_, hong) => setTimeout(hong, cho, new Error("quá lâu")))]).then((x) => { if (n !== lan.current) throw new Error("đã có lần sao chép mới"); return x.blob; });

  const daMo = useRef(false);   // điện thoại: đã mở khung chat chưa (mở sau khi chép hình thì chữ đơn sẽ thay hình trong bộ nhớ sao chép)
  const run = async (where: string) => {
    const n = lanMoi();
    if (where) daMo.current = true;
    if (!kemHinh) {
      const ok = await copyText(text);
      setMsg({ ok, where });
      toast(ok ? "Đã sao chép đơn hàng" : "Chưa sao chép được, hãy sao chép thủ công");
      return;
    }
    // Gọi cả hai ngay trong lúc bấm (thẻ chat mở ra là trang này mất tiêu điểm): chữ vào trước cho chắc, rồi thay bằng bản có cả chữ và hình.
    // Khung chat tự chọn lấy chữ, hình hay cả hai khi khách dán.
    const roi = (p: Promise<unknown>) => p.then(() => true, () => false);
    const chu = roi(navigator.clipboard.writeText(text));
    const hinh = roi(navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "image/png": hinhLan(n, 4000) })]));
    if ((await Promise.race([hinh, new Promise((r) => setTimeout(r, 800, "cho"))])) === "cho" && (await chu) && n === lan.current) setMsg({ ok: true, where, kem: "cho" });
    const kem = await hinh;
    if (n !== lan.current) return;
    const ok = kem || (await chu) || (await copyText(text));
    setMsg({ ok, where, kem: kem ? "co" : "khong" });
    toast(kem ? "Đã sao chép đơn hàng và hình" : ok ? "Đã sao chép đơn hàng" : "Chưa sao chép được, hãy sao chép thủ công");
  };
  // Messenger trên máy tính chỉ lấy hình khi dán (chủ shop thử 26/12/2026): ai cần thêm chữ thì chép riêng rồi dán lần nữa
  const chepChu = async () => {
    lanMoi();
    const ok = await copyText(text);
    setMsg({ ok, where: "", ...(ok ? { hinh: "Đã sao chép chữ. Bấm vào khung chat với shop, dán (Ctrl+V) rồi gửi." } : {}) });
    toast(ok ? "Đã sao chép chữ" : "Chưa sao chép được, hãy sao chép thủ công");
  };
  const chepHinh = async () => {
    if (dangChep) return;
    const n = lanMoi();
    setDangChep(true);
    try {
      const h = taoHinh();
      // Đưa lời hứa (Promise) vào ngay trong lúc bấm: Safari không cho chép nếu chờ xong mới gọi
      await navigator.clipboard.write([new ClipboardItem({ "image/png": hinhLan(n, 30000) })]);
      const { so } = await h;
      if (n !== lan.current) return;
      setMsg({ ok: true, where: "", hinh: `Đã sao chép hình${so < items.length ? ` (${so}/${items.length} món có ảnh, món còn lại ghi bằng chữ trong hình)` : ""}. ${mess.may
        ? "Bấm vào khung chat với shop, dán (Ctrl+V) rồi gửi."
        : daMo.current ? "Quay lại khung chat với shop, bấm giữ rồi chọn Dán rồi gửi."
        : "Nên gửi chữ trước: bấm nút mở Zalo hoặc Messenger bên dưới, dán đơn, rồi quay lại đây sao chép hình."}` });
      toast("Đã sao chép hình");
    } catch {
      if (n !== lan.current) return;
      setMsg({ ok: false, where: "", hinh: `Chưa sao chép được hình. Bạn có thể ${mess.may ? "bấm chuột phải" : "bấm giữ"} vào ảnh sản phẩm, chọn sao chép hình ảnh, rồi dán vào khung chat.` });
      toast("Chưa sao chép được hình");
    } finally { if (n === lan.current) setDangChep(false); }
  };

  const daChep = msg?.kem === "co" ? "Đã sao chép đơn hàng và hình." : msg?.kem === "cho" ? "Đã sao chép đơn hàng, đang thêm hình…" : msg?.kem === "khong" ? "Đã sao chép đơn hàng, chưa kèm được hình." : "Đã sao chép đơn hàng.";

  return (
    <>
      <div className={"veil" + (open ? " on" : "")} id="veil" onClick={() => setOpen(false)} />
      <div className={"drawer" + (open ? " on" : "")} id="dr" ref={dr} role="dialog" aria-modal="true" aria-labelledby="drh">
        <div className="dh">
          <h3 id="drh">Giỏ hàng {has && <small>({count} món)</small>}</h3>
          <button className="ib" id="dx" type="button" onClick={() => setOpen(false)} aria-label="Đóng giỏ hàng"><Icon n="close" /></button>
        </div>
        <div className="dl" id="dl">
          {incoming && (
            <div className="inc" id="inc" role="group" aria-labelledby="inch">
              <b id="inch"><Icon n="share" />Giỏ hàng được chia sẻ cho bạn</b>
              <ul>{incoming.items.map((i) => <li key={i.id}>{i.name}{i.lb ? ` – ${i.lb}` : ""} × {i.qty}</li>)}</ul>
              {incoming.missing > 0 && <p className="muted small">{incoming.missing} món trong link không còn bán trên web.</p>}
              <p className="small">Giỏ của bạn đang có {count} món. Bạn muốn:</p>
              <div className="incb">
                <button type="button" className="btn" id="incr" onClick={() => takeIncoming("replace")}>Thay giỏ của tôi</button>
                <button type="button" className="btn ghost" id="incm" onClick={() => takeIncoming("merge")}>Gộp vào giỏ</button>
                <button type="button" className="rm" id="incx" onClick={() => takeIncoming("skip")}>Bỏ qua</button>
              </div>
            </div>
          )}
          {taiLai && daLuu > count && (
            <div className="dempty" id="ghong">
              <Icon n="warn" />
              <p className="empty">Chưa tải được giỏ hàng ({daLuu - count} món vẫn được lưu trên máy). Kiểm tra mạng rồi thử lại.</p>
              <button type="button" className="btn" id="gtai" onClick={taiLai}>Thử lại</button>
            </div>
          )}
          {!has && !(taiLai && daLuu > count) && (
            <div className="dempty">
              <Icon n="cart" />
              <p className="empty">Giỏ hàng đang trống. Chọn size, màu rồi bấm “Thêm vào giỏ” để bắt đầu.</p>
            </div>
          )}
          {items.map((i, k) => (
            <div className="ci" key={i.id}>
              <div className="cth" aria-hidden="true">{i.img ? <img src={i.img} alt="" width={64} height={64} loading="lazy" decoding="async" /> : i.ve && <HinhVe {...i.ve} />}</div>
              <div className="cin">
                <b>{i.name}</b>
                {i.lb && <span>{i.lb}</span>}
                <span className="lp">{money(i.price)}</span>
                {i.qty > i.stock && <div className="ow"><Icon n="warn" />{OVER} (web ghi còn {i.stock}).</div>}
              </div>
              <div className="qty">
                <button type="button" data-q="-1" data-k={k} onClick={() => change(i.id, -1)} aria-label={`Giảm số lượng ${i.name}`}><Icon n="minus" /></button>
                <span aria-label={`Số lượng ${i.qty}`}>{i.qty}</span>
                <button type="button" data-q="1" data-k={k} onClick={() => change(i.id, 1)} aria-label={`Tăng số lượng ${i.name}`}><Icon n="plus" /></button>
              </div>
              <button type="button" className="rmi" data-rm={k} onClick={() => change(i.id, -i.qty)} aria-label={`Bỏ ${i.name}${i.lb ? ` (${i.lb})` : ""} khỏi giỏ`} title="Bỏ khỏi giỏ"><Icon n="trash" /></button>
            </div>
          ))}
          {has && (
            <div className="dtools">
              {/* M8: gửi link giỏ hàng cho bạn bè, đồng đội hoặc shop (mở link là thấy đúng giỏ) */}
              <button type="button" className="rm lk" id="sharecart" hidden={ask} onClick={() => void shareLink(cartLink(), "Giỏ hàng SPORT 238 của mình", toast)}><Icon n="share" />Gửi link giỏ hàng</button>
              {/* Hỏi lại trước khi xóa giỏ */}
              <button className="rm" id="cc" type="button" hidden={ask} onClick={() => { setAsk(true); setTimeout(() => document.getElementById("ccn")?.focus(), 0); }}>Xóa giỏ hàng</button>
              <div className="ccq" id="ccq" role="group" aria-label="Xác nhận xóa giỏ hàng" hidden={!ask}>
                <span id="ccm">Xóa hết {count} món trong giỏ hàng?</span>
                <button type="button" id="ccn" onClick={() => { setAsk(false); setTimeout(() => document.getElementById("cc")?.focus(), 0); }}>Giữ lại</button>
                <button type="button" className="yes" id="ccy" onClick={() => { clear(); setAsk(false); toast("Đã xóa giỏ hàng"); document.getElementById("dx")?.focus(); }}>Xóa hết</button>
              </div>
            </div>
          )}
          <div className="ordbox" id="ordbox" hidden={!has}>
            <div className="ordh"><b>Tin nhắn gửi shop</b><button type="button" className="cpb" id="cp" onClick={() => run("")} aria-label={kemHinh ? "Sao chép đơn hàng và hình" : "Sao chép đơn hàng"}><Icon n="copy" />Sao chép</button></div>
            <textarea ref={taRef} id="ordtxt" readOnly rows={5} value={text} aria-label="Nội dung đơn hàng" />
            {coHinh && <div className="cprieng">
              {kemHinh && <button type="button" className="cpb" id="cpchu" onClick={() => void chepChu()}><Icon n="copy" />Chỉ sao chép chữ</button>}
              <button type="button" className="cpb" id="cphinh" aria-busy={dangChep} onClick={() => void chepHinh()}><Icon n="image" />{dangChep ? "Đang chép hình…" : kemHinh ? "Chỉ sao chép hình" : "Sao chép hình để dán vào khung chat"}</button>
            </div>}
            <div className={"cpok " + (msg ? (msg.ok ? "ok" : "bad") : "")} id="cpok" role="status" hidden={!msg}>
              {msg && <Icon n={msg.ok ? "check" : "warn"} />}
              <span>{msg && (msg.hinh ?? (msg.shared
                ? "Đơn đã được điền sẵn trong ứng dụng bạn chọn. Chọn Sport 238 rồi bấm Gửi."
                : msg.ok
                ? msg.where === "Messenger"
                  ? mess.may ? `${daChep} ${danMess(msg.kem === "co" ? " Messenger chỉ hiện hình, cứ gửi vì hình đã ghi đủ đơn; muốn thêm chữ thì quay lại đây, bấm “Chỉ sao chép chữ” rồi dán tiếp." : "")}` : "Messenger đã điền sẵn đơn vào khung chat, bạn chỉ cần bấm Gửi. Nếu khung chat trống: bấm giữ rồi chọn Dán (đơn đã được sao chép)."
                  : `${daChep} ${msg.where ? `Trong ${msg.where}, bấm vào khung chat, dán (Ctrl+V hoặc bấm giữ rồi chọn Dán) và gửi cho shop.` : `Mở Zalo hoặc Messenger, dán${mess.may ? " (Ctrl+V)" : ""} vào khung chat rồi gửi cho shop.`}`
                : "Chưa sao chép được tự động. Hãy bấm vào khung tin nhắn ở trên, chọn hết (Ctrl+A), sao chép (Ctrl+C) rồi dán vào chat."))}{msg?.ok && (msg.kem === "co" ? (msg.where === "Messenger" ? "" : msg.where ? " Nếu thiếu chữ hoặc hình: chép riêng bằng hai nút ở trên rồi dán thêm." : " Messenger chỉ hiện hình: cứ gửi, hình đã ghi đủ đơn. Muốn gửi thêm chữ hoặc hình thì chép riêng bằng hai nút ở trên.") : msg.kem === "khong" ? " Muốn gửi hình: quay lại đây, bấm “Chỉ sao chép hình” rồi dán thêm." : !kemHinh && coHinh && msg.where ? " Muốn gửi thêm hình: quay lại đây, bấm “Sao chép hình” rồi dán tiếp." : "")}</span>
            </div>
          </div>
          <div className="pick" id="dpick"><Icon n="store" /><span>Địa chỉ shop: {site.address}. Mở cửa {HOURS.time} hằng ngày. Shop sẽ nhắn xác nhận đơn cho bạn.</span></div>
        </div>
        <div className="df">
          <div className="sum" hidden={!has}><span>Tạm tính</span><b id="dt"><Gia t={money(total)} /></b></div>
          <a className="btn" id="zs" href={l.zalo} target="_blank" rel="noopener" onClick={() => { if (has) void run("Zalo"); }}><Icon n="chat" />{has ? "Sao chép đơn & mở Zalo" : "Nhắn Zalo cho shop"}</a>
          <a className="btn ghost" id="fs" href={mess.href} target="_blank" rel="noopener" onClick={() => { if (has) void run("Messenger"); }}><Icon n="messenger" />{!has ? "Nhắn Messenger" : mess.may ? "Sao chép đơn & mở Messenger" : "Mở Messenger (đơn điền sẵn)"}</a>
          {has && canShare && <button type="button" className="btn ghost" id="shareimg" onClick={() => void shareOrder()}><Icon n="share" />{withImg.length ? `Gửi đơn kèm ảnh (${withImg.length} ảnh)` : "Gửi đơn qua Zalo, Messenger… (điền sẵn)"}</button>}
        </div>
      </div>
    </>
  );
}
