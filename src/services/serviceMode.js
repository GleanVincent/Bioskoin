export const USE_MOCK = import.meta.env?.VITE_USE_MOCK !== 'false'

export const getResponseData = (request) => request.then((response) => response.data)
