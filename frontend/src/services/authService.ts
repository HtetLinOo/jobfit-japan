import { postWithCsrf } from './csrf'

export interface CurrentUser {
  id: number
  name: string
  email: string
  role: 'USER' | 'ADMIN'
}

export async function getCurrentUser(signal?: AbortSignal): Promise<CurrentUser | null> {
  const response = await fetch('/api/auth/me', {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  })
  if (response.status === 401) return null
  if (response.status !== 200) throw new Error('ログイン状態を確認できませんでした。')

  const { id, name, email, role } = await response.json()
  if (typeof id !== 'number' || typeof name !== 'string' || typeof email !== 'string'
    || (role !== 'USER' && role !== 'ADMIN')) {
    throw new Error('ユーザー情報の形式が正しくありません。')
  }
  return { id, name, email, role }
}

type LoginResult = { ok: true; user: CurrentUser } | { ok: false; message: string }

export async function loginUser(email: string, password: string): Promise<LoginResult> {
  const response = await postWithCsrf('/api/auth/login', {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ email: email.trim(), password }),
  })
  if (response.status === 401) {
    return { ok: false, message: 'メールアドレスまたはパスワードが正しくありません。' }
  }
  if (response.status !== 204) {
    return { ok: false, message: 'ログインできませんでした。もう一度お試しください。' }
  }

  const user = await getCurrentUser()
  if (!user) return { ok: false, message: 'ログイン状態を確認できませんでした。もう一度お試しください。' }
  return { ok: true, user }
}

export async function logoutUser(): Promise<void> {
  const response = await postWithCsrf('/api/auth/logout')
  if (response.status !== 204) throw new Error('ログアウトできませんでした。')
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
}

type RegistrationResult =
  | { ok: true }
  | { ok: false; message: string; field?: keyof RegisterRequest }

export async function registerUser(
  { name, email, password }: RegisterRequest,
  signal: AbortSignal,
): Promise<RegistrationResult> {
  const response = await postWithCsrf('/api/auth/register', {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
    signal,
  })

  if (response.status === 201) return { ok: true }
  if (response.status === 403) {
    return { ok: false, message: 'リクエストを確認できませんでした。もう一度お試しください。' }
  }
  if (response.status === 409) {
    return { ok: false, field: 'email', message: 'このメールアドレスは既に登録されています。' }
  }
  if (response.status === 400) {
    const body = await response.json().catch(() => null)
    const message = typeof body?.message === 'string' && body.message
      ? body.message
      : '入力内容を確認してください。'

    // The API returns a Japanese message without a separate field identifier.
    if (message.includes('メールアドレス')) return { ok: false, field: 'email', message }
    if (message.includes('パスワード')) return { ok: false, field: 'password', message }
    if (message.includes('名前')) return { ok: false, field: 'name', message }
    return { ok: false, message }
  }
  return { ok: false, message: 'サーバーに接続できませんでした。' }
}
