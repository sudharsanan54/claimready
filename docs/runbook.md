# Runbook

| What    | Address      |
| ------- | ------------ |
| Site    | Not live yet |
| Backend | Not live yet |

## First setup

Secrets go only into the page named here. Never into chat, a file or an issue.

1. **Convex:** at [dashboard.convex.dev](https://dashboard.convex.dev), sign in and create a project named `claimready` on the free plan, in the US region (others cost 30% more). Open its **production** deployment.
2. Under **Settings, URL & Deploy Key**, note the two addresses ending in `.convex.cloud` and `.convex.site`. They are not secret.
3. **Netlify:** add a new project from this repository. Set the production branch to `release`. Note its address.
4. **Google:** in [Google Cloud Console](https://console.cloud.google.com/auth/clients), create a project, fill in the consent screen (External), then create an OAuth client of type **Web application** with the return address `https://YOUR-NAME.convex.site/oauth/google/callback`.
5. In Convex production, under **Settings, Environment Variables**, add `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET` and `SITE_URL` (the Netlify address, with no slash at the end).
6. In Convex production, generate a **production deploy key**. In GitHub, open **Settings, Secrets and variables, Actions** and save it as `CONVEX_DEPLOY_KEY`.
7. Put the `.convex.cloud` address in `netlify.toml` as `VITE_CONVEX_URL`.

## Deploy

- **Backend:** merge to `main`. GitHub deploys it after the checks pass.
- **Site:** in GitHub, open **Actions, Release the site, Run workflow**. This uses 15 of the 300 monthly Netlify credits, which Export Passport shares. At most 8 releases a month.
- Then run `SITE_URL=https://the-address npm run e2e`.

## Roll back

- **Site:** in Netlify, open **Deploys**, choose an earlier one and select **Publish deploy**.
- **Backend:** revert the change in a pull request and merge it. Database changes are only ever added, so older code keeps working.

## Change a key

- **Google:** add a new client secret, update it in Convex, test sign-in, then delete the old one in Google.
- **Deploy key:** generate a new one in Convex, update the GitHub secret, then delete the old one.

## Something is wrong

| Sign                                 | Look at                                               |
| ------------------------------------ | ----------------------------------------------------- |
| "We can't reach ClaimReady"          | Convex status, then the free plan's usage page        |
| Google shows `redirect_uri_mismatch` | The return address in the Google client               |
| Sign-in fails before Google opens    | `SITE_URL` in Convex must match the site exactly      |
| Blank page after a release           | Browser console for a blocked script, then roll back  |
| Backend deploy fails                 | A missing environment variable or `CONVEX_DEPLOY_KEY` |
