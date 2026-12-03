# Local project comparisons

`pnpm test:visual:projects` runs Playwright Test with a named `chrome-devtools-axi` browser. It compares PNGs entirely on disk with `@argos-ci/iris`. It does not use a hosted reporter, an account or an upload token. Regular acceptance tests for project text, links and assets remain under `e2e/acceptance/`.

Start a **production** build on loopback. In another terminal, use a fresh profile, real HOME and regular Chrome:

```sh
export PLAYWRIGHT_BASE_URL=http://127.0.0.1:3005
export CHROME_DEVTOOLS_AXI_EXECUTABLE_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export CHROME_DEVTOOLS_AXI_SESSION=portfolio-project-visuals-$(date +%s)
export CHROME_DEVTOOLS_AXI_USER_DATA_DIR=$(mktemp -d /tmp/portfolio-project-visuals.XXXXXX)
unset CHROME_DEVTOOLS_AXI_BROWSER_URL CHROME_DEVTOOLS_AXI_AUTO_CONNECT CHROME_DEVTOOLS_AXI_MCP_SERVER_URL CHROME_DEVTOOLS_AXI_PORT
export CHROME_DEVTOOLS_AXI_CHROME_ARGS='--proxy-server=http://127.0.0.1:9 --disable-background-networking --force-device-scale-factor=1 --force-prefers-reduced-motion'
pnpm test:visual:projects
```

The suite creates fresh child profiles inside the chosen temporary directory. Each child session asks the OS for an available loopback bridge port instead of relying on AXI's fixed session-name hash range. A failure is surfaced, not retried. Each width gets separate catalogue and story sessions so a desktop or detail visit cannot warm a larger image candidate for a thumbnail. Before navigating, the driver requires exactly one `about:blank` tab, selects its returned ID, and verifies the exact loopback origin. Each test attaches its browser-selected image URLs and natural/displayed widths. A refused bootstrap or different pixels is a test failure.

The suite checks the nominal phone or desktop viewport before expanding **height only** for an isolated content crop. This keeps the real sticky header and floating chat outside the project image, without turning off the page's CSS. Baselines cover light and dark at both widths. The screenshot must decode, be free of contact text and have no horizontal overflow. Baselines are not auto-updated. For an intentional visual change, review the actual PNG and diff first. Move only the superseded baseline elsewhere, run the same suite with `RECORD_PROJECT_BASELINES=1` to create the missing file, inspect it and rerun without that flag. Never set the recording flag to get an unexplained change to pass.

Wording and stage assignments for the six board projects live in `src/data/board.json`. The second shelf lists the nine entries from `src/data/supporting-projects.json`, including Uber NYC. The analytics overview in `src/data/other-project-pages.json` remains available at its existing detail URL. Set `PORTFOLIO_BOARD_DIR` to a trusted, read-only local review board when validating approval copy, palette A, art descriptions, source marks and the six CV stories against the owner's original files. The active screenshots are under `e2e/visual/board-baselines/` at 1200px and 390px. The site assistant reads `board.json` when the server starts, so a change to a listed project reaches it with no extra step. The public-only CV fixture is independent of the rendering data; never read a private CV in CI.

## Artwork baseline provenance: 2026-12-03

The production build at `571fce00f43fd45fcd42987603c984aeefcb6f60` includes the nine board-selected illustrations from `7a3989d` and the top-aligned AI Advisory Board speech bubble. The Work shelf now shows all nine pictures. Eight story pages also replace their former previews and screenshot captions; Accountability Partner opens the habits dashboard directly.

Re-recorded only `projects`, `uber-nyc-dashboard`, `nlp-data-science`, `interactive-chatbot`, `genpeli`, `ai-advisor-board`, `focus-time`, `astoria-conquest` and `hrv-research`. Each has four named-region captures: 390 and 1200 CSS pixels, light and dark. All 36 were inspected against the selected artwork before recording. The other 32 PNGs matched the previous baselines and were retained byte for byte. Chat mark 04 was checked separately at 44px on the launcher and 28px in the header; it is outside the project crops.

Renderer: regular Google Chrome 158.0.8127.37 on macOS, fresh local profiles, device scale factor 1 and reduced motion, using `e2e/visual/projects.spec.ts` and `@argos-ci/iris` 1.1.0. Recording changes expected PNGs only. Acceptance uses the same suite with recording off and requires zero differing pixels; no remote comparison or upload.

## Other Projects wording baseline provenance: 2026-12-03

The production build at `cd6a33af06fbd9aae7e96b3f664dd86829adfa6f` carries the owner's board-approved round 5 wording for eight Other Projects stories: a headline under each title, a rewritten introduction and what-was-built list, and a closing part below both columns. The pictures, palette and layout of the six board projects, the Work shelf and Home are unchanged.

Re-recorded only `uber-nyc-dashboard`, `nlp-data-science`, `interactive-chatbot`, `genpeli`, `ai-advisor-board`, `focus-time`, `astoria-conquest` and `hrv-research`, four captures each at 390 and 1200 CSS pixels, light and dark. Before recording, a comparison with recording off failed exactly these 32 and matched the other 36. Every failing capture was inspected against the approved text in the whole-site review board, and the rendered page text was checked line by line against it. The other 36 PNGs were retained byte for byte. The recorded files are pixel-identical to the reviewed captures by Iris; five differ only in PNG encoding.

Renderer and suite are unchanged from the section above: regular Google Chrome 158.0.8127.37 on macOS, fresh local profiles, `e2e/visual/projects.spec.ts` and `@argos-ci/iris` 1.1.0. No remote comparison or upload.
