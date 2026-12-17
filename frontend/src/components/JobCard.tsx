import { useState } from 'react'
import type { Job, JobMatch } from '../types/job'
import CompanyMark from './CompanyMark'
import JobDetailModal from './JobDetailModal'
import MatchDetails from './MatchDetails'

interface JobCardProps {
  job: Job
  match?: JobMatch
}

function JobSummary({ job, match, detailed = false }: JobCardProps & { detailed?: boolean }) {
  const Title = detailed ? 'h3' : 'h2'

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <CompanyMark job={job} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-600">{job.companyName}</p>
            <Title className="mt-1 text-lg font-bold sm:text-xl">{job.title}</Title>
          </div>
        </div>
        <p className="shrink-0 text-indigo-600 sm:text-right">
          <span className="mr-2 text-sm text-slate-600 sm:mr-0 sm:block">月給</span>
          <strong className="text-2xl tabular-nums">
            {job.salary.toLocaleString('ja-JP')}<span className="ml-0.5 text-base">円</span>
          </strong>
        </p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-2 gap-y-3 border-t border-slate-100 pt-4 text-sm font-semibold min-[384px]:grid-cols-[1.55fr_1fr_1fr] sm:text-base">
        <div className="col-span-full min-[384px]:col-span-1">
          <dt className="detail-label">
            <span className="pin-icon" aria-hidden="true" />
            勤務地
          </dt>
          <dd>{job.location}</dd>
        </div>
        <div>
          <dt className="detail-label">
            <span className="work-icon" aria-hidden="true" />
            必要経験年数
          </dt>
          <dd>{job.requiredExperience}年以上</dd>
        </div>
        <div>
          <dt className="detail-label">
            <span className="language-icon" aria-hidden="true" />
            日本語レベル
          </dt>
          <dd>JLPT {job.japaneseLevel}</dd>
        </div>
      </dl>

      {detailed && <p className="mt-5 text-sm font-medium text-slate-600">必須スキル</p>}
      <ul aria-label="必須スキル" className={`flex flex-wrap gap-2 ${detailed ? 'mt-2' : 'mt-5'}`}>
        {job.requiredSkills.map((skill) => (
          <li key={skill} className="min-w-0 rounded-md bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
            {skill}
          </li>
        ))}
      </ul>

      {match && <MatchDetails match={match} detailed={detailed} />}
    </>
  )
}

export default function JobCard({ job, match }: JobCardProps) {
  const [showDetails, setShowDetails] = useState(false)

  return (
    <article className="panel flex min-w-0 flex-col break-words p-5 sm:p-6">
      <JobSummary job={job} match={match} />
      <div className="mt-auto pt-5">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setShowDetails(true)}
          className="job-button w-full border border-indigo-200 bg-indigo-50/60 text-indigo-700 hover:bg-indigo-100"
        >
          詳細を見る
          <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 5 7 7-7 7" />
          </svg>
        </button>
      </div>
      {showDetails && (
        <JobDetailModal onDismiss={() => setShowDetails(false)}>
          <JobSummary job={job} match={match} detailed />
        </JobDetailModal>
      )}
    </article>
  )
}
