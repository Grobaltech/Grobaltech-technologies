import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { failed: boolean; message: string }

export default class ProfessionalProfileErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { failed: true, message: error?.message || 'An unexpected rendering error occurred.' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Professional profile rendering error:', error, info.componentStack)
  }

  render() {
    if (this.state.failed) {
      return <main className="mx-auto min-h-[65vh] max-w-3xl px-4 py-16">
        <section className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">We could not display this profile page</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">The page encountered an unexpected error. Your saved profile information has not been deleted.</p>
          <p className="mt-3 break-words rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{this.state.message}</p>
          <button onClick={() => window.location.reload()} className="mt-5 rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">Reload page</button>
        </section>
      </main>
    }
    return this.props.children
  }
}
