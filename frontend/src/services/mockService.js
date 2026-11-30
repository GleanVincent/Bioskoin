export const mockDelay = (result, delay = 250) =>
  new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(result)), delay)
  })

export const findById = (items, id) => items.find((item) => item.id === id)
