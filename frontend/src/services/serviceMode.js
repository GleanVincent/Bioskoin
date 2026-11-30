export const USE_MOCK = import.meta.env?.VITE_USE_MOCK !== 'false'

export const getResponseData = (request) =>
  request.then((response) => {
    const body = response.data
    return body?.success === true && Object.prototype.hasOwnProperty.call(body, 'data')
      ? body.data
      : body
  })
