import type { Job, JobMatch, JobRequest } from '../types/job'
import { requestWithCsrf } from './csrf'

const adminJobs = '/api/admin/jobs'

export class JobApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function checkStatus(response: Response, expected: number) {
  if (response.status === expected) return
  const body = await response.json().catch(() => null)
  const message = response.status < 500 && typeof body?.message === 'string' && body.message
    ? body.message
    : '求人情報の処理に失敗しました。もう一度お試しください。'
  throw new JobApiError(response.status, message)
}

async function getJobs(path: string, signal: AbortSignal): Promise<Job[]> {
  const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', signal })
  await checkStatus(response, 200)

  const jobs: Job[] = await response.json()
  if (!Array.isArray(jobs)) {
    throw new Error('求人情報の形式が正しくありません')
  }

  return jobs
}

export function fetchJobs(signal: AbortSignal) {
  return getJobs('/api/jobs', signal)
}

export async function fetchMatches(signal: AbortSignal): Promise<JobMatch[] | null> {
  const response = await fetch('/api/matches', { credentials: 'same-origin', cache: 'no-store', signal })
  if (response.status === 204) return null
  await checkStatus(response, 200)

  const matches: JobMatch[] = await response.json()
  if (!Array.isArray(matches) || !matches.every(({ jobId, score, matchedSkills, missingSkills, breakdown }) =>
    Number.isInteger(jobId) && Number.isInteger(score) && score >= 0 && score <= 100
    && Array.isArray(matchedSkills) && Array.isArray(missingSkills)
    && [...matchedSkills, ...missingSkills].every((skill) => typeof skill === 'string')
    && (breakdown == null || (
      [breakdown.skills, breakdown.experience, breakdown.japanese, breakdown.possiblePoints].every(Number.isFinite)
      && [breakdown.location, breakdown.salary].every((value) => value === null || Number.isFinite(value))
    ))
  )) {
    throw new Error('マッチ情報の形式が正しくありません。')
  }
  return matches
}

export function fetchAdminJobs(signal: AbortSignal) {
  return getJobs(adminJobs, signal)
}

export async function saveJob(job: JobRequest, id?: number) {
  const creating = id === undefined
  const response = await requestWithCsrf(creating ? adminJobs : `${adminJobs}/${id}`, creating ? 'POST' : 'PUT', {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(job),
  })
  await checkStatus(response, creating ? 201 : 200)
}

export async function deleteJob(id: number) {
  const response = await requestWithCsrf(`${adminJobs}/${id}`, 'DELETE')
  await checkStatus(response, 204)
}
