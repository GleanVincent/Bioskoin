import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { getPointHistory, recordPointTransaction } from './bookingService.js'

describe('mock point history', () => {
  afterEach(() => {
    delete globalThis.localStorage
  })

  it('records point credits and debits for the matching user', async () => {
    const storage = new Map()
    globalThis.localStorage = {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    }

    recordPointTransaction({ userId: 'user-1', amount: 125, description: 'Refund tiket' })
    recordPointTransaction({ userId: 'user-1', amount: -50, description: 'Pakai poin' })
    recordPointTransaction({ userId: 'user-2', amount: 300, description: 'User lain' })

    const history = await getPointHistory('user-1')
    assert.equal(history.length, 2)
    assert.deepEqual(history.map((transaction) => transaction.direction).sort(), ['keluar', 'masuk'])
  })
})
