const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.nama,
  email: user.email,
  role: user.role,
  points: user.poin,
})

export default publicUser
