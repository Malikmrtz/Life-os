import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from './ui/Button'

interface Props {
  children: ReactNode
  /** Changing this (for example the route) clears a previous error. */
  resetKey?: string
}

/** Keeps one broken screen from blanking the whole app. Data is stored separately, so it is never at risk here. */
export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Screen crashed:', error, info.componentStack)
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="surface mx-auto mt-10 max-w-md p-6 text-center" role="alert">
        <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-danger/12 text-danger">
          <AlertTriangle size={20} aria-hidden />
        </div>
        <h2 className="text-base font-semibold">This screen hit a problem</h2>
        <p className="mt-1.5 text-sm text-muted">Your data is stored separately and is safe. Reloading usually fixes this.</p>
        <p className="mt-3 break-words rounded-lg bg-bg p-2.5 text-left text-xs text-muted">{this.state.error.message}</p>
        <Button className="mt-4" variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    )
  }
}
