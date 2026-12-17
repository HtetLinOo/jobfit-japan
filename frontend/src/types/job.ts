export interface Job {
  id: number
  companyName: string
  title: string
  location: string
  salary: number
  requiredExperience: number
  japaneseLevel: string
  requiredSkills: string[]
}

export type JobRequest = Omit<Job, 'id'>

export interface JobMatch {
  jobId: number
  score: number
  matchedSkills: string[]
  missingSkills: string[]
  breakdown?: {
    skills: number
    experience: number
    japanese: number
    location: number | null
    salary: number | null
    possiblePoints: number
  } | null
}
