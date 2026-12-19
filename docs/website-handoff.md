# The Shores at Lake Isle website handoff

## Current state — December 18, 2026

- Repository `https://github.com/venerguevarra/theshoresab.git`. Work on `website-redesign` for the full site. It contains the code, web-ready media, inventory, and this handoff.
- Team preview is [theshoresab.ca/preview/](https://theshoresab.ca/preview/). The coming-soon page remains at the public root until the full-site launch is explicitly approved.
- Latest verified preview code revision is `30f4c420e6ae762e7eb532e9a748c23503ca7bdb` on `website-redesign`. The publishing commit on `main` is `256994c8bb69076f1cb5d0a52c05496e8e3a51c8`. [GitHub Actions run 50424039799](https://github.com/venerguevarra/theshoresab/actions/runs/50424039799) succeeded. Hosted JavaScript and CSS matched the Formspark-configured production build byte for byte. The hosted north-up Phase 1A map, full-width framing, all 77 units, lake label, tab switching and inquiry link passed browser checks at 1440, 390 and 320 pixels. The public root still serves the coming-soon page. Later handoff-only commits can be ahead of this preview revision.
- The latest browser checks passed at 1440, 390 and 320 pixels in both light and dark browser schemes. The production build and Mantine UI checker passed.

## Continue on another machine

Install Git, Node.js 24, pnpm 10.33.0, and Google Chrome (the browser checks use Playwright's installed Chrome channel). Authenticate to GitHub with an account that has access to the repository. Use these commands for a fresh checkout.

```sh
git clone --branch website-redesign https://github.com/venerguevarra/theshoresab.git
cd theshoresab
pnpm install --frozen-lockfile
pnpm dev
```

If you already have a checkout, run `git switch website-redesign` and `git pull --ff-only origin website-redesign`. Open the URL printed by Vite. The preview is built as a hash-routed React site, with `#/home`, `#/lots`, and `#/contact`.

The frontend uses React 19, Vite 8, and Mantine 9.9.1. Read `AGENTS.md` before editing. Install the relevant Mantine agent skills on the new machine if they are available there. The application itself does not depend on those skills or on local asset paths. Copy the original `richland_assets` folder to the new machine separately for future source checks (plans, original videos, photos, branding artwork). The optimized assets required by the website are already committed under `public/`.

Before committing any UI change, run:

```sh
pnpm build
node ~/.agents/skills/mantine-ui/scripts/check.mjs src
git diff --check
```

If the Mantine checker skill is installed in a different location, use its actual `scripts/check.mjs` path. Start `pnpm preview --host 127.0.0.1` in one terminal and run `node scripts/check.mjs` from another. Its default URL is `http://127.0.0.1:4173/`. Set `SITE_URL` when using a different preview URL. The script exercises navigation, the map, unit details, sold status, inquiry form, drawing previews, gallery, cookie preferences and responsive states. It saves screenshots in the ignored `screenshots/` directory. Review desktop/mobile screenshots and both browser color schemes. Commit verified changes with the updated handoff and push to `website-redesign`.

## Design and page decisions

- Keep the three navigation pages **Home**, **Explore Lots**, and **Contact Us**. The white header uses the original mark and wordmark. The brand uses navy and restrained gold accents, Cormorant Garamond for headings and DM Sans for body text. The site uses its light brand appearance consistently across browser color preferences.
- **Home.** “Lake life, closer to home” leads with a full-width concept rendering, Explore lots and See the vision. The navy facts strip contains 77 registered Phase 1A units, 261 proposed future units, 58.6 acres, 36%+ conservation and park reserve, and a 45–55 minute estimated drive west of Edmonton. The weekend escape card uses the owner-selected wide aerial photograph and highlights Highway 16/633 access, Lac Ste. Anne County, and the approximate 23 km² lake. The long-term vision uses the supplied teaser and four labeled concept images, followed by Phase 1A and visit cards. The development proposal is described as a vision.
- **Explore Lots.** The compact white card is titled “Find your lot”. Phase 1A is the first and default tab, with the original north-up orientation shared by Whole site. The Phase 1A map fills the available content width, with a closer crop and larger unit labels on phones and a wider crop on desktop. All 77 selectable units, adjacent ponds, and a labeled portion of Isle Lake appear at the default zoom. Proposed phases 1B–4 are muted gray, undivided and non-interactive, with phase markers and a Future Development legend. The ponds and shoreline remain visible. Corrected gaps communicate the road corridors without a white overlay. The unit finder, zoom, reset, and registered-plan preview are functional. Whole site also offers the original drawing preview. Both drawings are downloadable.
- **Lot details.** Desktop hover opens a brief preview that closes after pointer or focus leaves. Selecting a unit opens the desktop detail card. Phones open a centered modal on tap. Every unit displays approximate area and frontage in imperial and metric units. There is no price row or unconfirmed-status placeholder. Only confirmed sold units have a Sold badge, and those units retain their measurements with no inquiry action. The centered Ask about unit button on other units carries the unit number into Contact Us.
- **Location and progress.** Find The Shores is on Explore Lots, with the Google Maps satellite embed, external Maps link, construction video, and photo gallery. Optional map cookies are accepted/rejected through the fixed bottom consent notice, with Cookie settings beside the map.
- **Contact Us.** The navy contact form uses Send inquiry, required name/email/message, optional phone and unit/phase, field validation and submission/loading/error/success states. A configured email or phone appears as a contact link. Delivery depends on the configured HTTPS endpoint. The interface reports an error when the endpoint is missing. Confirm real message delivery before public launch.

## Key source files and lot data

| File | Role |
| --- | --- |
| `src/App/App.jsx`, `src/App/App.module.css` | Navigation, homepage, media, map location, contact/cookie UI and page styling |
| `src/App/inquiry.js` | Contact configuration, form validation and inquiry submission |
| `src/SitePlan/SitePlan.jsx`, `src/SitePlan/SitePlan.module.css` | Interactive map, tabs, selection, hover and modal details |
| `src/SitePlan/phase-one-units.json` | The 77 registered unit outline traces and label centers |
| `src/SitePlan/phase-one-inventory.json` | Unit-specific approximate area in m², frontage in m, and confirmed statuses |
| `src/SitePlan/SiteContext.jsx`, `src/SitePlan/site-context-geometry.json` | Lake, ponds, proposed-phase block outlines, phase markers and map orientation |
| `scripts/check.mjs` | Browser regression checks and screenshots |
| `public/images/`, `public/videos/` | Optimized site photos, branded artwork, original survey PDFs and teaser/progress videos |

**Owner-confirmed sold units** are 5, 38, 40, 42, 44 and 49. Unit 1 is also colored sold in `1721569 units.pdf`, but the owner's explicit six-unit update omitted it. Ask the owner to reconcile this before altering Unit 1's status. The other units have no published availability badge. Do not infer availability from the absence of a Sold badge.

**Measurements.** Every lot has approximate area and frontage. For 46 rectangular lots, area comes from dimensions on registered plan 172 1569. The 31 irregular lots use the registered-plan outline traces calibrated against the rectangular lots, rounded to 10 m². Frontages are transcribed from the Essex appraisal (feet converted to metres), with units 38, 40 and 49 obtained from the registered plan. Displayed areas and frontages are identified as approximate. Replace with owner-confirmed survey areas where supplied.

**Historical prices.** `Appraisal Isle Lake.pdf`, printed pages 33–35 (PDF pages 35–37), gives values for 74 lots from $105,642 to $212,064. The appraisal is certified June 4, 2020 and effective December 1, 2020, conditional on the subdivision being completed as proposed. The December 2, 2026 presentation reproduces the lot tables on slides 6–7. Units 38, 40 and 49 are omitted. No current asking-price schedule was provided. The owner requested removing price from the website. The historic values are deliberately absent from public application data. A separate local pricing review CSV was produced at `/tmp/shores-phase-1a-pricing-review.csv`. Copy it together with the original appraisal and presentation if needed on another machine. This CSV is for internal reference.

## Source material and remaining decisions

- Use `Isle Lake phase 1A - registered 172 1569.pdf` for authoritative Phase 1A unit numbers and boundary dimensions. `Whole site 2025.pdf` supplies whole-site planning context. `1721569 units.pdf` is an annotated reference that includes the Unit 1 status discrepancy. `The Shores at Lake Isle — Development & Investment Presentation 261202.pdf` contains approved background figures and the proposed resort vision. `Appraisal Isle Lake.pdf` contains historical valuations and frontage measurements.
- The owner plans to revise future-phase configuration. Keep phases 1B–4 as broad gray blocks until an updated whole-site plan is supplied. Do not add speculative unit boundaries or prices. Reconcile the proposed count when the owner provides the revised plan.
- Confirm verified current availability, exact survey areas/frontages, amenities, services, visitor entrance and sales contact details before presenting those as confirmed buyer-facing facts. The homepage may describe future amenities as a concept.
- Original aerial photos and concept renderings are under `Pics` and `Pics/vision`. Original videos are under `Videos`, including `theshoresab_teaser.mp4` and `under_construction_video.MP4`. The supplied aerial used for Weekend escape is the existing `lake-isle-area` asset; the Phase 1A card uses `lake-isle-shoreline`.
- The header brand uses the supplied `download.png` mark and original wordmark outlines from `Logo Files/SVG Vector/5/5_9.svg`. Keep web-optimized responsive photo filenames with width suffixes, for example `lake-isle-area-640.jpg` and `lake-isle-area-1280.jpg`.
- **Contact configuration.** Set the public Vite build variables `VITE_CONTACT_EMAIL` and `VITE_CONTACT_PHONE` to approved values and `VITE_INQUIRY_ENDPOINT` to an approved HTTPS endpoint that accepts cross-origin multipart POST and returns JSON on success or HTTP 204. Set them as GitHub Actions repository variables for team-preview builds. Use a local environment file for integration testing. Confirm actual receipt, spam protection, and validation with the receiving provider. The variables are embedded in the public build, so do not use secret credentials in them.
- **Formspree testing (previous provider).** The test endpoint was `https://formspree.io/f/mbgyaqyv` and the test inbox was `venerg.ldev@gmail.com`. On December 18, 2026, a real browser submission returned HTTP 200 with `ok: true`, and the tester confirmed receipt of an inquiry from the hosted form. The multipart transport remains supported for rollback if needed.
- **Formspark migration.** The user prefers Formspark's one-time submission bundles. The active team-preview GitHub Actions variable `VITE_INQUIRY_ENDPOINT` is `https://submit-form.com/ND3exCl93`. `src/App/inquiry.js` sends JSON with `Content-Type` and `Accept` set to `application/json` and handles quota exhaustion with the existing unavailable message. Browser tests passed against Formspark's public echo endpoint at desktop and mobile sizes, including simulated quota, spam, and rate-limit failures. Formspree regression tests also passed. On December 18, 2026, a real submission to the new Formspark endpoint returned HTTP 200 with all five fields, including Unit 36, and the form showed its success confirmation. Confirm receipt in the notification inbox. Add the approved sales-team recipients directly in Formspark's form settings under Emails/Recipients and confirm actual delivery to them before production rollout. The test email is not configured as a public contact link.

## Deployment workflow

GitHub Pages publishes the `main` branch through `.github/workflows/pages.yml`. The root builds the coming-soon page and the `Check out the team preview snapshot` step checks out a pinned `website-redesign` commit to build under `/preview/`. The preview is public to anyone who has its URL and carries a `noindex, nofollow` directive. Keep the public root coming-soon page until the owner explicitly approves a full-site launch.

For future preview updates:

1. Verify, commit, and push the code to `website-redesign`, then obtain the exact commit SHA with `git rev-parse HEAD`.
2. Fetch `origin/main` and use a fresh isolated worktree created from it, for example `git worktree add --detach ../shores-deployment origin/main`. This keeps the redesign checkout available. Do not depend on an old temporary worktree from another machine.
3. In the main worktree, replace only the pinned `ref` in the team-preview checkout step of `.github/workflows/pages.yml` with the verified redesign SHA. Inspect the diff, commit the one-file change, and push `HEAD:main`.
4. Check the new GitHub Actions run using `gh run list --commit <main-commit-sha> --limit 1`, then `gh run watch <run-id> --exit-status`. The workflow waits for the Pages artifact to appear before deploying.
5. After a successful run, open the hosted preview with a cache-busting query such as `https://theshoresab.ca/preview/?release=<redesign-sha>`. Verify the new JS/CSS asset hashes match a local `pnpm build --base /preview/` build, and check the relevant page on desktop and mobile.

Publishing the entire redesign at the root is a separate release decision. Keep the existing workflow and custom domain until the owner approves that launch.

## Decision log

- **2026-12-17** — Confirmed the three-page sitemap. Added dedicated Phase 1A and visit sections to Home so visitors can learn about the project by scrolling.
- **2026-12-17** — Added Previous and Next controls and arrow-key navigation to the Lots photo preview. The gallery wraps from the last photo to the first and vice versa.
- **2026-12-17** — Moved the development progress video above the Lots photo gallery so buyers see the site overview before browsing individual photos.
- **2026-12-17** — Standardized the zoomed photo frame to 16:9, with an uncropped fit, so the popup controls stay in place while browsing.
- **2026-12-17** — Made gallery photos fill the preview by default. Added a control to see the full uncropped photo in the same frame.
- **2026-12-17** — Added the lake sunset as the fourth Lots photo and documented the responsive image naming convention.
- **2026-12-17** — Removed the photo fit toggle. Zoomed photos always fill the frame.
- **2026-12-17** — Moved the ground-level sunset photo from Lots to the cream setting section on Home to reduce repetition with the aerial overview. Kept the wide aerial and two development photos on Lots.
- **2026-12-17** — Recorded the mobile-first React and Mantine design direction in AGENTS.md, using Apple’s product presentation as a reference for hierarchy and focus.
- **2026-12-17** — Prepared an unlisted team review at `https://theshoresab.ca/preview/`. The Pages workflow on `main` builds a pinned redesign revision under that path, alongside the coming-soon page at the root. Refresh the review by updating the pinned revision in the workflow. The preview is public to anyone with its URL.
- **2026-12-17** — Added a full-width Home rendering with the primary lot link and moved the project video into the next section. Deferred the proposed statistics until the figures are reconciled with the developer’s materials.
- **2026-12-17** — Removed the secondary overview link and rendering label from the Home hero. Kept the video and its disclosure in the next section.
- **2026-12-17** — Replaced the generic overview heading with a long-term vision section and four labeled concepts from the supplied `Pics/vision` folder. Removed the programmatic focus outline around the section and kept focus indicators on interactive elements.
- **2026-12-17** — Retitled the real sunset photo section “Life by the lake” and tightened its spacing and copy to give it a distinct role below the concept renderings.
- **2026-12-17** — Added three project figures directly below the Home hero. Phase 1A has 77 registered units. The development presentation reports 58.6 acres of mainland holdings and 36%+ dedicated to conservation and park reserve. The future lot count and drive time remain off the page because the supplied figures disagree.
- **2026-12-17** — Removed the standalone “Life by the lake” panel so the story moves directly from the vision to lot details and visits. Kept the sunset photo files available for future use.
- **2026-12-17** — Aligned the Home figures and labels in shared rows on desktop and consistent columns on phones. Used lining numerals to align the visible digits.
- **2026-12-17** — Shortened the long-term vision introduction to one line of copy where space permits. Kept the heading and copy aligned to the left edge of the renderings.
- **2026-12-17** — With the user’s approval, added the development presentation’s 261 proposed future units and estimated 45–55 minute drive from Edmonton to the Home facts strip.
- **2026-12-17** — Replaced the side-by-side Home facts with five rows. Labels share a left edge and values share a right edge, with the heading beside the list on desktop and above it on phones. The presentation credit sits beneath the list.
- **2026-12-17** — Updated the Home hero to “A lakeside community taking shape,” named Lake Isle and Richland Developments in the introduction, and paired **Explore lots** with **See the vision**.
- **2026-12-17** — After reviewing the row layout, returned the Home facts to a compact centered grid. Each label sits directly under its figure. The five figures fit in one row on desktop and read in pairs on phones, with the drive time centered on the last row. Removed the visible source note and kept the estimate in the drive-time label. The developer’s presentation remains the source for the proposed units, site area, reserve, and drive time.
- **2026-12-17** — Incorporated the longer hero headline and the registered Phase 1A update. The hero and blue facts band together reach the bottom of the opening viewport, with the vision section below.
- **2026-12-17** — Styled Contact Us as one navy inquiry panel with gold labels and a gold preview action. The heading and form sit side by side on desktop and stack on phones. The three required fields still use native validation and the draft stays in memory until edited or the page is left.
- **2026-12-17** — Matched the reference form’s five fields by adding optional phone and unit or phase fields. Removed placeholder text from all inputs. Optional details appear in the local draft when provided. Keep “Preview inquiry” and the short submission status until a live inquiry channel is connected.
- **2026-12-17** — Matched Explore Lots to Home and Contact Us through shared navy surfaces and gold primary actions. The Lots introduction and Phase 1A details share a navy panel, with a gold inquiry link. The construction video and photo gallery follow in their existing order.
- **2026-12-17** — Added an interactive Google map and **View map** link below Phase 1A details on Explore Lots. The pin marks the developed loop-road area in the supplied georeferenced “Isle Lake 2024” aerial mosaic (NAD83(CSRS) / UTM zone 11N, EPSG:2955, converted to WGS 84). The developer presentation confirms the north-shore location in Lac Ste. Anne County. Confirm the visitor entrance or street address before adding driving directions.
- **2026-12-17** — Centered the Home vision introduction and the two closing sections. The closing sections sit side by side with aligned actions on desktop and stack on phones. Their navigation links use the same outlined button styling as **View map**.
- **2026-12-17** — Presented **Explore Phase 1A** and **Planning a visit?** as rounded, bordered cards. Each has centered copy, generous padding, and one action, following the hierarchy of Apple product cards with The Shores’ typography and colors.
- **2026-12-17** — Standardized the main actions across Home, Explore Lots, and Contact Us on the hero’s pill shape. Primary actions use gold, and secondary actions use an outlined treatment. The hero retains larger controls, and gallery navigation uses compact controls.
- **2026-12-17** — Reworked the closing cards with real photographs: an aerial view for Phase 1A and a Lake Isle sunset for visit inquiries. Shortened the copy and used the navy and gold treatment on the Phase 1A card to distinguish the primary action.
- **2026-12-17** — At the owner’s request, led the Home vision copy with the proposed phases east of Phase 1A. Confirmed the direction using the north arrow and phase legend on `Whole site 2025.pdf`.
- **2026-12-17** — Matched the Home cards with navy backgrounds and white text. The lot details action is gold and the contact action uses the same white outline as the hero’s vision link.
- **2026-12-17** — Added field-level inquiry validation, focus on the first invalid field, submission feedback and retry, and configurable email and phone links. The form can send once an HTTPS endpoint is configured. Without one, it keeps draft preview mode. Public contact links appear when approved values are supplied.
- **2026-12-17** — Grouped the Google map, location details, and **Open in Google Maps** link in a single navy card on Explore Lots. The map takes most of the desktop width and the location details come first on phones.
- **2026-12-17** — Set the embedded Google map to labeled satellite imagery by default. Its darker colors pair with the navy Location card and show the site and shoreline while retaining the pin and road labels. The embedded frame uses the site’s gold focus color where the page controls focus.
- **2026-12-17** — Removed draft preview mode and its copy from Contact Us. **Send inquiry** validates the message and shows confirmation after delivery is accepted. If the endpoint is absent or rejects a request, the form keeps the visitor’s entries and shows an error. Configure the approved endpoint before launch.
- **2026-12-17** — Built the Explore Lots site plan with 77 selectable Phase 1A units, a searchable selector, zoom and reset, a whole-site view, and unit-specific inquiry links. Unit outlines were traced from registered plan 172 1569 and matched against the labels. `src/SitePlan/phase-one-inventory.json` is separate from the traces. Add owner-verified records keyed by unit number with `status`, `areaM2`, `frontageM`, and `priceCad` when available. The whole-site view shows the proposed eastward expansion, and the Google map remains the visitor location map.
- **2026-12-17** — Added a survey drawing toggle to the Phase 1A map and a link to the original registered PDF. The lot hit areas stay aligned with the survey image and retain the selection when the survey drawing is shown.
- **2026-12-17** — Simplified the Lots opening to a centered title and one instruction. The interactive site plan now carries the unit details, registered plan reference, and unit-specific inquiry actions.
- **2026-12-17** — Joined the Explore Lots title, phase switch, and interactive map in one card. Its navy header shares a left edge with the map and stacks the switch below the title on phones. On desktop, hovering shows unit facts next to the lot and selecting it updates the right-hand details panel. On smaller screens, selecting a unit opens a dialog with the same facts and inquiry link.
- **2026-12-17** — Aligned the Explore Lots heading, search field, and map on a common inset. Removed the nested map and details borders and used a single divider beside the desktop details panel.
- **2026-12-17** — Removed the survey drawing toggle and kept one link to the original registered PDF below the interactive map.
- **2026-12-17** — Made the contextual whole-site map the default on Explore Lots. The north-up drawing uses `Whole site 2025.pdf` for the site layout and the development presentation for proposed lot and pond context. The 77 selectable unit outlines still come from registered plan 172 1569. Phase 1A opens a closer view of the same map. Proposed shapes are illustrative, and the source drawings are linked below the map.
- **2026-12-17** — Widened Explore Lots and narrowed the desktop details panel to give the map priority. Selected lots retain the gold fill. Keyboard focus uses a dashed outline that follows the lot polygon.
- **2026-12-17** — Reset now clears the selected unit and restores the default zoom for the active map view. The button is disabled once the map is reset.
- **2026-12-17** — Changed Whole site and Phase 1A into keyboard-accessible tabs with a gold underline for the active view.
- **2026-12-17** — Added a short, staggered fade and rise to the Home figures when they enter view. Labels stay fixed, and the effect respects the reduced-motion preference.
- **2026-12-17** — Moved the map tabs below the navy Lots header, aligned with the search controls and map in the white content area.
- **2026-12-17** — Placed the map tabs at the left of the toolbar and grouped the unit selector immediately beside the right-aligned zoom and Reset controls. The selector uses an in-field prompt and the controls have matching heights. Controls wrap as space gets tighter.
- **2026-12-17** — The desktop map fills its section until a lot is selected. The right panel appears for the selected lot and closes on Reset.
- **2026-12-17** — Added a visible prompt above the map explaining how to open a lot’s details. Screen readers get the same instruction when they enter the map.
- **2026-12-17** — Marked Phase 1A units 5, 38, 40, 42, 44, and 49 as sold using the supplied inventory update. Both map views and lot details show the status.
- **2026-12-17** — Shortened and spaced the map legend and prompt. Outlined buttons below the map open responsive previews of the source drawings, each with a download of the original PDF.
- **2026-12-17** — Placed the PDF download at the upper right of the drawing preview, beside the desktop close control and right-aligned beneath the title on phones.
- **2026-12-17** — Added a circled information icon next to the lot-selection instruction.
- **2026-12-17** — Added a Cookie information button to the shared footer. The notice explains that the embedded Google Map may use cookies and points visitors to Google’s cookie information and their browser settings.
- **2026-12-17** — Added Accept and Reject for optional cookies on the first visit. Cookie settings in the footer reopen those choices. The embedded Google Map loads after acceptance, and the site saves the choice in browser storage.
- **2026-12-17** — Centered the drawing buttons below the map and added space under the drawing preview header. The desktop lot details appear on a soft gray card, the hover preview includes a unit-specific inquiry button, and the proposed-phase legend reads “Proposed.”
- **2026-12-17** — Updated the Pages workflow on `main` to wait for the uploaded artifact to appear in GitHub’s workflow API before publishing the team preview.
- **2026-12-17** — Made the first-visit cookies notice a full-width overlay fixed to the bottom of the viewport, with the choices anchored on the right.
- **2026-12-17** — Moved Cookie settings from the footer into the Google Map section on Explore Lots. The control remains available after either choice.
- **2026-12-18** — Replaced the Home vision video with the supplied `theshoresab_teaser.mp4`. The web copy uses 720p H.264 video, AAC audio and a matching poster image, with muted autoplay and support for reduced motion. The teaser leads the vision media, followed by the four concept images for a closer look.
- **2026-12-18** — The supplied teaser contains a few decoding errors. During web encoding, damaged source frames were skipped and the original duration was preserved.
- **2026-12-18** — Fixed the lot hover preview so it closes after the pointer leaves the lot and preview, including when it moves onto empty map space. A brief delay allows visitors to reach the inquiry button, and keyboard focus can keep the preview open.
- **2026-12-18** — Unified the typography for headings, dialog titles and lot previews through the shared Mantine theme. Cormorant Garamond remains the heading face, with lining numerals, and DM Sans is loaded in all body and control weights used by the site.
- **2026-12-18** — At the owner’s request, removed the indicative lot divisions from proposed phases 1B–4. The map shows broad proposed blocks and existing pond outlines while the future configuration is revised. Phase 1A retains its 77 registered unit boundaries and inventory statuses.
- **2026-12-18** — Refined the Explore Lots map to label future blocks “Future Development” with a muted gray fill and outline. Future development remains non-interactive, with existing roads and ponds preserved.
- **2026-12-18** — Consolidated future-development labeling into the map legend. The shared gray swatch identifies all future blocks without repeated text on the drawing.
- **2026-12-18** — Expanded the Phase 1A map view to show all 77 lots together with the Isle Lake shoreline and a visible north arrow. Both map tabs use the same north-up orientation.
- **2026-12-18** — Refined the future block and road outlines against Whole site 2025.pdf, merging overlapping blocks and clipping the traced road corridors and blocks to preserve registered units, ponds and the lake. The Phase 1A tab now fits a tighter viewport, rotating clockwise on desktop with upright unit labels and a correctly oriented north arrow. Phones retain a north-up portrait view.
- **2026-12-18** — Removed the white road overlay. Gaps between the corrected blocks communicate the road corridors using the map's land color.
- **2026-12-18** — Restored muted labels for future phases 1B–4 and made Phase 1A the first and default tab, followed by Whole site.
- **2026-12-18** — Applied the rotated Phase 1A view at all viewport widths, including phones. The lot numbers remain upright, and all 77 lots and the lake are visible by default. The Whole site tab remains north-up.
- **2026-12-18** — Restored the north-up Phase 1A view to match Whole site and the registered plan. The closer viewport fills the map frame at every width. Desktop shows more surrounding context, while phones use a narrower crop with larger unit labels. All registered units, the lake label, and the visible shoreline fit at default zoom. Updated hover positioning and regression checks for the orientation, zoom and full-width layout.
- **2026-12-18** — Reworked the Home sales narrative using the supplied December 2, 2026 development presentation (pages 2–4 and 8–9). The opening leads with lake living, followed by the existing project figures, a real shoreline photo and location/lifestyle card, the proposed master-plan vision and the Phase 1A and visit actions. Highway access and the lake's approximate 23 km² area come from the presentation. Clubhouse, waterfront and trails are described as the resort vision. Investor valuation, sales benchmarks and unverified utility or facility commitments are outside the buyer-facing copy.
- **2026-12-18** — Replaced the large navy Explore Lots header with a compact navy-text introduction that shares the map's white card surface and aligns with its controls.
- **2026-12-18** — Used the owner-selected wide aerial photograph in the Home weekend escape section and the shoreline aerial in the Phase 1A action card.
- **2026-12-18** — Shortened the Explore Lots heading to “Find your lot” and removed the repeated Phase 1A count from the header. The homepage figures and map tabs provide the project context.
- **2026-12-18** — Reviewed the Essex appraisal, printed pages 33–35 (PDF pages 35–37), and presentation pages 6–7. They contain historical values for 74 lots, effective December 1, 2020 and conditional on subdivision completion. No current asking-price schedule was supplied. Removed the price field. Added approximate frontages from the appraisal converted from feet, with units 38, 40 and 49 taken from registered plan 172 1569. Areas for the 46 rectangular lots use their registered dimensions; the other 31 use the registered-plan outline trace calibrated to the rectangular units and rounded to 10 m². Both measurements are labeled approximate and displayed in imperial and metric units. Preserved owner-confirmed sold statuses; Unit 1 is additionally marked sold on the annotated map and requires confirmation. Centered the inquiry action and hid it for confirmed sold units in all lot-detail views.
- **2026-12-18** — Removed the unconfirmed-status badge from lot details. All units present their dimensions, with a Sold badge displayed only for confirmed sold units.
