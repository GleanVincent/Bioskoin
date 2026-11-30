import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import { AdminLayout, MainLayout } from './layouts'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import HomePage from './pages/HomePage'
import MoviesPage from './pages/MoviesPage'
import MovieDetailPage from './pages/MovieDetailPage'
import CinemaSchedulePage from './pages/CinemaSchedulePage'
import MovieSchedulePage from './pages/MovieSchedulePage'
import SeatSelectionPage from './pages/SeatSelectionPage'
import CheckoutPage from './pages/CheckoutPage'
import PaymentPage from './pages/PaymentPage'
import TicketPage from './pages/TicketPage'
import OrdersPage from './pages/OrdersPage'
import PointsPage from './pages/PointsPage'
import ProfilePage from './pages/ProfilePage'
import AdminDashboardPage from './admin/AdminDashboardPage'
import AdminResourcePage from './admin/AdminResourcePage'
import AdminReadOnlyPage from './admin/AdminReadOnlyPage'
import { adminResourceConfigs } from './admin/adminResourceConfig'
import { readOnlyAdminConfigs } from './admin/adminReadOnlyConfig.jsx'
import ForbiddenPage from './pages/ForbiddenPage'
import NotFoundPage from './pages/NotFoundPage'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { AdminRoute } from './routes/AdminRoute'

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth()
  if (isAuthenticated) return <Navigate to={isAdmin ? '/admin' : '/'} replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/403" element={<ForbiddenPage />} />
        <Route
          path="/login"
          element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>}
        />
        <Route
          path="/register"
          element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayoutWrapper />}>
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
            <Route path="/admin/pemesanan" element={<AdminReadOnlyPage key="pemesanan" config={readOnlyAdminConfigs.pemesanan} />} />
            <Route path="/admin/transaksi" element={<AdminReadOnlyPage key="transaksi" config={readOnlyAdminConfigs.transaksi} />} />
            <Route path="/admin/pengguna" element={<AdminReadOnlyPage key="pengguna" config={readOnlyAdminConfigs.pengguna} />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

function MainLayoutWrapper() {
  return (
    <MainLayout>
      <Outlet />
    </MainLayout>
  )
}

