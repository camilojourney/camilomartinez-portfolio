# Portfolio — UX Current State

Last updated: 2026-11-30

## Pages Built

### Main Routes (under `(main)` layout)
| Page | Route | Status | Notes |
|------|-------|--------|-------|
| Home | `/` | Built | Stage path and selected projects; see [design system](ux-system.md#layout-and-components) |
| About | `/about` | Built | Bio, background, philosophy, the chat, link to the bookshelf |
| Work | `/projects` | Built | Two shelves: selected projects and other projects |
| Project page | `/projects/[slug]` | Built | One layout for all fifteen project pages |
| App: Fitness Dashboard | `/apps/fitness-dashboard` | Built | Live fitness data |
| App: Accountability Partner | `/apps/accountability-partner` | Built | Weekly habits board. Its Work card opens this page. |
| App: Focus Time | `/apps/focus-time` | Built | App details and macOS download |
| App: Astoria Conquest | `/apps/astoria-conquest` | Built | Finished experiment with final numbers and its own map |
| Blog | `/blog` | Built | No posts yet |
| Blog Post | `/blog/[slug]` | Built | Dynamic blog posts |
| Bookshelf | `/bookshelf` | Built | Book collection |
| Contact | `/contact` | Built | Contact details and the Save my contact popup |
| Connect | `/connect` | Built | Standalone contact card behind a QR code |
| Privacy Policy | `/privacy-policy` | Built | Legal |
| Terms of Service | `/terms-of-service` | Built | Legal |

### Utility Pages
| Page | Route | Status | Notes |
|------|-------|--------|-------|
| Sign In | `/signin` | Built | Owner only, unlinked, kept out of search results |
| Auth Error | `/auth/error` | Built | Where a refused or failed sign-in lands |
| Chat usage | `/chat-usage` | Built | Owner only: what the site assistant spent this week |
| Not Found | any unknown address | Built | The failed evaluation page |

### Forwarded addresses
`/tools` opens Work. `/live-data` and `/whoop-dashboard` open the fitness dashboard. `/projects/accountability-partner` opens the habits board. `/blog/topic/tools` and `/blog/topic/programming` open the blog.

## Known Issues
- No UX crew review has been run yet.

## Not Built / Planned
- None currently. All routes have pages.

## Last Review
- None yet. First `/ux-crew camilomartinez-portfolio` pending.
