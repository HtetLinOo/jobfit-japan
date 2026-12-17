import { useEffect, useState } from 'react'
import tokyo from '../assets/tokyo.png'
import JobCard from '../components/JobCard'
import SearchFilter, { type SearchCriteria } from '../components/SearchFilter'
import { fetchJobs, fetchMatches, JobApiError } from '../services/jobService'
import type { Job, JobMatch } from '../types/job'

interface JobListProps {
  revision: number
  matchUserId?: number
  profileRevision: number
  onSessionExpired: () => void
}

interface MatchResult {
  userId: number
  profileRevision: number
  matches: Map<number, JobMatch> | null | 'error'
}

function filterJobs(jobs: Job[], criteria: SearchCriteria | null) {
  if (!criteria) return jobs

  const keyword = criteria.keyword.normalize('NFKC').toLowerCase()

  return jobs.filter((job) => {
    const fields = [job.title, job.companyName, job.location, ...job.requiredSkills]
    const matchesKeyword = fields.some((field) =>
      field.normalize('NFKC').toLowerCase().includes(keyword)
    )
    const matchesLocation = !criteria.location || job.location === criteria.location
    const matchesSkill = !criteria.skill || job.requiredSkills.includes(criteria.skill)

    return matchesKeyword && matchesLocation && matchesSkill
  })
}

export default function JobList({ revision, matchUserId, profileRevision, onSessionExpired }: JobListProps) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [appliedCriteria, setAppliedCriteria] = useState<SearchCriteria | null>(null)
  const [matchResult, setMatchResult] = useState<MatchResult>()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function loadJobs() {
      try {
        const data = await fetchJobs(signal)
        if (!signal.aborted) {
          setJobs(data)
          setStatus('success')
        }
      } catch {
        if (!signal.aborted) {
          setJobs([])
          setStatus('error')
        }
      }
    }

    loadJobs()
    return () => controller.abort()
  }, [revision])

  useEffect(() => {
    if (matchUserId === undefined) {
      setMatchResult(undefined)
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    fetchMatches(signal)
      .then((data) => {
        if (signal.aborted) return
        const matches = data && new Map(data.map((match) => [match.jobId, match]))
        setMatchResult({ userId: matchUserId, profileRevision, matches })
      })
      .catch((error) => {
        if (signal.aborted) return
        if (error instanceof JobApiError && error.status === 401) return onSessionExpired()
        setMatchResult({ userId: matchUserId, profileRevision, matches: 'error' })
      })
    return () => controller.abort()
  }, [matchUserId, profileRevision, onSessionExpired])

  const matches = matchResult && matchResult.userId === matchUserId && matchResult.profileRevision === profileRevision
    ? matchResult.matches
    : undefined
  const locations = [...new Set(jobs.map((job) => job.location))]
  const skills = [...new Set(jobs.flatMap((job) => job.requiredSkills))].sort()
  const visibleJobs = filterJobs(jobs, appliedCriteria)

  return (
    <main className="page-width pb-12">
      <div className="relative flex h-24 items-end gap-3 overflow-hidden pb-5 sm:h-32 sm:gap-5 sm:pb-7">
        <h1 className="text-2xl font-bold tracking-wide sm:text-3xl">求人一覧</h1>
        {status === 'success' && (
          <p role="status" className="text-sm text-slate-600 sm:text-base">
            全 <strong className="text-xl text-indigo-600 sm:text-2xl">{visibleJobs.length}</strong> 件
          </p>
        )}
        <img
          src={tokyo}
          alt=""
          className="absolute bottom-0 right-0 w-[43%] max-w-[380px] translate-y-[8%] mix-blend-multiply brightness-105 hue-rotate-[25deg]"
        />
      </div>

      <SearchFilter locations={locations} skills={skills} onSearch={setAppliedCriteria} />

      {matches === null && (
        <p role="status" className="mt-5 rounded-xl bg-purple-50 px-4 py-3 text-sm text-purple-900">
          <a href="#profile" className="font-semibold underline underline-offset-4 hover:text-purple-700">プロフィールを登録</a>
          すると、求人ごとのマッチ率を確認できます。
        </p>
      )}
      {matches === 'error' && (
        <p role="status" className="mt-5 text-sm text-slate-600">マッチ率を取得できませんでした。</p>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 sm:mt-6 lg:grid-cols-2 lg:gap-6">
        {status === 'loading' && (
          <p role="status" className="col-span-full py-10 text-center text-slate-600">
            求人情報を読み込んでいます…
          </p>
        )}
        {status === 'error' && (
          <p role="alert" className="col-span-full py-10 text-center text-rose-700">
            求人情報を取得できませんでした。しばらくしてからページを再読み込みしてください。
          </p>
        )}
        {status === 'success' && visibleJobs.length === 0 && (
          <p role="status" className="col-span-full py-10 text-center text-slate-600">
            {jobs.length === 0
              ? '現在、掲載中の求人はありません。'
              : '条件に一致する求人がありません。検索条件を変更してください。'}
          </p>
        )}
        {visibleJobs.map((job) => (
          <JobCard key={job.id} job={job} match={matches instanceof Map ? matches.get(job.id) : undefined} />
        ))}
      </div>
    </main>
  )
}
