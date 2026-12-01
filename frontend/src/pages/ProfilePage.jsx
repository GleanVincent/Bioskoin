import { useState } from 'react'
import { Button, Card, Input, Spinner } from '../components/UI'
import { useAuth, useToast } from '../context/hooks'
import { USE_MOCK } from '../services/api'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth()
  const { notify } = useToast()
  const [profile, setProfile] = useState(() => ({ name: user.name, email: user.email }))
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmation: '' })
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)

  const saveProfile = async (event) => {
    event.preventDefault()
    setProfileError('')
    setProfileMessage('')
    if (!profile.name.trim()) {
      setProfileError('Nama lengkap wajib diisi.')
      return
    }
    if (!emailPattern.test(profile.email.trim())) {
      setProfileError('Masukkan email yang valid.')
      return
    }

    setProfileLoading(true)
    try {
      const updatedUser = await updateProfile(profile)
      setProfile({ name: updatedUser.name, email: updatedUser.email })
      setProfileMessage('Profil berhasil diperbarui.')
      notify('Profil berhasil diperbarui.', 'success')
    } catch (error) {
      setProfileError(error.message || 'Profil gagal diperbarui.')
      notify(error.message || 'Profil gagal diperbarui.', 'error')
    } finally {
      setProfileLoading(false)
    }
  }

  const savePassword = async (event) => {
    event.preventDefault()
    setPasswordError('')
    setPasswordMessage('')
    if (!passwords.currentPassword) {
      setPasswordError('Masukkan password saat ini.')
      return
    }
    if (passwords.newPassword.length < 6) {
      setPasswordError('Password baru minimal 6 karakter.')
      return
    }
    if (passwords.newPassword !== passwords.confirmation) {
      setPasswordError('Konfirmasi password baru tidak sama.')
      return
    }

    setPasswordLoading(true)
    try {
      await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      })
      setPasswords({ currentPassword: '', newPassword: '', confirmation: '' })
      setPasswordMessage('Password berhasil diganti.')
      notify('Password berhasil diganti.', 'success')
    } catch (error) {
      setPasswordError(error.message || 'Password gagal diganti.')
      notify(error.message || 'Password gagal diganti.', 'error')
    } finally {
      setPasswordLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-7 md:px-6 md:py-10">
      <p className="text-sm text-blue-300">Pengaturan akun</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">Profil</h1>

      <Card className="mt-6">
        <h2 className="text-lg font-bold">Informasi Profil</h2>
        <form className="mt-5 space-y-4" onSubmit={saveProfile} noValidate>
          <Input label="Nama lengkap" name="name" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
          <Input label="Email" name="email" type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
          <p className="text-xs text-slate-500">Peran akun: {user.role}</p>
          {profileError && <p role="alert" className="text-sm text-red-300">{profileError}</p>}
          {profileMessage && <p role="status" className="text-sm text-green-300">{profileMessage}</p>}
          <Button type="submit" disabled={profileLoading}>
            {profileLoading ? <Spinner label="Menyimpan..." size="sm" /> : 'Simpan profil'}
          </Button>
        </form>
      </Card>

      <Card className="mt-5">
        <h2 className="text-lg font-bold">Ganti Password</h2>
        <form className="mt-5 space-y-4" onSubmit={savePassword} noValidate>
          <Input label="Password saat ini" name="currentPassword" type="password" value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} />
          <Input label="Password baru" name="newPassword" type="password" value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} />
          <Input label="Konfirmasi password baru" name="confirmation" type="password" value={passwords.confirmation} onChange={(event) => setPasswords({ ...passwords, confirmation: event.target.value })} />
          {passwordError && <p role="alert" className="text-sm text-red-300">{passwordError}</p>}
          {passwordMessage && <p role="status" className="text-sm text-green-300">{passwordMessage}</p>}
          <Button type="submit" variant="secondary" disabled={passwordLoading}>
            {passwordLoading ? <Spinner label="Memperbarui..." size="sm" /> : 'Ganti password'}
          </Button>
        </form>
        {USE_MOCK && (
          <p className="mt-4 text-xs text-slate-500">Akun dan password disimpan sebagai data mock lokal untuk keperluan demo.</p>
        )}
      </Card>
    </div>
  )
}
