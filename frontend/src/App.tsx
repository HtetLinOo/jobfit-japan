import { useCallback, useEffect, useState } from 'react'
import Footer from './components/Footer'
import Header from './components/Header'
import AdminJobs from './pages/AdminJobs'
import JobList from './pages/JobList'
import Login from './pages/Login'
import Profile from './pages/Profile'
import Register from './pages/Register'
import { getCurrentUser, logoutUser, type CurrentUser } from './services/authService'

const pageTitles: Record<string, string> = {
  '#login': 'ログイン',
  '#register': '新規登録',
  '#admin/jobs': '求人管理',
  '#profile': 'プロフィール編集',
}

function isAuthPage(hash: string) {
  return hash === '#login' || hash === '#register'
}

function requiredRole(hash: string) {
  if (hash === '#admin/jobs') return 'ADMIN'
  if (hash === '#profile') return 'USER'
}

function isJobsPage(hash: string) {
  return !isAuthPage(hash) && !requiredRole(hash)
}

function App() {
  const [hash, setHash] = useState(window.location.hash)
  const authPage = isAuthPage(hash)
  const role = requiredRole(hash)
  const [visitedJobs, setVisitedJobs] = useState(isJobsPage(hash))
  const [jobsRevision, setJobsRevision] = useState(0)
  const [profileRevision, setProfileRevision] = useState(0)
  // undefined while checking the session, null for a guest.
  const [user, setUser] = useState<CurrentUser | null>()
  const [sessionError, setSessionError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getCurrentUser(controller.signal)
      .then((currentUser) => {
        if (!controller.signal.aborted) setUser(currentUser)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setUser(null)
        setSessionError('ログイン状態を確認できませんでした。')
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    function navigate() {
      setHash(window.location.hash)
      if (isJobsPage(window.location.hash)) setVisitedJobs(true)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    if (window.location.hash !== hash) return
    if (authPage && user) window.location.replace('#jobs')
    if (role && user !== undefined && user?.role !== role) {
      window.location.replace(user ? '#jobs' : '#login')
    }
  }, [authPage, hash, role, user])

  useEffect(() => {
    const title = pageTitles[hash] ?? 'ITエンジニアの求人一覧'
    document.title = `${title} | JobFit Japan`
    if (hash === '#keyword') {
      document.getElementById('keyword')?.focus()
    } else {
      window.scrollTo(0, 0)
    }
  }, [hash])

  const handleSessionExpired = useCallback(() => {
    setUser(null)
    setSessionError('セッションが切れました。もう一度ログインしてください。')
  }, [])

  // The session cookie can change in another tab while a profile is open.
  useEffect(() => {
    if (hash !== '#profile' || user?.role !== 'USER') return
    const controller = new AbortController()
    async function checkAccount() {
      try {
        const current = await getCurrentUser(controller.signal)
        if (controller.signal.aborted) return
        if (!current) handleSessionExpired()
        else if (current.id !== user?.id || current.role !== 'USER') setUser(current)
      } catch {
        // Keep the draft when a temporary network error prevents a session check.
      }
    }
    window.addEventListener('focus', checkAccount)
    return () => {
      controller.abort()
      window.removeEventListener('focus', checkAccount)
    }
  }, [hash, user, handleSessionExpired])

  function handleLogin(currentUser: CurrentUser) {
    setUser(currentUser)
    setSessionError('')
  }

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    setSessionError('')
    try {
      await logoutUser()
      setUser(null)
      window.location.hash = '#jobs'
    } catch {
      setSessionError('ログアウトできませんでした。もう一度お試しください。')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <Header hash={hash} user={user} loggingOut={loggingOut} onLogout={handleLogout} />
      {sessionError && <p role="alert" className="bg-rose-50 p-3 text-center text-sm text-rose-700">{sessionError}</p>}
      {/* Preserve both the draft filters and the last submitted search. */}
      {visitedJobs && (
        <div hidden={!isJobsPage(hash)}>
          <JobList
            revision={jobsRevision}
            matchUserId={user?.role === 'USER' ? user.id : undefined}
            profileRevision={profileRevision}
            onSessionExpired={handleSessionExpired}
          />
        </div>
      )}
      {hash === '#admin/jobs' && user?.role === 'ADMIN' && (
        <AdminJobs onJobsChanged={() => setJobsRevision((version) => version + 1)} onSessionExpired={handleSessionExpired} />
      )}
      {hash === '#profile' && user?.role === 'USER' && (
        <Profile
          key={user.id}
          onSaved={() => setProfileRevision((version) => version + 1)}
          onSessionExpired={handleSessionExpired}
        />
      )}
      {(authPage || role) && user === undefined && (
        <main className="auth-page"><p role="status" className="text-slate-600">読み込み中…</p></main>
      )}
      {user === null && hash === '#login' && <Login onSuccess={handleLogin} />}
      {user === null && hash === '#register' && <Register />}
      <Footer />
    </div>
  )
}

export default App
