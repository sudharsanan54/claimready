# Runbook

| What    | Address                                                                                                        |
| ------- | -------------------------------------------------------------------------------------------------------------- |
| Site    | https://claimready-india.netlify.app (public)                                                                  |
| Netlify | [claimready-india](https://app.netlify.com/projects/claimready-india). `claimready` was taken                  |
| Backend | https://confident-spider-121.convex.cloud (production). HTTP address: https://confident-spider-121.convex.site |

## First setup

Secrets go only into the page named here. Never into chat, a file or an issue.

1. **Convex:** at [dashboard.convex.dev](https://dashboard.convex.dev), create a project named `claimready` on the free plan, in the US region (others cost 30% more). Open its **production** deployment and note the two addresses ending in `.convex.cloud` and `.convex.site`. They are not secret.
2. **Google:** in [Google Cloud Console](https://console.cloud.google.com/auth/clients), create a project and fill in the consent screen (External). Create an OAuth client of type **Web application** with the return address `https://confident-spider-121.convex.site/oauth/google/callback`.
3. **Convex, production, Environment Variables:** add `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`, and `SITE_URL` set to `https://claimready-india.netlify.app`, with no slash at the end.
4. **Deploy key:** in Convex production settings, generate a **production deploy key**. It starts with `prod:`; a key made with Development selected starts with `dev:` and is refused. Save it in GitHub under **Settings, Secrets and variables, Actions** as `CONVEX_DEPLOY_KEY`.
5. Merge to `main`. The backend deploys. The site finds it through `VITE_CONVEX_URL` in `netlify.toml`.
6. Run **Release the site** once. It creates the `release` branch.
7. **Netlify:** link the project to this repository, with `release` as the production branch. This starts the first release.
8. The Netlify team shows new sites only to its members. Make this project public when it is ready to be seen.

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

| Sign                                 | Look at                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------- |
| "We can't reach ClaimReady"          | Convex status, then the free plan's usage page                              |
| Google shows `redirect_uri_mismatch` | The return address in the Google client                                     |
| Sign-in fails before Google opens    | `SITE_URL` in Convex must match the site exactly                            |
| Live tests report a blocked script   | Netlify changed its badge. See [decision 4](decisions/004-netlify-badge.md) |
| Blank page after a release           | Browser console for a blocked script, then roll back                        |
| Backend deploy fails                 | A missing environment variable or `CONVEX_DEPLOY_KEY`                       |
