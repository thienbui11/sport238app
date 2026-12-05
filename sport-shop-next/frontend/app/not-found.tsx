import Link from "next/link";
import PageHead from "@/components/PageHead";

export const metadata = { title: "Không tìm thấy trang | SPORT 238" };

export default function NotFound() {
  return (
    <>
      <PageHead kick="Lỗi 404" title="Không tìm thấy trang này" lead="Có thể sản phẩm đã ngừng bán hoặc đường dẫn bị sai." back={false} />
      <div className="wrap nf">
        <Link className="btn" href="/#san-pham">Xem sản phẩm đang bán</Link>
        <Link className="btn ghost" href="/chon-do/">Nhờ trợ lý chọn đồ</Link>
      </div>
    </>
  );
}
