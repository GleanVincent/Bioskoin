import { mockDelay } from './mockService.js'

export const createMockResourceService = ({ storageKey, idPrefix, initialData }) => {
  const readAll = () => {
    const saved = localStorage.getItem(storageKey)
    if (!saved) return structuredClone(initialData)
    const items = JSON.parse(saved)
    if (!Array.isArray(items)) throw new Error(`Data ${storageKey} tidak valid`)
    return items
  }

  const writeAll = (items) => {
    localStorage.setItem(storageKey, JSON.stringify(items))
  }

  return {
    list: () => mockDelay(readAll()),
    getById: (id) => mockDelay(readAll().find((item) => item.id === id) || null),
    create: (input) => {
      const items = readAll()
      const item = {
        ...input,
        id: `${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }
      items.push(item)
      writeAll(items)
      return mockDelay(item)
    },
    update: (id, input) => {
      const items = readAll()
      const index = items.findIndex((item) => item.id === id)
      if (index < 0) throw new Error('Data yang ingin diubah tidak ditemukan')
      items[index] = { ...items[index], ...input, id }
      writeAll(items)
      return mockDelay(items[index])
    },
    remove: (id) => {
      const items = readAll()
      const nextItems = items.filter((item) => item.id !== id)
      if (nextItems.length === items.length) throw new Error('Data yang ingin dihapus tidak ditemukan')
      writeAll(nextItems)
      return mockDelay({ id, deleted: true })
    },
  }
}
