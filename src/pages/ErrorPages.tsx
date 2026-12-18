import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="wrap page">
      <section className="error-page" aria-labelledby="err-404">
        <p className="error-code" aria-hidden>404</p>
        <h1 id="err-404">This page is not here</h1>
        <p>
          The link may be old or the address may have a typo. Try the home page, our vehicles,
          or send us a message.
        </p>
        <div className="error-actions">
          <Link to="/" className="btn btn-accent">Go to home page</Link>
          <Link to="/vehicles" className="btn btn-ghost">Browse vehicles</Link>
          <Link to="/feedback" className="btn btn-ghost">Contact us</Link>
        </div>
      </section>
    </main>
  );
}

export function ForbiddenPage() {
  return (
    <main className="wrap page">
      <section className="error-page" aria-labelledby="err-403">
        <p className="error-code" aria-hidden>403</p>
        <h1 id="err-403">You do not have access to this page</h1>
        <p>
          This area is for administrators. If you are signed in as a customer, open your own
          dashboard instead.
        </p>
        <div className="error-actions">
          <Link to="/dashboard" className="btn btn-accent">Open my dashboard</Link>
          <Link to="/" className="btn btn-ghost">Go to home page</Link>
        </div>
      </section>
    </main>
  );
}

export function ServerErrorPage({ detail }: { detail?: string }) {
  return (
    <main className="wrap page">
      <section className="error-page" aria-labelledby="err-500">
        <p className="error-code" aria-hidden>500</p>
        <h1 id="err-500">Something went wrong</h1>
        <p>
          The server could not complete your request. Wait a moment and try again. If it keeps
          failing, contact Ayyan Motors.
        </p>
        <div className="error-actions">
          <button type="button" className="btn btn-accent" onClick={() => window.location.reload()}>Try again</button>
          <Link to="/" className="btn btn-ghost">Go to home page</Link>
          <Link to="/feedback" className="btn btn-ghost">Contact us</Link>
        </div>
        {detail ? <p className="error-detail">{detail}</p> : null}
      </section>
    </main>
  );
}

/* Catches render errors so a broken screen shows a useful page instead of a blank page. */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ui] Render error:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <ServerErrorPage detail={this.state.error.message} />;
    }
    return this.props.children;
  }
}
