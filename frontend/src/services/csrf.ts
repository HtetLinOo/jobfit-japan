type Options = Omit<RequestInit, 'method' | 'credentials'>

export function postWithCsrf(path: `/api/${string}`, options?: Options) {
  return requestWithCsrf(path, 'POST', options)
}

export async function requestWithCsrf(
  path: `/api/${string}`,
  method: 'POST' | 'PUT' | 'DELETE',
  options: Options = {},
): Promise<Response> {
  const response = await fetch('/api/auth/csrf', {
    credentials: 'same-origin',
    cache: 'no-store',
    signal: options.signal,
  })
  if (!response.ok) throw new Error('CSRFトークンを取得できませんでした。')

  const { token, headerName } = await response.json()
  if (typeof token !== 'string' || !token || typeof headerName !== 'string' || !headerName) {
    throw new Error('CSRFトークンが無効です。')
  }

  const headers = new Headers(options.headers)
  headers.set(headerName, token)
  return fetch(path, { ...options, method, credentials: 'same-origin', headers })
}
