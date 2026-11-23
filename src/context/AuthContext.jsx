import { useState } from 'react'
import { AuthContext } from './authContextStore'
import * as authService from '../services/authService'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(authService.getStoredUser)

  const login = async (email, password) => {
    const session = await authService.login(email, password)
    authService.saveSession(session)
    setUser(session.user)
    return session.user
  }

  const register = async ({ name, email, password }) => {
    const session = await authService.register({ name, email, password })
    authService.saveSession(session)
    setUser(session.user)
    return session.user
  }

  const logout = () => {
    authService.logout()
    setUser(null)
  }

  const updatePoints = (amount) => {
    if (!user || user.points + amount < 0) {
      throw new Error('Saldo poin tidak mencukupi')
    }
    const updatedUser = { ...user, points: user.points + amount }
    authService.updateMockPoints(user.id, updatedUser.points)
    authService.saveCurrentUser(updatedUser)
    setUser(updatedUser)
  }

  const updateProfile = async ({ name, email }) => {
    if (!user) throw new Error('Silakan masuk terlebih dahulu')
    const updatedUser = await authService.updateProfile(user.id, { name, email })
    authService.saveCurrentUser(updatedUser)
    setUser(updatedUser)
    return updatedUser
  }

  const changePassword = async ({ currentPassword, newPassword }) => {
    if (!user) throw new Error('Silakan masuk terlebih dahulu')
    return authService.changePassword(user.id, { currentPassword, newPassword })
  }

  const value = {
    user,
    role: user?.role || null,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    updatePoints,
    updateProfile,
    changePassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

