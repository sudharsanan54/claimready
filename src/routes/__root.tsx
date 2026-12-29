import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
} from '@tanstack/react-router'
import css from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#E9ECE8' },
      { title: 'ClaimReady' },
    ],
    links: [
      { rel: 'stylesheet', href: css },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
    ],
  }),
  component: Root,
})

function Root() {
  return (
    <html lang="en-IN">
      <head>
        <HeadContent />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to the main part
        </a>
        <p className="notice">
          <span className="wrap">
            Demonstration site. Use invented people only, never real health
            records.
          </span>
        </p>
        <header className="wrap top">
          <Link to="/" className="brand">
            <i aria-hidden="true" />
            ClaimReady
          </Link>
          <nav aria-label="Main">
            <Link to="/claims">Your claims</Link>
          </nav>
        </header>
        <Outlet />
        <Scripts />
      </body>
    </html>
  )
}
