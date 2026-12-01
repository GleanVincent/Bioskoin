const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API BIOSKOIN aktif',
    data: { status: 'ok' },
  })
}

export default getHealth
