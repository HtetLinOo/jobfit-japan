import type { JobMatch } from '../types/job'

function SkillTags({ label, skills, color }: { label: string; skills: string[]; color: string }) {
  return (
    <div className="mt-3">
      <dt className="font-medium text-slate-600">{label}</dt>
      <dd className="mt-1.5">
        {skills.length === 0 ? <span className="text-slate-500">なし</span> : (
          <ul className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <li key={skill} className={`min-w-0 rounded-md px-3 py-1 font-medium ${color}`}>{skill}</li>
            ))}
          </ul>
        )}
      </dd>
    </div>
  )
}

function ScoreBreakdown({ breakdown }: { breakdown: NonNullable<JobMatch['breakdown']> }) {
  const points = [
    ['スキル', breakdown.skills],
    ['経験年数', breakdown.experience],
    ['日本語レベル', breakdown.japanese],
    ['希望勤務地', breakdown.location],
    ['希望最低月給', breakdown.salary],
  ] as const

  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="mb-2 font-semibold">獲得点数（{breakdown.possiblePoints}点満点）</p>
      <dl className="space-y-1.5">
        {points.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-medium tabular-nums">
              {value === null ? '対象外' : `${value.toLocaleString('ja-JP', { maximumFractionDigits: 2 })}点`}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function MatchDetails({ match, detailed = false }: { match: JobMatch; detailed?: boolean }) {
  const { score, breakdown, matchedSkills, missingSkills } = match
  const skills = (
    <dl className={detailed ? 'mb-5 grid gap-x-4 sm:grid-cols-2' : undefined}>
      <SkillTags label="一致スキル" skills={matchedSkills} color="bg-green-50 text-green-800" />
      <SkillTags label="不足スキル" skills={missingSkills} color="bg-orange-50 text-orange-800" />
    </dl>
  )
  const points = breakdown && <ScoreBreakdown breakdown={breakdown} />

  return (
    <div className="mt-5 border-t border-slate-100 pt-4 text-sm">
      <div className="flex items-center gap-3 font-semibold text-purple-700">
        <span>マッチ率</span>
        <div
          role="progressbar"
          aria-label="マッチ率"
          aria-valuenow={score}
          className="h-2 flex-1 overflow-hidden rounded-full bg-purple-100"
        >
          <div className="h-full rounded-full bg-purple-600" style={{ width: `${score}%` }} />
        </div>
        <strong className="text-lg tabular-nums">{score}%</strong>
      </div>

      {detailed ? (
        <>
          {skills}
          {points}
        </>
      ) : (
        <details className="group mt-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded py-2 font-semibold text-slate-700 hover:text-purple-700 focus-visible:outline-purple-600 [&::-webkit-details-marker]:hidden">
            マッチの内訳
            <svg aria-hidden="true" className="size-4 group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          {points}
          {skills}
        </details>
      )}
    </div>
  )
}
