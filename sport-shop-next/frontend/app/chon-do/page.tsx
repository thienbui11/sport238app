import type { Metadata } from "next";
import Link from "next/link";
import ChonDo from "@/components/ChonDo";
import { Icon } from "@/components/Icons";
import { getCatalog, listed, pack, SITE_URL } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Trợ lý chọn đồ: tìm áo, giày còn hàng đúng size | SPORT 238",
  description: "Trả lời vài câu ngắn (cần gì, cho ai, size, tầm giá), web tìm giúp các mẫu áo bóng đá, giày còn hàng đúng size. SPORT 238 – KCN An Hiệp, Vĩnh Long.",
  ...(SITE_URL ? { alternates: { canonical: "/chon-do/" } } : {}),
};

export default async function Page() {
  const { products } = await getCatalog();
  return (
    <div className="wrap sizepage">
      <Link className="back" href="/#san-pham"><Icon n="left" />Tất cả sản phẩm</Link>
      <h1>Trợ lý chọn đồ</h1>
      <p className="lead2">Trả lời vài câu ngắn, web tìm giúp các mẫu còn hàng đúng size và tầm giá của bạn. Mỗi lựa chọn đều ghi sẵn số mẫu còn hàng.</p>
      <ChonDo data={pack(products.filter(listed))} />
    </div>
  );
}
