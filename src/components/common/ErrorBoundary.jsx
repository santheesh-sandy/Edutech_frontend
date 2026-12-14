import { Component } from "react";
import { ApiError } from "../../api/apiClient";
import { clearFailedRequests } from "../../utils/sharedCache";

// Keeps a rendering error in one section from blanking the whole site.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Page error:", error, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    // Navigating to another page clears the error state
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.retry();
  }

  retry = () => {
    clearFailedRequests();
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    if (error instanceof ApiError) {
      return (
        <section className="page-status-screen" role="alert">
          <div className="container page-status-inner">
            <h1 className="page-status-title">This content could not be loaded</h1>
            <p className="page-status-text">{error.message}</p>
            <div className="page-status-actions">
              <button type="button" className="btn btn-primary" onClick={this.retry}>
                Try again
              </button>
            </div>
          </div>
        </section>
      );
    }
    return (
      <section className="page-status-screen" role="alert">
        <div className="container page-status-inner">
          <h1 className="page-status-title">Something went wrong</h1>
          <p className="page-status-text">
            This page failed to load. It may have been updated since you opened it — reloading usually fixes this.
          </p>
          <div className="page-status-actions">
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a href="/" className="btn btn-secondary">
              Go to homepage
            </a>
          </div>
        </div>
      </section>
    );
  }
}
