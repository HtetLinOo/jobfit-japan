import { useLayoutEffect, useRef, type ReactNode } from 'react'

interface JobDetailModalProps {
  children: ReactNode
  onDismiss: () => void
}

export default function JobDetailModal({ children, onDismiss }: JobDetailModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const element = dialog.current!
    const { scrollX, scrollY } = window
    const hash = window.location.hash
    element.showModal()
    const close = () => element.close()
    window.addEventListener('hashchange', close)
    return () => {
      window.removeEventListener('hashchange', close)
      element.close()
      if (window.location.hash === hash) window.scrollTo(scrollX, scrollY)
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="job-detail-title"
      onClose={(event) => {
        // Strict Mode can reopen the dialog before the previous close event fires.
        if (!event.currentTarget.open) onDismiss()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/45"
    >
      <div className="flex max-h-[calc(100dvh-3rem)] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-indigo-100 bg-indigo-50/60 px-5 py-3 sm:px-7">
          <h2 id="job-detail-title" className="text-xl font-bold tracking-wide text-indigo-900">求人詳細</h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
            閉じる
          </button>
        </div>
        <div tabIndex={0} className="min-h-0 overflow-y-auto overscroll-contain p-5 [overflow-wrap:anywhere] focus-visible:outline-indigo-600 focus-visible:outline-offset-[-3px] sm:px-7 sm:py-6">
          {children}
        </div>
      </div>
    </dialog>
  )
}
