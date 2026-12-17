import type { Job } from '../types/job'

const colors = [
  'bg-orange-50 text-orange-700',
  'bg-indigo-50 text-indigo-600',
  'bg-teal-50 text-teal-700',
]

export default function CompanyMark({ job, small = false }: { job: Job; small?: boolean }) {
  const name = job.companyName.replace('株式会社', '').trim() || job.companyName
  const size = small ? 'size-10 rounded-lg text-xl' : 'size-12 rounded-xl text-2xl'

  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center font-bold ${size} ${colors[job.id % colors.length]}`}>
      {Array.from(name)[0]}
    </span>
  )
}
