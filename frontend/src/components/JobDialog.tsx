import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { deleteJob, JobApiError, saveJob } from '../services/jobService'
import type { Job, JobRequest } from '../types/job'

export type JobAction = { type: 'create'; job?: never } | { type: 'edit' | 'delete'; job: Job }

interface JobDialogProps {
  action: JobAction
  onCancel: () => void
  onComplete: (message: string, error?: boolean) => void
  onSessionExpired: () => void
}

type Field = keyof JobRequest
type Errors = Partial<Record<Field, string>>

const fields: { name: Field; label: string; placeholder: string }[] = [
  { name: 'companyName', label: '会社名', placeholder: '例：株式会社サンプル' },
  { name: 'title', label: '職種', placeholder: '例：バックエンドエンジニア' },
  { name: 'location', label: '勤務地', placeholder: '例：東京都渋谷区' },
  { name: 'salary', label: '月給（円）', placeholder: '例：350000' },
  { name: 'requiredExperience', label: '必要経験年数', placeholder: '例：0' },
  { name: 'japaneseLevel', label: '日本語レベル', placeholder: '例：N2' },
  { name: 'requiredSkills', label: '必要スキル', placeholder: '例：Java, Spring Boot, PostgreSQL' },
]

function readJob(form: HTMLFormElement) {
  const data = new FormData(form)
  const value = (name: Field) => String(data.get(name) ?? '').trim()
  const errors: Errors = {}

  function wholeNumber(name: 'salary' | 'requiredExperience') {
    const text = value(name).normalize('NFKC')
    const number = Number(text)
    const salary = name === 'salary'
    if (!/^\d+$/.test(text) || number < (salary ? 1 : 0)) {
      errors[name] = salary ? '月給は1円以上の整数で入力してください。' : '必要経験年数は0以上の整数で入力してください。'
    } else if (number > 2_147_483_647) {
      errors[name] = '入力できる数値の上限を超えています。'
    }
    return number
  }

  for (const { name, label } of fields) {
    if (name === 'salary' || name === 'requiredExperience' || name === 'requiredSkills') continue
    if (!value(name)) errors[name] = `${label}を入力してください。`
    else if (value(name).length > 255) errors[name] = `${label}は255文字以内で入力してください。`
  }
  const requiredSkills = [...new Set(value('requiredSkills').split(/[,、，]/).map((skill) => skill.trim()).filter(Boolean))]
  if (!requiredSkills.length) errors.requiredSkills = '必要スキルを1つ以上入力してください。'
  else if (requiredSkills.some((skill) => skill.length > 255)) errors.requiredSkills = '各スキルは255文字以内で入力してください。'

  const job: JobRequest = {
    companyName: value('companyName'),
    title: value('title'),
    location: value('location'),
    salary: wholeNumber('salary'),
    requiredExperience: wholeNumber('requiredExperience'),
    japaneseLevel: value('japaneseLevel'),
    requiredSkills,
  }
  return { job, errors }
}

export default function JobDialog({ action, onCancel, onComplete, onSessionExpired }: JobDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const deleting = action.type === 'delete'
  const editing = action.type === 'edit'
  const title = deleting ? '求人を削除' : editing ? '求人を編集' : '求人を追加'

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    element.querySelector('input')?.focus()
    return () => element.close()
  }, [])

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const form = event.currentTarget
    const draft = deleting ? null : readJob(form)
    if (draft) {
      setErrors(draft.errors)
      const first = fields.find(({ name }) => draft.errors[name])
      if (first) {
        const input = form.elements.namedItem(first.name)
        if (input instanceof HTMLInputElement) input.focus()
        return
      }
    }

    setBusy(true)
    setFailure('')
    try {
      if (deleting) {
        await deleteJob(action.job.id)
        onComplete('求人を削除しました。')
      } else if (draft) {
        await saveJob(draft.job, action.job?.id)
        onComplete(editing ? '求人を更新しました。' : '求人を追加しました。')
      }
    } catch (error) {
      if (error instanceof JobApiError) {
        if (error.status === 401) return onSessionExpired()
        if (error.status === 404) return onComplete(error.message, true)
        setFailure(error.message)
      } else {
        setFailure('サーバーに接続できませんでした。もう一度お試しください。')
      }
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="job-dialog-title" aria-describedby={deleting ? 'job-delete-message' : undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onCancel()
      }}
      className={`m-auto w-[calc(100%-2rem)] overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/45 ${deleting ? 'max-w-md' : 'max-w-2xl'}`}>
      <form noValidate aria-busy={busy} onSubmit={submit} className="flex max-h-[calc(100dvh-3rem)] flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <h2 id="job-dialog-title" className="text-xl font-bold tracking-wide">{title}</h2>
          <button type="button" aria-label="閉じる" onClick={onCancel} disabled={busy}
            className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6">
          {deleting ? (
            <div id="job-delete-message">
              <p className="font-medium">この求人を削除しますか？</p>
              <div className="my-4 rounded-xl bg-slate-50 p-4 [overflow-wrap:anywhere]">
                <p className="text-sm text-slate-600">{action.job.companyName}</p>
                <p className="mt-1 font-bold">{action.job.title}</p>
              </div>
              <p className="text-sm text-slate-600">削除した求人は元に戻せません。</p>
            </div>
          ) : (
            <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5">
              {fields.map(({ name, label, placeholder }) => (
                <div key={name} className={name === 'requiredSkills' ? 'sm:col-span-2' : 'min-w-0'}>
                  <label htmlFor={`job-${name}`} className="field-label">
                    {label}<span aria-hidden="true" className="ml-1 text-rose-500">*</span>
                  </label>
                  <input
                    id={`job-${name}`} name={name} required placeholder={placeholder}
                    defaultValue={name === 'requiredSkills' ? action.job?.requiredSkills.join(', ') : action.job?.[name]}
                    inputMode={name === 'salary' || name === 'requiredExperience' ? 'numeric' : 'text'}
                    list={name === 'japaneseLevel' ? 'job-levels' : undefined}
                    aria-invalid={!!errors[name]}
                    aria-describedby={errors[name] ? `job-${name}-error` : name === 'requiredSkills' ? 'skills-help' : undefined}
                    onInput={() => {
                      if (errors[name]) setErrors({ ...errors, [name]: undefined })
                      if (failure) setFailure('')
                    }}
                    className="search-field placeholder:text-sm placeholder:text-slate-400 aria-[invalid=true]:border-rose-500"
                  />
                  {name === 'requiredSkills' && <p id="skills-help" className="mt-1.5 text-xs text-slate-500">複数のスキルはカンマ（,）で区切ってください。</p>}
                  {errors[name] && <p role="alert" id={`job-${name}-error`} className="mt-1.5 text-sm text-rose-700">{errors[name]}</p>}
                </div>
              ))}
              <datalist id="job-levels">
                {['N1', 'N2', 'N3', 'N4', 'N5'].map((level) => <option key={level} value={level} />)}
              </datalist>
            </fieldset>
          )}
        </div>
        {failure && <p role="alert" className="px-5 pb-4 text-sm text-rose-700 sm:px-7">{failure}</p>}
        <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-4 sm:px-7">
          <button type="button" disabled={busy} onClick={onCancel} className="job-button border border-slate-300 text-slate-700 hover:bg-slate-50">
            キャンセル
          </button>
          <button type="submit" disabled={busy} className={`job-button text-white ${deleting ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
            {busy ? (deleting ? '削除中…' : '保存中…') : deleting ? '削除する' : editing ? '変更を保存' : '追加する'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
