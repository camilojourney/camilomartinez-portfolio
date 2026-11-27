# Portfolio - Acceptance Criteria

Target URL: https://camilomartinez.co
Local preview: http://localhost:3005

## Structure

Each scenario follows **Given-When-Then**:
- **Given** = starting state
- **When** = user action
- **Then** = what must be true

---

## 1. Featured Work (Tier 1)

### AC-001: Invoz entry renders
**Priority:** P0

Given /projects loads, the Invoz card has the Swift tag and links to https://invoz.io.

### AC-002: Syncloom entry renders
**Priority:** P0

Given /projects loads, Syncloom describes English or Spanish drafts for review and links to its public repository.

### AC-003: Elucy entry renders
**Priority:** P0

Given /projects loads, Elucy describes the private learning app and links to the supplied Elucy hostname, not a monitoring deployment.

---

## 2. More Projects (Tier 2)

### AC-004: Pilaster entry renders
**Priority:** P1

Given the user navigates to /projects
When the page loads
Then "Pilaster" title is visible

### AC-005: Genpeli entry renders
**Priority:** P1

Given the user navigates to /projects
When the page loads
Then "Genpeli" title is visible
And "Video editing" tag is visible

### AC-006: Job Tracker entry renders
**Priority:** P1

Given the user navigates to /projects
When the page loads
Then "Job Tracker" title is visible

### AC-007: Holusight entry renders
**Priority:** P1

Given the user navigates to /projects
When the page loads
Then "Holusight" title is visible

### AC-008: AI Advisory Board entry renders
**Priority:** P1

Given the user navigates to /projects
When the page loads
Then "AI Advisory Board" title is visible

---

## 3. Deleted / Renamed Projects

### AC-009: Social Media Pipeline is gone
**Priority:** P0

Given the user navigates to /projects
When the page loads
Then "Social Media Pipeline" text is NOT visible anywhere on the page

### AC-010: Chatbot reframed as engineering story
**Priority:** P0

Given the user navigates to /projects
When the page loads
Then "How I Built This Chatbot" title is visible
And "LLM evaluation" is a topic
And "Self-Improving AI Chatbot" is NOT visible as a project title

---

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

### AC-015: Holusight case study loads
**Priority:** P1

Given the user navigates to /projects/holusight
When the page loads
Then "Holusight" title is visible
And no link to holusight.com exists

### AC-016: Social Media Pipeline case study loads
**Priority:** P0

Given the user navigates to /projects/social-media-pipeline
When the page loads
Then "Social Media Pipeline" title is visible

---

## 5. Navigation

### AC-017: Projects index → case study → back
**Priority:** P0

Given the user navigates to /projects
When the user clicks "Case study" on the Syncloom entry
Then the user is on /projects/syncloom
When the user clicks "All projects"
Then the user is on /projects

### AC-018: About page loads
**Priority:** P0

Given the user navigates to /about
When the page loads
Then "Juan Camilo Martinez" text is visible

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

### AC-025: Job Tracker links only to a public story
**Priority:** P1

Given /projects/job-tracker loads, the private source and stale deployment are not linked.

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
And it states that Camilo is open to Applied AI Engineer roles in NYC, including remote or hybrid teams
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
