import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface State { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("UI error boundary caught:", error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center p-8 text-center">
        <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-ref-ink bg-ref-pink text-ref-ink shadow-soft">
          <AlertTriangle className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px]">Something went wrong</h1>
        <p className="mt-2 text-sm font-semibold leading-[1.6] text-fg">An unexpected error occurred. Your work is auto-saved. Try reloading the page.</p>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => this.setState({ error: null })} variant="outline">Try again</Button>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </div>
      </div>
    );
  }
}
