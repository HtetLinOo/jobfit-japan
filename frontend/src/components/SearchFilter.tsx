import type { SubmitEvent } from 'react'

export interface SearchCriteria {
  keyword: string
  location: string
  skill: string
}

interface SearchFilterProps {
  locations: string[]
  skills: string[]
  onSearch: (criteria: SearchCriteria | null) => void
}

export default function SearchFilter({ locations, skills, onSearch }: SearchFilterProps) {
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    onSearch({
      keyword: String(fields.get('keyword') ?? '').trim(),
      location: String(fields.get('location') ?? ''),
      skill: String(fields.get('skill') ?? ''),
    })
  }

  return (
    <form
      role="search"
      aria-label="求人検索"
      onSubmit={handleSubmit}
      onReset={() => onSearch(null)}
      className="panel grid grid-cols-1 items-end gap-4 p-4 min-[384px]:grid-cols-2 sm:grid-cols-[1.5fr_1fr_1fr] sm:p-6 lg:grid-cols-[1.5fr_1fr_1fr_auto]"
    >
      <div className="col-span-full sm:col-span-1">
        <label htmlFor="keyword" className="field-label">キーワード</label>
        <input
          id="keyword"
          name="keyword"
          type="search"
          placeholder="職種・会社名・スキルなど"
          className="search-field scroll-mt-24 placeholder:text-slate-500"
        />
      </div>

      <div className="min-w-0">
        <label htmlFor="location" className="field-label">勤務地</label>
        <select id="location" name="location" className="search-field">
          <option value="">すべて</option>
          {locations.map((location) => (
            <option key={location} value={location}>{location}</option>
          ))}
        </select>
      </div>

      <div className="min-w-0">
        <label htmlFor="skill" className="field-label">スキル</label>
        <select id="skill" name="skill" className="search-field">
          <option value="">すべて</option>
          {skills.map((skill) => (
            <option key={skill} value={skill}>{skill}</option>
          ))}
        </select>
      </div>

      <div className="col-span-full flex justify-end gap-3 lg:col-span-1">
        <button
          type="submit"
          className="flex h-12 flex-[2] items-center justify-center gap-2.5 rounded-lg bg-indigo-600 px-6 font-semibold text-white transition-colors hover:bg-indigo-700 active:bg-indigo-800 sm:w-32 sm:flex-none"
        >
          <span className="search-icon" aria-hidden="true" />
          検索
        </button>
        <button
          type="reset"
          className="h-12 flex-1 rounded-lg border border-slate-300 px-4 font-semibold text-slate-600 transition-colors hover:bg-slate-50 active:bg-slate-100 sm:w-24 sm:flex-none"
        >
          クリア
        </button>
      </div>
    </form>
  )
}
