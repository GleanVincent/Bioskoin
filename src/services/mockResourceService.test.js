import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createMockResourceService } from './mockResourceService.js'

describe('mock CRUD resource service', () => {
  afterEach(() => {
    delete globalThis.localStorage
  })

  it('creates, reads, updates, and deletes persisted mock records', async () => {
    const storage = new Map()
    globalThis.localStorage = {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    }
    const repository = createMockResourceService({
      storageKey: 'test-resource',
      idPrefix: 'item',
      initialData: [{ id: 'existing', name: 'Sebelum' }],
    })

    const created = await repository.create({ name: 'Baru' })
    assert.equal(created.name, 'Baru')
    assert.equal((await repository.getById(created.id)).name, 'Baru')

    const updated = await repository.update(created.id, { name: 'Diubah' })
    assert.equal(updated.name, 'Diubah')
    await repository.remove(created.id)
    assert.equal(await repository.getById(created.id), null)
    assert.equal((await repository.list()).length, 1)
  })
})
