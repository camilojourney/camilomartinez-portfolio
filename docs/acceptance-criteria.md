# Portfolio - Acceptance Criteria

Target URL: https://camilomartinez.co
Local preview: http://localhost:3005

## Structure

Each scenario follows **Given-When-Then**:
- **Given** = starting state
- **When** = user action
- **Then** = what must be true

---

## 1. Board shelf and stage path (AC-001 through AC-010)

Given the home page, selecting any of the five stuck points exposes that stage's advice, project(s) and contact action. Selecting the same point restores the idle hint. The five spheres each point a different way; when motion is allowed they turn on their own. The sphere closest to the mouse follows it, with its vector pointing at the mouse, and the other four move with it; a mouse further than six sphere radii from every sphere steers none. A mouse beside a stretch of the wave makes it vibrate in place and bend toward the mouse, and it settles back when the mouse is out of reach. Where the path runs down the page (phone and tablet widths) the wave answers at 65% of that grip, so it stays clear of the stage text beside it. A finger on a touch screen counts as the mouse: it steers and bends while it is down and for 0.9 seconds after it lifts. The signal and the spheres hold still under reduced motion, and the wave then ignores the mouse and the finger. Each project title under its picture is set like the other headings: the serif, regular weight, subheading size. The line under a title says what the project does, with no year.

Given the Projects page, the shelf shows exactly Invoz, Syncloom, Pilaster, Personal Fitness Analytics System, Job Tracker and Elucy in that order. Each opens its own story and displays the chosen artwork with the board's alt text. Syncloom, Job Tracker and Elucy have a public source mark; no other board entry does. A second shelf, Other projects, lists the earlier case studies, then Accountability Partner, and ends with Data Analytics Portfolio. In every row of both shelves the Open project buttons sit on one line along the bottom of the cards. The small line above each card title names the stuck point or the project's tags and shows no year; a project's own page still shows its dates.

Given any page, its content ends 40px above the footer from a tablet up and 32px on a phone; the last section adds no space of its own. On a phone the footer's Pages and Connect lists sit side by side, each link a 44px target, with the email address on one line.

For each story, compare the rendered dates and Block 8 bullets, all four board sections, picture, alt and source policy against the designated read-only board. Check palette A at 1200px and 390px in light and dark. See [local visual comparisons](playbooks/project-visuals.md).

## 4. Case Study Pages

### AC-011: Syncloom separates the two versions
**Priority:** P0

Given /projects/syncloom loads, the case study distinguishes current revision approval from the first version’s judges.

### AC-012: Elucy distinguishes design from implementation
**Priority:** P0

Given /projects/elucy loads, the decision log is implemented, the project-to-knowledge layer is being designed, and no private source link is offered.

### AC-013: Genpeli case study loads
**Priority:** P1

Given the user navigates to /projects/genpeli
When the page loads
Then "Genpeli" title is visible
And The description covers transcription, clips and captions

### AC-014: Invoz case study loads
**Priority:** P1

Given the user navigates to /projects/invoz-ai
When the page loads
Then "Invoz" title is visible

### AC-015: unsupported projects are omitted
**Priority:** P0

Given the two omitted coaching and retired hybrid-search URLs, both return 404 and neither is a shelf card.

### AC-016: deleted project write-ups are gone
**Priority:** P0

Given the user navigates to /projects/social-media-pipeline, /projects/trading-bot, /projects/ai-content-creator or /projects/rag-system
When the page loads
Then the response is 404

---

## 5. Navigation

### AC-017: Projects index → case study → back
**Priority:** P0

Given the user navigates to /projects
When the user clicks "Open project" on the Syncloom entry
Then the user is on /projects/syncloom
When the user clicks "← Selected projects"
Then the user is on /projects

### AC-017A: The name in the header is the way home
**Priority:** P0

Given the user is on any page other than the home page
Then an arrow sits in front of the name in the header, and clicking the name opens the home page
And on the home page the name has no arrow
And /projects and each project page open close under the header, with no "Back to the stage path" link
And every page's content starts 32px under the header, or 24px on a phone
And a project page's link back to the projects is small, muted and not underlined

### AC-017B: Blog topics
**Priority:** P1

Given the user navigates to /blog
Then what the blog is for is a small note in one typeface: beside the posts on a wide screen, above them on a narrow one
And on a wide screen the topic row starts level with the page title, so the posts are what the page shows first
And a "Filter posts by topic" row offers All and every topic a post names, each with its number of posts
When the user picks a topic
Then the address is /blog/topic/<topic>, that topic is marked as chosen, and only its posts are listed
When the user picks All
Then every post is listed again
And each post shows its topics in the list and on its own page
And a topic no post names is not a page

### AC-018: About page loads
**Priority:** P0

Given the user navigates to /about
When the page loads
Then the page title is "About | Camilo Martinez" and the header reads "Camilo Martinez"
And the page stays at the top instead of scrolling down to its chat
And it does not repeat the home page's opening line, and carries no retired claim (Applied AI Engineer, 46 papers, Astoria)
And the facts sit beside the title, two columns left of the Timeline column below
And Education lists the two degrees as two bullet points
And the story is headed "How did I get here?"

---

## 6. External Links (must resolve)

### AC-019: Retired monitoring link is not offered
**Priority:** P0

Given the work index loads, it does not link to the unconfirmed monitoring deployment.

### AC-020: Invoz link works
**Priority:** P1

Given the user opens https://invoz.io
Then the page loads successfully (HTTP 200 or redirect)

### AC-021: Pilaster link works
**Priority:** P1

Given the user opens https://pilaster.ai
Then the page loads successfully (HTTP 200 or redirect)

### AC-022: Genpeli link works
**Priority:** P1

Given the user opens https://editai.ai
Then the page loads successfully (HTTP 200 or redirect)

### AC-023: Holusight 404 is not linked
**Priority:** P1

Given the user opens https://holusight.com
Then the page returns 404
And the portfolio does not link to that URL

### AC-024: AI Advisor Board link works
**Priority:** P1

Given the user opens https://ai-advisor-board.vercel.app
Then the page loads successfully (HTTP 200)

### AC-025: Job Tracker links to its repository, never to the old demo
**Priority:** P1

Given /projects/job-tracker loads, it links to github.com/camilojourney/job-tracker and not to the stale deployment.

---

## 7. Chatbot

### AC-026: Chatbot renders on about page
**Priority:** P1

Given the user navigates to /about
When the page loads
Then a chat interface or chatbot component is visible

### AC-026A: Chatbot recovers from an unavailable or incomplete response
**Priority:** P1

Given the user opens the chatbot and the chat API is unavailable or its response stream is incomplete
When the user sends a message
Then the chatbot states that the AI service is temporarily unavailable
And it states that Camilo is open to AI evaluation, implementation and deployment roles in NYC, including remote or hybrid teams
And it provides a working email link to juancamilomabe@gmail.com
And it does not display a partial answer or duplicate the fallback message
And it offers to retry the last question without including the failed exchange in conversation history
And the icon-only composer control has the accessible name "Send message"

### AC-026B: Chatbot respects rate-limit cooldowns
**Priority:** P1

Given the chat API responds with a rate limit and a Retry-After value
When the user sends a message
Then the chatbot shows the API's rate-limit guidance
And it disables message submission until the cooldown expires
And it does not offer an immediate retry of the rate-limited question

### AC-026C: Chatbot cancels abandoned or duplicate requests
**Priority:** P1

Given a chat request is in flight
When the user submits the same prompt again or closes the chatbot, including by pressing Escape
Then no duplicate request is sent
And closing the chatbot cancels the in-flight request without leaving an empty assistant message

---

## 8. Responsiveness

### AC-027: Projects page on mobile
**Priority:** P1

Given the viewport is 375x667
When the user navigates to /projects
Then project entries are visible and do not overflow horizontally

### AC-028: About page on mobile
**Priority:** P1

Given the viewport is 375x667
When the user navigates to /about
Then content is visible and does not overflow horizontally

### AC-029: Touch links and controls meet the minimum target
**Priority:** P0

Given a touch viewport of 390x844 or 1024x844
When the user visits the routes covered by the [touch-target acceptance suite](../e2e/acceptance/mobile-link-targets.spec.ts)
Then every visible standalone link and actionable control is at least 44x44 pixels
And inline prose links are excluded from the standalone-link check
And no route overflows horizontally beyond the viewport
