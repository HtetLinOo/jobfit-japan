import { useEffect, useRef, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { fetchProfile, japaneseLevels, ProfileApiError, saveProfile, type UserProfile } from '../services/profileService'

type Field = keyof UserProfile
type Draft = Record<Field, string>
type Errors = Partial<Record<Field | 'form', string>>

function toDraft(profile: UserProfile | null): Draft {
  return {
    skills: profile?.skills.join(', ') ?? '',
    experienceYears: profile?.experienceYears.toString() ?? '',
    japaneseLevel: profile?.japaneseLevel ?? '',
    preferredLocation: profile?.preferredLocation ?? '',
    minMonthlySalary: profile?.minMonthlySalary?.toString() ?? '',
  }
}

function readProfile(draft: Draft) {
  const errors: Errors = {}
  const skills: string[] = []
  const seen = new Set<string>()
  for (const part of draft.skills.split(/[,、，]/)) {
    const skill = part.trim()
    const key = skill.toLowerCase()
    if (skill && !seen.has(key)) {
      seen.add(key)
      skills.push(skill)
    }
  }
  if (skills.some((skill) => skill.length > 255)) errors.skills = '各スキルは255文字以内で入力してください。'

  const experienceYears = Number(draft.experienceYears)
  if (!draft.experienceYears) errors.experienceYears = '経験年数を入力してください。'
  else if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 2_147_483_647) {
    errors.experienceYears = '経験年数は0以上の整数で入力してください。'
  }

  const japaneseLevel = draft.japaneseLevel
  if (!japaneseLevels.includes(japaneseLevel)) errors.japaneseLevel = '日本語レベルを選択してください。'

  const preferredLocation = draft.preferredLocation.trim() || null
  if (preferredLocation && preferredLocation.length > 255) {
    errors.preferredLocation = '希望勤務地は255文字以内で入力してください。'
  }
  const minMonthlySalary = draft.minMonthlySalary ? Number(draft.minMonthlySalary) : null
  if (minMonthlySalary !== null && (!Number.isInteger(minMonthlySalary) || minMonthlySalary < 1 || minMonthlySalary > 2_147_483_647)) {
    errors.minMonthlySalary = '希望最低月給は1円以上の整数で入力してください。'
  }
  return { profile: { skills, experienceYears, japaneseLevel, preferredLocation, minMonthlySalary }, errors }
}

function OptionalLabel() {
  return <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">任意</span>
}

interface ProfileProps {
  onSaved: () => void
  onSessionExpired: () => void
}

export default function Profile({ onSaved, onSessionExpired }: ProfileProps) {
  const [draft, setDraft] = useState<Draft>()
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const pending = useRef<AbortController | null>(null)
  const saving = status === 'saving'

  useEffect(() => {
    const controller = new AbortController()
    fetchProfile(controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) setDraft(toDraft(profile))
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error instanceof ProfileApiError && error.status === 401) return onSessionExpired()
        setLoadError(error instanceof ProfileApiError ? error.message : 'プロフィールを取得できませんでした。')
      })
    return () => {
      controller.abort()
      pending.current?.abort()
    }
  }, [attempt, onSessionExpired])

  function field(name: Field) {
    return {
      id: `profile-${name}`,
      name,
      value: draft?.[name] ?? '',
      className: 'search-field placeholder:text-slate-500 aria-[invalid=true]:border-rose-500',
      'aria-invalid': !!errors[name],
      'aria-describedby': errors[name] ? `profile-${name}-error` : name === 'skills' ? 'profile-skills-help' : undefined,
      onChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
        if (!draft) return
        setDraft({ ...draft, [name]: event.currentTarget.value })
        setErrors({ ...errors, [name]: undefined, form: undefined })
        setStatus('idle')
      },
    }
  }

  function fieldError(name: Field) {
    return errors[name] && <p role="alert" id={`profile-${name}-error`} className="mt-1.5 text-sm text-rose-700">{errors[name]}</p>
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || pending.current) return
    const form = event.currentTarget
    const { profile, errors: validation } = readProfile(draft)
    const salary = form.elements.namedItem('minMonthlySalary')
    if (salary instanceof HTMLInputElement && salary.validity.badInput) {
      validation.minMonthlySalary = '希望最低月給は1円以上の整数で入力してください。'
    }
    setErrors(validation)
    const first = Object.keys(validation)[0]
    if (first) {
      setStatus('idle')
      const input = form.elements.namedItem(first)
      if (input instanceof HTMLElement) input.focus()
      return
    }

    const controller = new AbortController()
    pending.current = controller
    setStatus('saving')
    try {
      await saveProfile(profile, controller.signal)
      if (controller.signal.aborted) return
      setDraft(toDraft(profile))
      setStatus('saved')
      onSaved()
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ProfileApiError && error.status === 401) return onSessionExpired()
      setErrors({ form: error instanceof ProfileApiError ? error.message : '保存できませんでした。通信環境を確認してもう一度お試しください。' })
      setStatus('idle')
    } finally {
      pending.current = null
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card min-w-0 max-w-3xl" aria-labelledby="profile-title">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5 sm:gap-4 sm:pb-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 sm:size-12">
            <svg aria-hidden="true" className="size-6 sm:size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="10" cy="7" r="4" />
              <path d="M2.5 21v-2a5 5 0 0 1 5-5h4m2 3.5 6-6a1.4 1.4 0 0 1 2 0l.5.5a1.4 1.4 0 0 1 0 2l-6 6-3.5 1 1-3.5Z" />
            </svg>
          </span>
          <h1 id="profile-title" className="text-xl font-bold tracking-wide min-[375px]:text-2xl sm:text-[28px]">プロフィール編集</h1>
        </div>

        {loadError ? (
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-rose-700">{loadError}</p>
            <button type="button" className="job-button mt-4 border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
              onClick={() => { setLoadError(''); setAttempt((value) => value + 1) }}>
              再読み込み
            </button>
          </div>
        ) : !draft ? (
          <p role="status" className="py-12 text-center text-sm text-slate-600">プロフィールを読み込んでいます…</p>
        ) : (
          <form noValidate autoComplete="off" aria-busy={saving} onSubmit={handleSubmit} className="mt-5 sm:mt-6">
            <fieldset disabled={saving} className="grid min-w-0 gap-5 sm:grid-cols-2 sm:gap-6">
              <div className="min-w-0 sm:col-span-2">
                <label className="field-label" htmlFor="profile-skills">スキル</label>
                <input {...field('skills')} placeholder="例：Java, Spring Boot, React" />
                <p id="profile-skills-help" className="mt-2 text-xs text-slate-500 sm:text-sm">複数のスキルはカンマ（,）で区切ってください。</p>
                {fieldError('skills')}
              </div>
              <div className="min-w-0">
                <label className="field-label" htmlFor="profile-experienceYears">経験年数</label>
                <input {...field('experienceYears')} type="number" inputMode="numeric" min={0} step={1} required placeholder="例：3" />
                {fieldError('experienceYears')}
              </div>
              <div className="min-w-0">
                <label className="field-label" htmlFor="profile-japaneseLevel">日本語レベル</label>
                <select {...field('japaneseLevel')} required>
                  <option value="">選択してください</option>
                  {japaneseLevels.map((level) => <option key={level} value={level}>{level}</option>)}
                </select>
                {fieldError('japaneseLevel')}
              </div>
              <div className="min-w-0">
                <label className="field-label" htmlFor="profile-preferredLocation">希望勤務地<OptionalLabel /></label>
                <input {...field('preferredLocation')} placeholder="例：東京都" />
                {fieldError('preferredLocation')}
              </div>
              <div className="min-w-0">
                <label className="field-label" htmlFor="profile-minMonthlySalary">希望最低月給（円）<OptionalLabel /></label>
                <input {...field('minMonthlySalary')} type="number" inputMode="numeric" min={1} step={1} placeholder="例：350000" />
                {fieldError('minMonthlySalary')}
              </div>
            </fieldset>
            {errors.form && <p role="alert" className="mt-5 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{errors.form}</p>}
            {status === 'saved' && (
              <p role="status" className="mt-5 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
                <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12 4.5 4.5L19 7" />
                </svg>
                プロフィールを保存しました。
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:pt-6">
              <a href="#jobs" className="job-button border border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 12H4m6-6-6 6 6 6" />
                </svg>
                求人一覧に戻る
              </a>
              <button type="submit" disabled={saving} className="auth-button sm:w-44">
                {saving && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/50 border-t-white motion-reduce:animate-none" />}
                {saving ? '保存中…' : '保存する'}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  )
}
