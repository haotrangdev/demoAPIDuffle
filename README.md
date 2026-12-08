# SkyTicket: web bán vé máy bay (Duffel + React + Node + MySQL/XAMPP)

## Chạy
Cần Node >= 22 và XAMPP (bật MySQL).

1. `cp server/.env.example server/.env`, điền `DUFFEL_TOKEN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`
2. `npm install`
3. `npm run dev` → http://localhost:5173

Database và bảng tự tạo. Tài khoản admin tạo ở lần chạy đầu (đổi mật khẩu trong `.env` sau đó không cập nhật DB).

## Chức năng
- Khách: đăng ký, đăng nhập, tìm/lọc chuyến, đặt vé, thanh toán giả lập, xem/in/huỷ vé
- Admin: xem mọi đơn, lọc trạng thái, doanh thu, phí dịch vụ, huỷ vé
- Giá bán = giá Duffel + `MARKUP_PERCENT`%

## Cấu trúc
- `server/src/` app, auth, flights, bookings, db, schemas, mappers, errors
- `web/src/pages/` Home, Auth, Checkout, MyTickets, Ticket, Admin
- `web/src/components/` FlightList, Slices, BookingCard

## Trước khi bán thật
Cổng thanh toán thật (VNPay/Momo/Stripe) và hoàn tiền cho khách, token live, HTTPS, cookie secure, gửi email vé, webhook Duffel, hộ chiếu cho chuyến quốc tế, em bé dưới 2 tuổi, pháp lý đại lý vé.
