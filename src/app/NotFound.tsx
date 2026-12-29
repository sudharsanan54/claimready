import { Link } from '@tanstack/react-router'

export function NotFound() {
  return (
    <main id="main" className="wrap page">
      <h1>This page is not here</h1>
      <p className="lead">
        The address may be old or mistyped. Start again from the front page.
      </p>
      <Link to="/" className="btn">
        Go to the front page
      </Link>
    </main>
  )
}
