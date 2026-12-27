import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Be_Vietnam_Pro, Phudu } from "next/font/google";
import ArtSprite from "@/components/ArtSprite";
import CartDrawer from "@/components/CartDrawer";
import Header, { BottomBar } from "@/components/Header";
import { Icon } from "@/components/Icons";
import LuotXem from "@/components/LuotXem";
import Providers from "@/components/Providers";
import { getSite, GOOGLE_REVIEW_URL, HOURS, links, phone, SITE_URL, SLOGAN } from "@/lib/shop";
import "./globals.css";

// 3 độ đậm là đủ cho hệ thống thiết kế (thường, nhãn/nút, tiêu đề/giá): ít tệp phông hơn, trang nhanh hơn
const font = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "600", "800"], display: "swap", variable: "--font" });
// Phông tiêu đề Phudu: dựa trên chữ vẽ tay của bảng hiệu Việt Nam, có đủ dấu. Dùng cho tiêu đề, giá, con số
const display = Phudu({ subsets: ["latin", "vietnamese"], display: "swap", variable: "--font-d" });

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#1d1f22" }],
};

export const metadata: Metadata = {
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "SPORT 238", statusBarStyle: "default" },
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL), alternates: { canonical: "/" } } : {}),
  openGraph: { type: "website", locale: "vi_VN", siteName: "SPORT 238", title: "SPORT 238 – Đồ bóng đá, giày, phụ kiện", description: `${SLOGAN} Chọn size, nhắn shop qua Zalo hoặc Messenger. SPORT 238 – KCN An Hiệp, Vĩnh Long.`, ...(SITE_URL ? { url: "/", images: [{ url: "/logo.png", alt: "SPORT 238" }] } : {}) },
  title: "SPORT 238 – Đồ bóng đá, giày, phụ kiện | KCN An Hiệp",
  description: "SPORT 238 – KCN An Hiệp, Vĩnh Long: áo bóng đá, giày bóng đá, quần áo thể thao, đồng phục đội nhóm, phụ kiện bóng đá. Mở cửa 8:00–21:00 hằng ngày.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  const l = links(site);
  return (
    <html lang="vi" className={`${font.variable} ${display.variable}`}>
      <body>
        <ArtSprite />
        <Providers site={site}>
          <Header />
          <main>{children}</main>
          <footer>
            <div className="wrap">
              <div className="fcol">
                <p className="fb"><img src="/logo-144.webp" alt="" width={64} height={64} loading="lazy" /><span>{site.name}<small>KCN An Hiệp, Vĩnh Long</small></span></p>
                <p>Đồ bóng đá, giày, quần áo thể thao, phụ kiện. Chọn hàng trên web, nhắn shop qua Zalo hoặc Messenger.</p>
                <a className="btn sm fzb" href={l.zalo} target="_blank" rel="noopener"><Icon n="chat" />Nhắn Zalo {phone(site.zalo)}</a>
              </div>
              <div className="fcol">
                <h2 className="ft">Cửa hàng</h2>
                <ul>
                  <li><Icon n="pin" /><span id="fad">{site.address}</span></li>
                  <li><Icon n="clock" /><span id="fhr">Mở cửa {HOURS.time}, {HOURS.days}</span></li>
                  <li><Icon n="chat" /><span>Zalo <a id="fz" href={l.zalo} target="_blank" rel="noopener">{phone(site.zalo)}</a>, <a id="ff" href={l.page} target="_blank" rel="noopener">Facebook</a></span></li>
                  {GOOGLE_REVIEW_URL && <li><Icon n="star" /><span><a id="fgr" href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener">Đánh giá shop trên Google</a></span></li>}
                </ul>
              </div>
              <nav className="fcol flinks" aria-label="Liên kết chân trang">
                <h2 className="ft">Mua sắm</h2>
                <ul>
                  <li><Link href="/#san-pham">Tất cả sản phẩm</Link></li>
                  <li><Link href="/chon-do/">Trợ lý chọn đồ</Link></li>
                  <li><Link href="/bang-size/">Bảng size</Link></li>
                  <li><Link href="/dat-doi/">Đặt đồng phục đội</Link></li>
                  <li><Link href="/#cach-mua">Cách mua</Link></li>
                  <li><Link href="/#ve-shop">Về shop</Link></li>
                </ul>
              </nav>
              <div className="fnote"><p>© {site.name}. Tồn kho cập nhật theo đợt, shop xác nhận còn hàng khi chốt đơn.</p><LuotXem /></div>
            </div>
          </footer>
          <BottomBar />
          {/* Nút Zalo nổi: giữ lại cho tương thích, nhưng không hiện (đầu trang đã có nút Zalo dính, điện thoại có thanh dưới) */}
          <a className="fab" id="fab" href={l.zalo} target="_blank" rel="noopener" aria-label="Nhắn Zalo cho shop"><Icon n="chat" /></a>
          <CartDrawer />
        </Providers>
      </body>
    </html>
  );
}
