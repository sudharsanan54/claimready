import { createFileRoute } from '@tanstack/react-router'
import { NotFound } from '../app/NotFound'

// Pre-built as 404.html, which the host shows for unknown addresses.
export const Route = createFileRoute('/404')({
  head: () => ({ meta: [{ title: 'Page not found | ClaimReady' }] }),
  component: NotFound,
})
