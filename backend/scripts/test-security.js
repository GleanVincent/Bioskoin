import assert from 'node:assert/strict'
import 'dotenv/config'
import app from '../src/app.js'

const main = async () => {
  const server = app.listen(0, '127.0.0.1')
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })
    const baseUrl = `http://127.0.0.1:${server.address().port}/api`

    const injectionResponse = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: { $ne: '' },
        email: { $ne: null },
        password: 'rahasia123',
      }),
    })
    const injectionBody = await injectionResponse.json()
    assert.equal(injectionResponse.status, 400)
    assert.equal(injectionBody.success, false)
    assert.match(injectionBody.message, /^Validasi input gagal:/)
    assert.equal(injectionResponse.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(injectionResponse.headers.get('x-frame-options'), 'SAMEORIGIN')

    const queryInjectionResponse = await fetch(
      `${baseUrl}/movies?genre%5B%24ne%5D=Drama`,
    )
    const queryInjectionBody = await queryInjectionResponse.json()
    assert.equal(queryInjectionResponse.status, 400)
    assert.equal(queryInjectionBody.success, false)
    assert.match(queryInjectionBody.message, /^Validasi input gagal:/)

    for (let attempt = 1; attempt < 20; attempt += 1) {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email', password: 'invalid' }),
      })
      assert.equal(response.status, 400)
    }

    const limitedResponse = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: 'invalid' }),
    })
    const limitedBody = await limitedResponse.json()
    assert.equal(limitedResponse.status, 429)
    assert.equal(limitedBody.success, false)
    assert.equal(limitedBody.data, null)
    console.log('Semua pengujian validasi, helmet, sanitasi, dan rate limit berhasil.')
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
}

main().catch((error) => {
  console.error('Pengujian keamanan gagal:', error)
  process.exitCode = 1
})
