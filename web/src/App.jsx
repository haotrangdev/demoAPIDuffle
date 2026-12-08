import { useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { api } from './api.js'
import { useUser } from './auth.js'
import Admin from './pages/Admin.jsx'
import Auth from './pages/Auth.jsx'
import Checkout from './pages/Checkout.jsx'
import Home from './pages/Home.jsx'
import MyTickets from './pages/MyTickets.jsx'
import Ticket from './pages/Ticket.jsx'

function Private({ children, admin }) {
  const { data: user, isPending } = useUser()
  const location = useLocation()
  if (isPending) return <p aria-busy="true">Đang tải</p>
  if (!user) return <Navigate to="/dang-nhap" state={{ from: location.pathname }} replace />
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

export default function App() {
  const { data: user } = useUser()
  const client = useQueryClient()
  const navigate = useNavigate()

  const logout = async () => {
    await api('/auth/logout', undefined, 'POST')
    client.clear()
    navigate('/')
  }

  return (
    <main className="container">
      <form>
        <h4>Trang Sĩ Anh Hào DH52200644 - Lê Nguyễn Chí Bảo DH52200361</h4>
        
      </form>
      <nav>
        <ul><li><Link to="/"><strong>✈ SkyTicket</strong></Link></li></ul>
        <ul>
          {user ? (
            <>
              <li><Link to="/ve">Vé của tôi</Link></li>
              {user.role === 'admin' && <li><Link to="/admin">Quản trị</Link></li>}
              <li><button className="outline" onClick={logout}>Đăng xuất ({user.name})</button></li>
            </>
          ) : (
            <>
              <li><Link to="/dang-nhap">Đăng nhập</Link></li>
              <li><Link to="/dang-ky">Đăng ký</Link></li>
            </>
          )}
        </ul>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/dang-nhap" element={<Auth key="login" mode="login" />} />
        <Route path="/dang-ky" element={<Auth key="register" mode="register" />} />
        <Route path="/dat-ve/:offerId" element={<Private><Checkout /></Private>} />
        <Route path="/ve" element={<Private><MyTickets /></Private>} />
        <Route path="/ve/:id" element={<Private><Ticket /></Private>} />
        <Route path="/admin" element={<Private admin><Admin /></Private>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}
