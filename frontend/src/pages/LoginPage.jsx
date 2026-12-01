import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Input, Spinner } from '../components/UI'
import { useAuth, useToast } from '../context/hooks'
import { USE_MOCK } from '../services/api'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const validate = () => {
    const nextErrors = {}
    if (!emailPattern.test(form.email.trim())) nextErrors.email = 'Masukkan email yang valid'
    if (form.password.length < 6) nextErrors.password = 'Password minimal 6 karakter'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')
    if (!validate()) return

    setLoading(true)
    try {
      const account = await login(form.email, form.password)
      notify('Berhasil masuk ke BIOSKOIN.', 'success')
      if (account.role === 'admin') navigate('/admin', { replace: true })
      else navigate(location.state?.from || '/', { replace: true })
    } catch (error) {
      setServerError(error.message)
      notify(error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-cinema-700 bg-cinema-900 p-6 shadow-2xl md:p-8">
        <div className="mb-8 text-center">
          <p className="text-sm font-bold tracking-[0.25em] text-blue-accent">BIOSKOIN</p>
          <h1 className="mt-2 text-2xl font-bold">Masuk ke akun Anda</h1>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <Input
            label="Email"
            name="email"
            type="email"
            placeholder="nama@mail.com"
            value={form.email}
            error={errors.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="Minimal 6 karakter"
            value={form.password}
            error={errors.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          {serverError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {serverError}
            </p>
          )}
          <Button type="submit" shape="pill" className="w-full" disabled={loading}>
            {loading ? <Spinner label="Memproses..." size="sm" /> : 'Masuk'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Belum punya akun?{' '}
          <Link to="/register" className="font-semibold text-blue-300 hover:text-blue-200">
            Daftar
          </Link>
        </p>

        <div className="mt-5 rounded-xl border border-cinema-700/70 bg-cinema-950/70 p-3 text-xs text-slate-400">
          <p>Pelanggan: pelanggan@mail.com / 123456</p>
          <p className="mt-1">Admin: admin@mail.com / {USE_MOCK ? '123456' : 'admin123'}</p>
        </div>
      </section>
    </main>
  )
}
