import { createRouter } from '@tanstack/react-router'
import { NotFound } from './app/NotFound'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: () => (
      <main id="main" className="wrap page">
        <h1>Something went wrong on this page</h1>
        <p className="lead">Nothing you saved is lost. Load the page again.</p>
        <button className="btn" onClick={() => location.reload()}>
          Load again
        </button>
      </main>
    ),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
