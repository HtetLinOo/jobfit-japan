import { useEffect, useState } from 'react'
import CompanyMark from '../components/CompanyMark'
import JobDialog, { type JobAction } from '../components/JobDialog'
import { fetchAdminJobs, JobApiError } from '../services/jobService'
import type { Job } from '../types/job'

interface AdminJobsProps {
  onJobsChanged: () => void
  onSessionExpired: () => void
}

export default function AdminJobs({ onJobsChanged, onSessionExpired }: AdminJobsProps) {
  const [jobs, setJobs] = useState<Job[]>()
  const [loadError, setLoadError] = useState('')
  const [revision, setRevision] = useState(0)
  const [action, setAction] = useState<JobAction | null>(null)
  const [notice, setNotice] = useState<{ message: string; error: boolean }>()

  useEffect(() => {
    const controller = new AbortController()
    fetchAdminJobs(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setJobs(data)
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error instanceof JobApiError && error.status === 401) {
          onSessionExpired()
          return
        }
        setLoadError(error instanceof JobApiError ? error.message : '求人情報を取得できませんでした。')
      })
    return () => controller.abort()
  }, [revision, onSessionExpired])

  function reload() {
    setLoadError('')
    setJobs(undefined)
    setRevision((value) => value + 1)
  }

  function openDialog(next: JobAction) {
    setNotice(undefined)
    setAction(next)
  }

  function handleChange(message: string, error = false) {
    setAction(null)
    setNotice({ message, error })
    reload()
    onJobsChanged()
  }

  return (
    <main className="page-width w-full pb-12">
      <div className="flex items-center justify-between gap-2 pb-5 pt-8 sm:pb-7 sm:pt-12">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-2xl font-bold tracking-wide sm:text-3xl">求人管理</h1>
          {jobs && (
            <p className="text-sm text-slate-600 sm:text-base">
              全 <strong className="text-xl tabular-nums text-indigo-600 sm:text-2xl">{jobs.length}</strong> 件
            </p>
          )}
        </div>
        <button type="button" disabled={!jobs} onClick={() => openDialog({ type: 'create' })}
          className="job-button shrink-0 bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 active:bg-indigo-800">
          <span className="text-xl font-normal leading-none">＋</span> 求人を追加
        </button>
      </div>

      {notice && (
        <p role={notice.error ? 'alert' : 'status'}
          className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium ${notice.error
            ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
          {notice.message}
        </p>
      )}
      {loadError ? (
        <div className="panel px-4 py-12 text-center">
          <p role="alert" className="text-rose-700">{loadError}</p>
          <button type="button" className="job-button mt-4 border border-indigo-200 text-indigo-700 hover:bg-indigo-50" onClick={reload}>
            再読み込み
          </button>
        </div>
      ) : !jobs ? (
        <p role="status" className="panel flex items-center justify-center gap-3 py-14 text-sm text-slate-600">
          <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600 motion-reduce:animate-none" />
          求人情報を読み込んでいます…
        </p>
      ) : jobs.length === 0 ? (
        <p role="status" className="panel px-4 py-14 text-center text-slate-600">現在、登録されている求人はありません。</p>
      ) : (
        <div className="job-table-wrap">
          <table aria-label="求人管理" className="job-table w-full table-fixed text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="w-[27%]">会社名</th>
                <th scope="col" className="w-[22%]">職種</th>
                <th scope="col">勤務地</th>
                <th scope="col" className="w-36 text-right lg:w-40">月給</th>
                <th scope="col" className="w-44 text-center lg:w-52">操作</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td className="col-span-2">
                    <div className="flex items-center gap-3 font-semibold">
                      <CompanyMark job={job} small />
                      {job.companyName}
                    </div>
                  </td>
                  <td className="col-span-2 font-medium max-[899px]:text-lg max-[899px]:font-bold">{job.title}</td>
                  <td className="text-slate-600">
                    <span className="detail-label min-[900px]:hidden" aria-hidden="true">勤務地</span>
                    {job.location}
                  </td>
                  <td className="font-bold tabular-nums text-indigo-600 min-[900px]:text-right">
                    <span className="detail-label min-[900px]:hidden" aria-hidden="true">月給</span>
                    {job.salary.toLocaleString('ja-JP')} 円
                  </td>
                  <td className="col-span-2 max-[899px]:mt-1 max-[899px]:border-t max-[899px]:border-slate-100 max-[899px]:pt-3">
                    <div className="flex justify-center gap-2">
                      <button type="button" className="job-action border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        onClick={() => openDialog({ type: 'edit', job })}>
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="size-4">
                          <path d="m4 16 12.7-12.7a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8L8 20l-5 1 1-5Zm10-10 4 4" />
                        </svg>
                        編集
                      </button>
                      <button type="button" className="job-action border-rose-200 text-rose-700 hover:bg-rose-50"
                        onClick={() => openDialog({ type: 'delete', job })}>
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                          <path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7" />
                        </svg>
                        削除
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {action && (
        <JobDialog action={action} onCancel={() => setAction(null)} onComplete={handleChange} onSessionExpired={onSessionExpired} />
      )}
    </main>
  )
}
