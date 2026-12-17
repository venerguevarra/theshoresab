# The Shores at Lake Isle website handoff

## Branches and setup

- Work on `website-redesign`. Record decisions and meaningful changes here, verify them, then commit and push to that branch.
- GitHub Pages publishes `main` to `theshoresab.ca`. The coming-soon site remains live until the redesign is approved for deployment.
- On another machine, clone or pull `website-redesign`, use Node 24 and pnpm 10.33.0, then run `pnpm install --frozen-lockfile` and `pnpm dev`.
- The site uses React, Vite, and Mantine. The repository contains the web-ready media needed to run the site. Bring the original `richland_assets` folder separately to verify sources and make future media edits.

## Design and page decisions

- Keep three pages in the navigation. **Home**, **Explore Lots**, and **Contact Us**. Home tells the project story in one scroll. Lots and Contact hold the next steps.
- Keep the white header, original mark and wordmark, navy text, and restrained gold accents. Use Cormorant Garamond for headings and DM Sans for body text. Keep navigation labels visible and use buttons for actions and text links for secondary destinations.
- **Home** opens with a full-width rendering, a short introduction, and two links. **Explore lots** is the primary action. **See the vision** jumps to the long-term vision section on Home. A compact facts section leads into the vision’s four labeled concepts and a video that autoplays muted and respects reduced motion. The page closes with Phase 1A details and a link to Contact for visit inquiries.
- **Lots** leads with Phase 1A details and registered plan 172 1569. The full-width construction video plays on demand before the photo gallery. The photo strip scrolls horizontally when needed, and zoomed photos fill a consistent frame.
- **Contact** lets visitors review a local inquiry draft. Connect a confirmed sales channel before launch. The current form sends and saves no inquiries.

## Source files and open items

- **Plans and maps.** Use `Isle Lake phase 1A - registered 172 1569.pdf` for boundaries and unit numbering. Use `Whole site 2025.pdf` for future-phase context. The investor presentation, annotated unit map, and appraisal are background references. Confirm current prices, sizes, availability, services, and amenities before publishing them as buyer-facing facts.
- **Photos and video.** Use the supplied aerial photos and original footage in `Pics` and `Videos`. The home overview uses `The Shores_Video 02.mp4`. The Lots progress video is an excerpt of `under_construction_video.MP4`. Label renderings wherever buyers might mistake them for completed work.
- **Photo filenames.** Use descriptive lowercase words separated by hyphens, with the exported pixel width before the extension, such as `lake-isle-sunset-640.jpg` and `lake-isle-sunset-1280.jpg`.
- **Branding.** The header uses `download.png` and wordmark outlines from `Logo Files/SVG Vector/5/5_9.svg` in the branding kit.
- **Before launch.** Add a usable Phase 1A map and verified inventory when available, connect a working inquiry channel, and verify HTTPS on the custom domain.
- **Contact configuration.** Set the public build variables `VITE_CONTACT_EMAIL` and `VITE_CONTACT_PHONE` to the approved display values. Set `VITE_INQUIRY_ENDPOINT` to an approved HTTPS endpoint that accepts a cross-origin multipart POST and returns JSON on success, or HTTP 204. These values are public. Configure delivery, spam protection, and validation with the receiving provider. The active team-preview workflow needs the same variables on its preview build step if the team should test real delivery.

## Proposed site plan and content placement

- **Home.** Keep the community story in the long-term vision section, with the lake, open space and proposed expansion east of Phase 1A in the narrative. Keep the approved summary figures in the existing facts strip, including 261 proposed future units, 58.6 acres of mainland site area, and 36%+ conservation and park reserve. Use the Phase 1A card to lead into the interactive site plan on Explore Lots.
- **Explore Lots, below the Phase 1A introduction.** Add an interactive site plan that opens on Phase 1A. Trace individual units and labels from registered plan 172 1569 and cross-check the full set of 77 units. Let visitors choose a lot on the map or find it by unit number. Highlight the selected lot and show a detail panel beside the map on desktop and below it on phones. Provide zoom and reset controls and make the number selector usable by keyboard.
- **Lot details and inquiries.** Start with unit number, phase, and status. Add area, frontage, price and current status only from confirmed inventory, using explicit placeholders for missing values. Keep map geometry and inventory data separate, linked by unit number. A unit-specific inquiry link should carry the selection to the existing Contact Us page and prefill its unit or phase field.
- **Whole-site view.** Use `Whole site 2025.pdf` to show proposed phases as planning context and highlight the eastward expansion. Keep the status filter and unit-level photos for a later release when the source data supports them. Label future-phase renderings wherever they appear.
- **Explore Lots, below the site plan.** Keep **Find The Shores** as the Google Maps section for getting to the area. Put the location and any verified road access details here. Keep the approved 45–55 minute estimate on Home and confirm the visitor entrance before publishing turn-by-turn directions. Put any confirmed recreational zoning summary near Phase 1A details after checking the parcel’s current designation. Keep technical survey and service information with lot details as it becomes available.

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
