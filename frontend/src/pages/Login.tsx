import { useRef, useState, type SubmitEvent } from 'react'
import { AuthField, AuthSubmit, BackToJobs } from '../components/AuthForm'
import { loginUser, type CurrentUser } from '../services/authService'

interface LoginProps {
  onSuccess: (user: CurrentUser) => void
}

interface Errors {
  email?: string
  password?: string
  form?: string
}

export default function Login({ onSuccess }: LoginProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    const validation: Errors = {}
    if (!email) validation.email = 'メールアドレスを入力してください。'
    if (!password) validation.password = 'パスワードを入力してください。'
    setErrors(validation)
    if (validation.email || validation.password) {
      const field = form.elements.namedItem(validation.email ? 'email' : 'password')
      if (field instanceof HTMLInputElement) field.focus()
      return
    }

    pending.current = true
    setSubmitting(true)
    try {
      const result = await loginUser(email, password)
      if (result.ok) {
        form.reset()
        onSuccess(result.user)
      } else {
        setErrors({ form: result.message })
      }
    } catch {
      setErrors({ form: 'サーバーに接続できませんでした。' })
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1 className="text-center text-2xl font-bold tracking-wide sm:text-[28px]">ログイン</h1>
        <p className="mt-2 text-center text-sm text-slate-500">JobFit Japanのアカウントでログイン</p>
        <form
          noValidate
          method="post"
          aria-busy={submitting}
          onSubmit={handleSubmit}
          onInput={(event) => {
            const field = (event.target as HTMLInputElement).name
            setErrors((previous) => ({ ...previous, [field]: undefined, form: undefined }))
          }}
          className="mt-6 sm:mt-7"
        >
          <fieldset disabled={submitting} className="min-w-0 space-y-4 sm:space-y-5">
            <AuthField mode="login" name="email" label="メールアドレス" placeholder="taro@example.com" error={errors.email} />
            <AuthField mode="login" name="password" label="パスワード" placeholder="パスワードを入力" error={errors.password} />
          </fieldset>
          {errors.form && <p role="alert" className="mt-4 text-center text-sm text-rose-700">{errors.form}</p>}
          <AuthSubmit submitting={submitting} label="ログイン" pendingLabel="ログイン中..." />
        </form>
        <div className="mt-5 border-b border-slate-100 pb-5 text-center">
          <a href="#register" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 hover:underline">
            新規登録はこちら
          </a>
        </div>
        <BackToJobs />
      </section>
    </main>
  )
}
