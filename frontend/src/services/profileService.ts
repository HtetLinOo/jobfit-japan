import { requestWithCsrf } from './csrf'

export const japaneseLevels = ['N1', 'N2', 'N3', 'N4', 'N5']

export interface UserProfile {
  skills: string[]
  experienceYears: number
  japaneseLevel: string
  preferredLocation: string | null
  minMonthlySalary: number | null
}

export class ProfileApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function profileError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null)
  const message = response.status < 500 && typeof body?.message === 'string' && body.message
    ? body.message
    : fallback
  return new ProfileApiError(response.status, message)
}

export async function fetchProfile(signal: AbortSignal): Promise<UserProfile | null> {
  const response = await fetch('/api/profile', { credentials: 'same-origin', cache: 'no-store', signal })
  if (response.status === 204) return null
  if (response.status !== 200) throw await profileError(response, 'プロフィールを取得できませんでした。')

  const profile: UserProfile = await response.json()
  if (!Array.isArray(profile?.skills) || !profile.skills.every((skill) => typeof skill === 'string')
      || !Number.isInteger(profile.experienceYears) || !japaneseLevels.includes(profile.japaneseLevel)
      || (profile.preferredLocation != null && typeof profile.preferredLocation !== 'string')
      || (profile.minMonthlySalary != null && !Number.isInteger(profile.minMonthlySalary))) {
    throw new ProfileApiError(200, 'プロフィールの形式が正しくありません。')
  }
  return profile
}

export async function saveProfile(profile: UserProfile, signal: AbortSignal): Promise<void> {
  const { skills, experienceYears, japaneseLevel, preferredLocation, minMonthlySalary } = profile
  const response = await requestWithCsrf('/api/profile', 'PUT', {
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skills, experienceYears, japaneseLevel, preferredLocation, minMonthlySalary }),
  })
  if (response.status !== 200 && response.status !== 201) {
    throw await profileError(response, 'プロフィールを保存できませんでした。もう一度お試しください。')
  }
}
