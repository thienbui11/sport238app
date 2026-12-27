/** Giá tiền viết bằng phông tiêu đề (chỉ có chữ hoa): chữ "đ" đặt nhỏ, phông thân bài, để không bị đọc thành số 0 thứ tư. Chữ vẫn là "150.000đ". */
export const Gia = ({ t }: { t: string }) => <>{t.split("đ").flatMap((x, i) => (i ? [<span key={i} className="dong">đ</span>, x] : [x]))}</>;
