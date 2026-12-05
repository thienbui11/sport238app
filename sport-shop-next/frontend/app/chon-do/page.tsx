import type { Metadata } from "next";
import ChonDo from "@/components/ChonDo";
import PageHead from "@/components/PageHead";
import { getCatalog, listed, pack, SITE_URL } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Trợ lý chọn đồ: tìm áo, giày còn hàng đúng size | SPORT 238",
  description: "Trả lời vài câu ngắn (cần gì, cho ai, size, tầm giá), web tìm giúp các mẫu áo bóng đá, giày còn hàng đúng size. SPORT 238 – KCN An Hiệp, Vĩnh Long.",
  ...(SITE_URL ? { alternates: { canonical: "/chon-do/" } } : {}),
};

export default async function Page() {
  const { products } = await getCatalog();
  return (
    <>
      <PageHead kick="Chưa biết chọn gì?" title="Trợ lý chọn đồ" lead="Trả lời vài câu ngắn, web tìm giúp các mẫu còn hàng đúng size và tầm giá của bạn. Mỗi lựa chọn đều ghi sẵn số mẫu còn hàng." />
      <div className="wrap sizepage">
        <ChonDo data={pack(products.filter(listed))} />
      </div>
    </>
  );
}
