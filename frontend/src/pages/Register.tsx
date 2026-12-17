import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { AuthField, AuthSubmit, BackToJobs } from '../components/AuthForm'
import { registerUser, type RegisterRequest } from '../services/authService'

type Field = keyof RegisterRequest | 'confirmation'
type Errors = Partial<Record<Field | 'form', string>>

function validate({ name, email, password }: RegisterRequest, confirmation: string) {
  const errors: Errors = {}

  if (!name.trim()) errors.name = 'お名前を入力してください。'
  else if (Array.from(name).length > 100) errors.name = 'お名前は100文字以内で入力してください。'

  if (!email) errors.email = 'メールアドレスを入力してください。'
  else if (email.length > 255) errors.email = 'メールアドレスは255文字以内で入力してください。'
  else if (!/^[^\s@.]+(?:\.[^\s@.]+)*@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    errors.email = '有効なメールアドレスを入力してください。'
  }

  const length = Array.from(password).length
  if (!password.trim()) errors.password = 'パスワードを入力してください。'
  else if (length < 15 || length > 128) errors.password = 'パスワードは15文字以上128文字以内で入力してください。'

  if (!confirmation) errors.confirmation = '確認用のパスワードを入力してください。'
  else if (confirmation !== password) errors.confirmation = 'パスワードが一致しません。'

  return errors
}

export default function Register() {
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle')
  const pending = useRef<AbortController | null>(null)
  const submitting = status === 'submitting'

  useEffect(() => () => pending.current?.abort(), [])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const request = {
      name: String(fields.get('name') ?? ''),
      email: String(fields.get('email') ?? '').trim().toLowerCase(),
      password: String(fields.get('password') ?? ''),
    }
    const validation = validate(request, String(fields.get('confirmation') ?? ''))
    setErrors(validation)
    const firstError = Object.keys(validation)[0]
    if (firstError) {
      form.querySelector<HTMLInputElement>(`[name="${firstError}"]`)?.focus()
      return
    }

    const controller = new AbortController()
    pending.current = controller
    setStatus('submitting')
    try {
      const result = await registerUser(request, controller.signal)
      if (controller.signal.aborted) return
      if (result.ok) {
        form.reset()
        setStatus('success')
        return
      }
      setErrors({ [result.field ?? 'form']: result.message })
      if (result.field) {
        const input = form.elements.namedItem(result.field)
        if (input instanceof HTMLInputElement) requestAnimationFrame(() => input.focus())
      }
    } catch {
      if (controller.signal.aborted) return
      setErrors({ form: 'サーバーに接続できませんでした。' })
    } finally {
      pending.current = null
    }
    setStatus('idle')
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        {status === 'success' ? (
          <div role="status" className="py-3 text-center">
            <div className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-indigo-50 text-indigo-600">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-9">
                <path d="m5 12 4.5 4.5L19 7" />
              </svg>
            </div>
            <h1 tabIndex={-1} ref={(title) => title?.focus()} className="text-xl font-bold outline-none sm:text-2xl">
              登録が完了しました。
            </h1>
            <a href="#jobs" className="auth-button mt-8">求人一覧に戻る</a>
            <a href="#login" className="mt-5 inline-block text-sm font-semibold text-indigo-600 hover:underline">
              ログインはこちら
            </a>
          </div>
        ) : (
          <>
            <h1 className="text-center text-2xl font-bold tracking-wide sm:text-[28px]">新規登録</h1>
            <p className="mt-2 text-center text-sm text-slate-500">JobFit Japanのアカウントを作成します</p>
            <form
              noValidate
              method="post"
              aria-busy={submitting}
              onSubmit={handleSubmit}
              onInput={(event) => {
                const field = (event.target as HTMLInputElement).name as Field
                if (errors[field] || errors.form || (field === 'password' && errors.confirmation)) {
                  const next = { ...errors, [field]: undefined, form: undefined }
                  if (field === 'password') delete next.confirmation
                  setErrors(next)
                }
              }}
              className="mt-6 sm:mt-7"
            >
              <fieldset disabled={submitting} className="min-w-0 space-y-4 sm:space-y-5">
                <AuthField name="name" label="お名前" placeholder="山田 太郎" error={errors.name} />
                <AuthField name="email" label="メールアドレス" placeholder="taro@example.com" error={errors.email} />
                <AuthField name="password" label="パスワード" placeholder="15〜128文字で入力" error={errors.password} />
                <AuthField name="confirmation" label="パスワード（確認用）" placeholder="パスワードを再入力" error={errors.confirmation} />
              </fieldset>
              {errors.form && <p role="alert" className="mt-4 text-center text-sm text-rose-700">{errors.form}</p>}
              <AuthSubmit submitting={submitting} label="登録する" pendingLabel="登録中…" />
            </form>
            <BackToJobs />
          </>
        )}
      </section>
    </main>
  )
}
