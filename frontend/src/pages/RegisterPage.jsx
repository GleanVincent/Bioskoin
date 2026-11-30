import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input, Spinner } from '../components'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmation: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const validate = () => {
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Nama lengkap wajib diisi'
    if (!emailPattern.test(form.email.trim())) nextErrors.email = 'Masukkan email yang valid'
    if (form.password.length < 6) nextErrors.password = 'Password minimal 6 karakter'
    if (form.confirmation !== form.password) nextErrors.confirmation = 'Konfirmasi password tidak sama'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')
    if (!validate()) return

    setLoading(true)
    try {
      await register(form)
      notify('Akun berhasil dibuat. Selamat datang di BIOSKOIN!', 'success')
      navigate('/', { replace: true })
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
        <div className="mb-7 text-center">
          <p className="text-sm font-bold tracking-[0.25em] text-blue-accent">BIOSKOIN</p>
          <h1 className="mt-2 text-2xl font-bold">Buat akun pelanggan</h1>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input label="Nama lengkap" name="name" value={form.name} error={errors.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <Input label="Email" name="email" type="email" value={form.email} error={errors.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <Input label="Password" name="password" type="password" value={form.password} error={errors.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          <Input label="Konfirmasi password" name="confirmation" type="password" value={form.confirmation} error={errors.confirmation} onChange={(event) => setForm({ ...form, confirmation: event.target.value })} />
          {serverError && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{serverError}</p>}
          <Button type="submit" shape="pill" className="w-full" disabled={loading}>
            {loading ? <Spinner label="Mendaftar..." size="sm" /> : 'Daftar'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Sudah punya akun? <Link to="/login" className="font-semibold text-blue-300">Masuk</Link>
        </p>
      </section>
    </main>
  )
}
