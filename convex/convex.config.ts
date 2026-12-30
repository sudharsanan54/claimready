import auth from '@convex-dev/auth/convex.config.js'
import authGoogle from '@convex-dev/auth/components/google/convex.config.js'
import { defineApp } from 'convex/server'
import { v } from 'convex/values'

const app = defineApp({
  env: {
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
    // The site's address. Google sign-in may only return here.
    SITE_URL: v.string(),
  },
})

app.use(auth)
// Google returns to <CONVEX_SITE_URL>/oauth/google/callback
app.use(authGoogle, {
  httpPrefix: '/oauth/google',
  env: {
    CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
  },
})

export default app
