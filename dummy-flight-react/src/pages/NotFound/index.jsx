import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="container-px grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-3 text-4xl font-extrabold text-ink">Page not found</h1>
        <p className="mt-3 text-ink-muted">
          The page you're looking for doesn't exist or has moved.
        </p>
        <Link to="/" className="btn-primary mt-8">
          Back to home
        </Link>
      </div>
    </section>
  );
}
