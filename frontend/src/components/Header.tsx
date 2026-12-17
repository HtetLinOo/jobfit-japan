import type { CurrentUser } from '../services/authService'

interface HeaderProps {
  hash: string
  user: CurrentUser | null | undefined
  loggingOut: boolean
  onLogout: () => void
}

export default function Header({ hash, user, loggingOut, onLogout }: HeaderProps) {
  const admin = user?.role === 'ADMIN'
  const managing = hash === '#admin/jobs'
  const profile = hash === '#profile'
  const searching = !managing && !profile && hash !== '#register' && hash !== '#login'
  const link = 'flex h-full items-center justify-center gap-2 border-b-[3px] border-transparent pt-[3px] text-slate-600 hover:text-indigo-800 aria-[current=page]:border-indigo-600 aria-[current=page]:text-indigo-600 sm:px-2'

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className={`page-width relative flex items-center justify-between gap-2 px-3 min-[420px]:px-4 sm:px-6 ${user ? 'h-[104px] pb-11 md:h-[72px] md:pb-0' : 'h-16 sm:h-[72px]'}`}>
        <a href="#jobs" className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-bold tracking-tight min-[375px]:text-base min-[420px]:gap-2.5 min-[420px]:text-xl sm:text-2xl">
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-lg bg-indigo-600 min-[420px]:size-8 min-[420px]:rounded-[10px] sm:size-9"
          >
            <span className="mb-1 h-2.5 w-[18px] -rotate-45 border-b-[3px] border-l-[3px] border-white" />
          </span>
          <span>JobFit <span className="text-indigo-600">Japan</span></span>
        </a>

        <nav aria-label="メインメニュー" className="flex h-full min-w-0 items-center gap-2 whitespace-nowrap text-xs font-semibold min-[375px]:gap-3 min-[375px]:text-sm sm:gap-5 sm:text-base">
          <div className={user ? 'absolute inset-x-0 bottom-0 grid h-11 grid-cols-2 text-sm sm:text-base md:contents' : 'contents'}>
            <a href="#keyword" aria-current={searching ? 'page' : undefined} className={link}>
              <span className={`search-icon ${user ? '' : 'hidden min-[480px]:block'}`} aria-hidden="true" />
              求人検索
            </a>
            {user?.role === 'USER' && (
              <a href="#profile" aria-current={profile ? 'page' : undefined} className={link}>
                <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                  <rect x="2" y="4" width="20" height="16" rx="3" />
                  <circle cx="8.5" cy="10" r="2" />
                  <path d="M5 16a3.6 3.6 0 0 1 7 0m3-6h4m-4 4h3" />
                </svg>
                プロフィール
              </a>
            )}
            {admin && (
              <a href="#admin/jobs" aria-current={managing ? 'page' : undefined} className={link}>
                <span className="work-icon block" aria-hidden="true" />
                求人管理
              </a>
            )}
          </div>
          {user === undefined ? (
            <span role="status" className="h-8 w-28 rounded-lg bg-slate-100 sm:w-48">
              <span className="sr-only">ログイン状態を確認中</span>
            </span>
          ) : user ? (
            <>
              <span className="flex min-w-0 items-center gap-1 text-slate-700 sm:gap-2" title={user.name}>
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600 sm:size-8">
                  <svg aria-hidden="true" className="size-3.5 sm:size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <circle cx="12" cy="7.5" r="4" />
                    <path d="M4.5 21v-1a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v1" />
                  </svg>
                </span>
                <span className="line-clamp-2 min-w-0 max-w-52 whitespace-normal text-balance break-words leading-tight sm:block sm:truncate">
                  {user.name}
                </span>
              </span>
              <button
                type="button"
                disabled={loggingOut}
                onClick={onLogout}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg text-indigo-600 transition-colors hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60 min-[480px]:border min-[480px]:border-indigo-200 min-[480px]:px-3 sm:h-11 sm:px-4"
              >
                <svg aria-hidden="true" className="hidden size-5 sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m5-13 5 5-5 5m5-5H9" />
                </svg>
                {loggingOut ? 'ログアウト中…' : 'ログアウト'}
              </button>
            </>
          ) : (
            <>
              <a href="#login" aria-current={hash === '#login' ? 'page' : undefined} className={link}>
                ログイン
              </a>
              <a
                href="#register"
                aria-current={hash === '#register' ? 'page' : undefined}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-2 text-white transition-colors hover:bg-indigo-700 active:bg-indigo-800 min-[375px]:px-3 sm:h-11 sm:px-5"
              >
                <svg aria-hidden="true" className="hidden size-5 sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <circle cx="9" cy="7.5" r="3.5" />
                  <path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M19 7v6m-3-3h6" />
                </svg>
                新規登録
              </a>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
