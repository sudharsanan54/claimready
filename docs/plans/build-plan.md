# Build plan

The slices come from [section 10 of the design](../design.md#10-build-order). Each is one or more pull requests, and is live before the next starts.

| Slice                  | Done when                                                                                                       | State                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1. Foundation          | A person signs in with Google on the live site                                                                  | Built and tested locally. Needs the accounts in the [runbook](../runbook.md#first-setup) |
| 2. Claims and access   | A claim can be created and opened, every opening is in its history, and tests prove each role sees only its own |                                                                                          |
| 3. Papers              | Checklists by place, private files, the floor line                                                              |                                                                                          |
| 4. Sharing             | Copied invitation links, helper, desk and reviewer access, removal                                              |                                                                                          |
| 5. Dates               | Deadlines, insurer messages, reminders. The rules marked "to confirm" are first read in the original documents  |                                                                                          |
| 6. Appeals             | Templates, approval, Ombudsman dates                                                                            |                                                                                          |
| 7. FHIR                | Import, export, official validator in the checks                                                                |                                                                                          |
| 8. Desk                | Shared claim list and three charts                                                                              |                                                                                          |
| 9. Download and delete | ZIP, full deletion with proof, tested restore                                                                   |                                                                                          |
| 10. Public pages       | Guides, refusal reasons, Tamil, search indexing switched on                                                     |                                                                                          |
| 11. Connection         | Consent messages to TrustDesk, and `docs/integrations.md`                                                       |                                                                                          |
| 12. Review and launch  | Code, security and accessibility reviews, uptime check, Sentry                                                  |                                                                                          |

## Slice 1 checklist

- [x] Front page, sign-in page and 404 page in the approved look
- [x] Convex Auth with Google, up to Google's own page
- [x] Wrappers, and the test that enforces them
- [x] Checks on every push, with a real Convex backend in the browser journey
- [x] Project guide, runbook, decisions, skills
- [ ] Convex, Netlify and Google accounts connected (owner)
- [ ] Backend deployed and first site release
- [ ] Real Google sign-in and sign-out proven on the live site
