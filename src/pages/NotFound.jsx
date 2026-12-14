export default function NotFound({ onNavigate }) {
  const go = (e, path) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <main className="page-status-screen">
      <div className="container page-status-inner">
        <span className="page-status-code">404</span>
        <h1 className="page-status-title">Page not found</h1>
        <p className="page-status-text">
          The page you're looking for doesn't exist or has moved. Try one of these instead:
        </p>
        <div className="page-status-actions">
          <a href="/" className="btn btn-primary" onClick={(e) => go(e, "/")}>
            Go to homepage
          </a>
          <a href="/courses" className="btn btn-secondary" onClick={(e) => go(e, "/courses")}>
            Browse courses
          </a>
          <a href="/contact-us" className="btn btn-secondary" onClick={(e) => go(e, "/contact-us")}>
            Contact us
          </a>
        </div>
      </div>
    </main>
  );
}
