import { Component, type ErrorInfo, type ReactNode } from 'react'

type ErrorBoundaryProps = {
  /** Rendered instead of the children after an error; `reset` mounts them again. */
  fallback: (props: { error: Error; reset: () => void }) => ReactNode
  /** The boundary resets by itself when any of these change (for example a new dataset). */
  resetKeys?: readonly unknown[]
  children: ReactNode
}

type ErrorBoundaryState = { error: Error | null; keys: readonly unknown[] | undefined }

const changed = (a: readonly unknown[] = [], b: readonly unknown[] = []) =>
  a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]))

/**
 * Keeps a failing part of the page (the 3D view, the charts) from taking the whole
 * dashboard down. Also catches lazy chunks that fail to download.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, keys: this.props.resetKeys }

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): Partial<ErrorBoundaryState> | null {
    if (!changed(props.resetKeys, state.keys)) return null
    return { keys: props.resetKeys, error: null }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    return error ? this.props.fallback({ error, reset: this.reset }) : this.props.children
  }
}
