import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icons";

/** Đầu trang con (chọn đồ, đặt đội, bảng size, 404): dải tối hình sân bóng giống phần mở đầu trang chủ */
export default function PageHead({ kick, title, lead, back = true, children }: { kick?: string; title: string; lead?: ReactNode; back?: boolean; children?: ReactNode }) {
  return (
    <header className="phead">
      <div className="wrap">
        {back && <Link className="back" href="/#san-pham"><Icon n="left" />Tất cả sản phẩm</Link>}
        {kick && <span className="kick">{kick}</span>}
        <h1>{title}</h1>
        {lead && <p className="lead2">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
