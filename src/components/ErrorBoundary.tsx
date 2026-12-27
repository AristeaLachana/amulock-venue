import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useI18n } from '../i18n'
import { Button, Card } from './ui'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Shown instead of the children after a render error. Must stay trivial: a fallback that throws is caught by this same boundary. */
  fallback: (reset: () => void) => ReactNode
  /** Change it to leave the failed state (AppShell passes the pathname). */
  resetKey?: string
}

interface ErrorBoundaryState {
  failed: boolean
}

/**
 * How many times an ErrorBoundary has started over. A page whose chunk failed to load
 * waits for this to change before importing again — see `lazyPage` in App.tsx.
 */
let resets = 0
export function boundaryResets(): number {
  return resets
}

/**
 * Keeps a render error to one subtree instead of unmounting the whole app to a blank
 * page. React has no hook for this — boundaries are class components.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Unhandled render error', error, info.componentStack)
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    // Moved on from the crashed screen (e.g. navigated): start over.
    if (this.state.failed && prevProps.resetKey !== this.props.resetKey) this.startOver()
  }

  reset = () => this.startOver()

  private startOver() {
    resets += 1
    this.setState({ failed: false })
  }

  render() {
    return this.state.failed ? this.props.fallback(this.reset) : this.props.children
  }
}

// Text inherits the container's colour: ink inside the console's paper Card, cream on the dark full-screen box.
function ErrorBody() {
  const { t } = useI18n()
  return (
    <>
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-error/15">
        <AlertTriangle className="size-7" />
      </div>
      <h1 className="mt-4 text-lg font-bold">{t('error.title')}</h1>
      <p className="mt-2 text-sm opacity-60">{t('error.body')}</p>
    </>
  )
}

function ErrorActions({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      <Button size="lg" onClick={onRetry}>
        {t('common.retry')}
      </Button>
      <Button size="lg" variant="outline" onClick={() => window.location.reload()}>
        {t('error.reload')}
      </Button>
    </div>
  )
}

/**
 * Full-screen: the app failed before (or outside) the console shell. Same dark box as
 * MissingKeyScreen — the paper Card turns grey on the dark page and loses contrast.
 */
export function AppErrorFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-basic px-4 py-10">
      <img src="/logo-full.png" alt="Amulock" className="h-14 w-auto" />
      <div className="w-full max-w-md rounded-card border border-gold/18 bg-surface p-8 text-center text-cream shadow-card">
        <ErrorBody />
        <ErrorActions onRetry={onRetry} />
      </div>
    </div>
  )
}

/** In-page: the shell around it stays usable, so the navigation still works. */
export function PageErrorFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <Card className="p-8 text-center">
      <ErrorBody />
      <ErrorActions onRetry={onRetry} />
    </Card>
  )
}
