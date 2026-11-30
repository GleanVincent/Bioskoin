import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import AdminDashboardPage from './admin/AdminDashboardPage'
import AdminReadOnlyPage from './admin/AdminReadOnlyPage'
import AdminResourcePage from './admin/AdminResourcePage'
import { adminResourceConfigs } from './admin/adminResourceConfig'
import { useAuth } from './context/hooks'
import AdminLayout from './layouts/AdminLayout'
import MainLayout from './layouts/MainLayout'
import CheckoutPage from './pages/CheckoutPage'
import CinemaSchedulePage from './pages/CinemaSchedulePage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MovieDetailPage from './pages/MovieDetailPage'
import MovieSchedulePage from './pages/MovieSchedulePage'
import MoviesPage from './pages/MoviesPage'
import OrdersPage from './pages/OrdersPage'
import PaymentPage from './pages/PaymentPage'
import PointsPage from './pages/PointsPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import SeatSelectionPage from './pages/SeatSelectionPage'
import StatusPage from './pages/StatusPage'
import TicketPage from './pages/TicketPage'

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth()
  if (isAuthenticated) return <Navigate to={isAdmin ? '/admin' : '/'} replace />
  return children
}

function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

function AdminRoute() {
  const { isAuthenticated, isAdmin } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/403" replace />
  return <Outlet />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/403" element={<StatusPage code={403} />} />
        <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
        <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout><Outlet /></MainLayout>}>
            <Route path="/" element={<HomePage />} />
            <Route path="/film" element={<MoviesPage />} />
            <Route path="/film/:id" element={<MovieDetailPage />} />
            <Route path="/film/:id/jadwal" element={<MovieSchedulePage />} />
            <Route path="/jadwal/:id/kursi" element={<SeatSelectionPage />} />
            <Route path="/bioskop" element={<CinemaSchedulePage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/pembayaran" element={<PaymentPage />} />
            <Route path="/tiket/:code" element={<TicketPage />} />
            <Route path="/pesanan" element={<OrdersPage />} />
            <Route path="/poin" element={<PointsPage />} />
            <Route path="/profil" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/film" element={<AdminResourcePage key="film" config={adminResourceConfigs.film} />} />
            <Route path="/admin/bioskop" element={<AdminResourcePage key="bioskop" config={adminResourceConfigs.bioskop} />} />
            <Route path="/admin/studio" element={<AdminResourcePage key="studio" config={adminResourceConfigs.studio} />} />
            <Route path="/admin/jadwal" element={<AdminResourcePage key="jadwal" config={adminResourceConfigs.jadwal} />} />
            <Route path="/admin/promo" element={<AdminResourcePage key="promo" config={adminResourceConfigs.promo} />} />
            <Route path="/admin/pemesanan" element={<AdminReadOnlyPage key="pemesanan" resource="pemesanan" />} />
            <Route path="/admin/transaksi" element={<AdminReadOnlyPage key="transaksi" resource="transaksi" />} />
            <Route path="/admin/pengguna" element={<AdminReadOnlyPage key="pengguna" resource="pengguna" />} />
          </Route>
        </Route>

        <Route path="*" element={<StatusPage code={404} />} />
      </Routes>
    </BrowserRouter>
  )
}
