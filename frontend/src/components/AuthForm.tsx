import { useState } from 'react'

interface FieldProps {
  mode?: 'login' | 'register'
  name: 'name' | 'email' | 'password' | 'confirmation'
  label: string
  placeholder: string
  error?: string
}

export function AuthField({ mode = 'register', name, label, placeholder, error }: FieldProps) {
  const isPassword = name === 'password' || name === 'confirmation'
  const [visible, setVisible] = useState(false)
  const id = `${mode}-${name}`
  const autoComplete = mode === 'login'
    ? (isPassword ? 'current-password' : 'username')
    : (isPassword ? 'new-password' : name)
  const type = name === 'email' ? 'email' : isPassword && !visible ? 'password' : 'text'

  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}<span aria-hidden="true" className="ml-1 text-rose-500">*</span>
      </label>
      <div className="relative">
        <svg
          aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
          className="pointer-events-none absolute left-3.5 top-3.5 size-5 text-slate-400"
        >
          {name === 'name' && (
            <>
              <circle cx="12" cy="7.5" r="4" />
              <path d="M4.5 21v-1a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v1" />
            </>
          )}
          {name === 'email' && (
            <>
              <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
              <path d="m3 6 9 7 9-7" />
            </>
          )}
          {isPassword && (
            <>
              <rect x="4.5" y="10" width="15" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" />
            </>
          )}
        </svg>
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`search-field pl-11 placeholder:text-[15px] placeholder:text-slate-500 ${isPassword ? 'pr-12' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={`${label}を${visible ? '非表示にする' : '表示する'}`}
            aria-controls={id}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-slate-500 hover:text-indigo-600 focus-visible:outline-offset-[-4px]"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="size-5">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {visible && <path d="m3 3 18 18" />}
            </svg>
          </button>
        )}
      </div>
      {error && <p role="alert" id={`${id}-error`} className="mt-1.5 text-sm text-rose-700">{error}</p>}
    </div>
  )
}

interface SubmitProps {
  submitting: boolean
  label: string
  pendingLabel: string
}

export function AuthSubmit({ submitting, label, pendingLabel }: SubmitProps) {
  return (
    <button type="submit" disabled={submitting} className="auth-button mt-6 sm:mt-7">
      {submitting && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/50 border-t-white motion-reduce:animate-none" />}
      {submitting ? pendingLabel : label}
    </button>
  )
}

export function BackToJobs() {
  return (
    <div className="mt-5 text-center">
      <a href="#jobs" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 hover:underline">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
          <path d="M20 12H4m6-6-6 6 6 6" />
        </svg>
        求人一覧に戻る
      </a>
    </div>
  )
}
