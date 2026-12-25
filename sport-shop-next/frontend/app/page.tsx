import GiaTreo from "@/components/GiaTreo";
import { Icon } from "@/components/Icons";
import Storefront from "@/components/Shop";
import { MapEmbed, RecentlyViewed } from "@/components/Extras";
import { chonTreo } from "@/lib/treo";
import { abs, getCatalog, listed, getSite, GOOGLE_MAPS_URL, GOOGLE_REVIEW_URL, HOURS, links, pack, phone, SITE_URL, SLOGAN } from "@/lib/shop";

export const revalidate = 60;

const SERVICES = ["Áo bóng đá CLB và đội tuyển", "Áo bóng đá không logo", "Giày bóng đá, giày thể thao", "Quần áo thể thao trẻ em", "Đồng phục đội nhóm, công ty", "Phụ kiện bóng đá, cầu lông"];

export default async function Home() {
  const [{ products: all, updated }, site] = await Promise.all([getCatalog(), getSite()]);
  const products = all.filter(listed);
  const l = links(site);
  // Thông tin cửa hàng cho Google (địa chỉ, giờ mở cửa). Không ghi số điện thoại khi chủ shop chưa xác nhận số gọi được.
  const ld = {
    "@context": "https://schema.org", "@type": "SportingGoodsStore", name: site.name,
    address: { "@type": "PostalAddress", streetAddress: "238 ấp Thuận Điền (Ngã 3 KCN An Hiệp)", addressLocality: "xã Phú Túc", addressRegion: "Vĩnh Long", addressCountry: "VN" },
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "08:00", closes: "21:00" }],
    sameAs: [l.page, ...(GOOGLE_MAPS_URL ? [GOOGLE_MAPS_URL] : [])],
    ...(SITE_URL ? { url: abs("/"), image: abs("/logo.png") } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      {/* Phòng thay đồ: tường đỏ đô, thanh treo áo chạy ngang; dưới là dải sàn ghi số hàng đang bán và địa chỉ */}
      <section id="top" className="hero" aria-labelledby="hero-h">
        <div className="wrap hdau">
          <h1 id="hero-h">{SLOGAN}</h1>
          <div className="hphu">
            <p className="lead">Áo CLB, áo không logo, giày, vớ và phụ kiện. Xem còn size nào rồi gửi đơn cho shop qua Zalo hoặc Messenger.</p>
            <div className="hbtns">
              <a className="btn trang" href="#san-pham">Xem sản phẩm</a>
              <a className="btn light" data-zl href={l.zalo} target="_blank" rel="noopener"><Icon n="chat" />Nhắn Zalo</a>
            </div>
          </div>
        </div>
        <GiaTreo items={chonTreo(products)} />
      </section>
      <div className="san">
        <div className="wrap">
          <p className="stats"><span className="stat"><b>{products.length}</b> <span>sản phẩm đang bán, xem được tồn kho từng size</span></span></p>
          <aside className="visit" aria-label="Địa chỉ cửa hàng">
            <span className="vd"><Icon n="pin" />{site.address}</span>
            <a data-map href={l.map} target="_blank" rel="noopener"><Icon n="map" />Chỉ đường</a>
          </aside>
        </div>
      </div>

      <Storefront data={pack(products)} updated={updated} />
      <div className="wrap"><RecentlyViewed /></div>

      <section id="ve-shop" className="sec wrap" aria-labelledby="vs-h">
        <div className="sh"><div><h2 id="vs-h">Về {site.name}</h2></div></div>
        <div className="about">
          <div>
            <p>{site.name} – KCN An Hiệp chuyên quần áo, giày, phụ kiện bóng đá và cầu lông. Nhắn shop qua Zalo hoặc Messenger để được tư vấn size.</p>
            <ul className="tags">{SERVICES.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
          <div className="panel">
            <ul className="info">
              <li><Icon n="pin" /><span className="addr2">{site.address}</span></li>
              <li><Icon n="clock" /><span className="hours">Mở cửa {HOURS.time}, {HOURS.days}</span></li>
            </ul>
            <div className="links">
              <a className="btn ghost sm" data-map href={l.map} target="_blank" rel="noopener"><Icon n="map" />Chỉ đường</a>
              <a className="btn ghost sm" data-fp href={l.page} target="_blank" rel="noopener"><Icon n="facebook" />Facebook</a>
              <a className="btn sm" data-zl href={l.zalo} target="_blank" rel="noopener"><Icon n="chat" />Zalo {phone(site.zalo)}</a>
              {GOOGLE_REVIEW_URL && <a className="btn ghost sm" id="gr" href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener"><Icon n="star" />Đánh giá trên Google</a>}
            </div>
            <MapEmbed address={site.address} />
          </div>
        </div>
      </section>

      <section id="cach-mua" className="sec wrap" aria-labelledby="cm-h">
        <div className="sh"><div><h2 id="cm-h">Cách mua hàng</h2><p className="sub">Không cần tài khoản, không thanh toán trên web.</p></div></div>
        {/* Bảng chiến thuật: bóng chuyền qua ba bước khi cuộn tới (không hỗ trợ thì bóng nằm sẵn ở bước cuối) */}
        <div className="bang">
          <svg className="ve-san" viewBox="0 0 1140 190" aria-hidden="true" focusable="false">
            <g className="vach"><path d="M570-40V230" /><circle cx="570" cy="95" r="70" /><path d="M-10 25h130v140H-10M1150 25h-130v140h130" /></g>
            <path className="chuyen" d="M190 118C300 10 450 10 570 95S840 180 950 70" />
            <g className="cau"><circle cx="190" cy="118" r="17" /><circle cx="570" cy="95" r="17" /><circle cx="950" cy="70" r="17" /></g>
            <g className="bong"><use href="#art-ball" x="-24" y="-27" width="48" height="48" /></g>
          </svg>
          <ol className="steps">
            <li className="step"><i>1</i><div><b>Chọn món</b><p>Chọn size, màu rồi bấm “Thêm vào giỏ”.</p></div></li>
            <li className="step"><i>2</i><div><b>Nhắn shop</b><p>Mở giỏ, bấm gửi đơn qua Zalo hoặc Messenger.</p></div></li>
            <li className="step"><span className="bong-doc" aria-hidden="true"><svg viewBox="0 0 200 200" focusable="false"><use href="#art-ball" /></svg></span><i>3</i><div><b>Shop xác nhận</b><p>Shop nhắn lại xác nhận đơn. Mở cửa {HOURS.time} hằng ngày.</p></div></li>
          </ol>
        </div>
        <div className="cta">
          <a className="btn" data-zl href={l.zalo} target="_blank" rel="noopener"><Icon n="chat" />Nhắn Zalo {phone(site.zalo)}</a>
          <a className="btn ghost" data-fb href={l.messenger} target="_blank" rel="noopener"><Icon n="messenger" />Nhắn Messenger</a>
        </div>
      </section>
    </>
  );
}
