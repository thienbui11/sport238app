import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icons";

/** Đầu trang con (chọn đồ, đặt đội, bảng size, 404): cùng bức tường đỏ đô với phần mở đầu trang chủ */
export default function PageHead({ title, lead, back = true, children }: { title: string; lead?: ReactNode; back?: boolean; children?: ReactNode }) {
  return (
    <header className="phead">
      <div className="wrap">
        {back && <Link className="back" href="/#san-pham"><Icon n="left" />Tất cả sản phẩm</Link>}
        <h1>{title}</h1>
        {lead && <p className="lead2">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
