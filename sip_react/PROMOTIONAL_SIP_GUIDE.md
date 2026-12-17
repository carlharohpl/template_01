# Promotional SIP Guide — Mandatory Rules

Reusable for any brand. Applies to promotional creatives, not gameplay. **MUST** means an acceptance requirement. Read this guide and current project documentation before changes.

Priority: latest explicit user instructions → approved current-project requirements → this guide's defaults. Reuse settled approvals; ask only about unresolved decisions. References, copied code, and previous projects do not waive strict rules. Documentation alone changes no SIP or validator.

## 1. Scope and inspection — before implementation

- Identify every target SIP, required states/orientations, source versus export-only scope, and delivery location. Do not change adjacent projects or unrelated behavior.
- Read this guide completely before editing. Inspect the project structure, relevant Markdown, actual implementation, scaling utility, orientation handling, backgrounds, animation lifecycle, package scripts/lockfiles, all active references, and actual asset contents. Check both `src/reference` and `src/assets/reference` when present. Watch relevant videos from beginning to end; read animation annotations.
- Modify the existing project and preserve its architecture and functionality. For requested layout implementation, implement and validate the changes and generate an updated build when requested; do not substitute a proposal or documentation edit for implementation. An explicit guide-only request changes documentation only and does not authorize a runtime change or build.
- Map each required composition to its reference, assets, copy/fonts, product variations, motion, and interactions. Portrait and landscape are independent compositions. Do not invent campaigns, a fixed variation count, or missing layouts.
- **STOP dependent work for missing assets, unreadable copy, conflicting revisions, ambiguous animation, or unresolved campaign settings.** Identify exact files and ask a focused question. Wait for the answer; time passing is not approval. Continue only independent work. Do not claim completion with a required answer pending.
- Rescan newly supplied files by content. Distinguish duplicates from different crops/revisions; remove only within authorized cleanup scope. Never choose an authoritative reference merely because it is newest.
- Missing artwork—including simple CSS shapes, borders, or backgrounds—requires a supplied replacement or explicit recreation approval. Missing text requires supplied lettering or approved HTML wording and font. Do not silently borrow assets, recolor, crop screenshots, invent copy, or use placeholders. Reuse existing specific approvals.

## 2. Evergreen and campaign rules — strict

**EVERGREEN MUST HAVE NO DISCOUNT.** No percentage-off badge, SALE label, discount amount, crossed-out price, or other discount messaging in any orientation, variation, carousel card, loading frame, transition, or delivered HTML.

- Inspect composites, backgrounds, tickets, and duplicate slides for baked-in discounts. A reference showing an evergreen discount does not authorize keeping it. Ask for clean artwork or editing approval when necessary. Preserve other approved positions unless layout changes are requested.
- Establish the current campaign's name, approved offer, start/end dates and year, timezone, inclusive/exclusive boundaries, recurrence, overlap priority, and outside-campaign state. Never inherit another project's brand, dates, discount percentage, or timezone.
- Switch the complete creative and approved behavior, not just the headline. Select correctly on load, update at the live boundary/resume, and automatically restore all implemented evergreen variations without a rebuild or manual toggle. Fixed-year campaigns must not recur accidentally.
- Ticket date meaning is separate: current viewing date, offer deadline, or another approved value. Preserve that meaning and wording; do not substitute campaign dates merely because they are available.

## 3. Layout, assets, and short/long devices — strict

**The following reusable setup is mandatory unless an explicitly approved current-project layout differs. Preserve established approvals without asking again. Existing starter dimensions or scaling behavior alone are not evidence of project-specific approval. Do not silently relax these requirements to make a layout fit.**

### 3.1 One proportional foreground scale

- MUST reuse `useScaleUI` with an explicit `"cover"` argument, for example `useScaleUI(artboardWidth, artboardHeight, "cover")`. If the existing utility lacks this argument, extend that utility within the authorized implementation scope; passing an ignored argument is not compliance. Cover uses the larger frame-to-artboard dimension ratio, preserving foreground proportions.
- MUST use standard artboards of **854 × 1138 portrait** and **1138 × 854 landscape**, unless different dimensions are explicitly approved for the current project. Implement portrait and landscape as independent compositions; do not rotate or stretch the portrait composition into landscape.
- MUST retain an untransformed positioning wrapper and exactly one scaled foreground root, rounded rendered dimensions, centered offsets, and `--ui-*` variables. Do not use contain scaling, stretch the foreground, or introduce additional scaling wrappers.
- MUST preserve approved proportions, positioning, typography, layering, colors, wrapping, and intentional internal spacing through measurement. Exclude only confirmed editor chrome from references. Keep essential branding, text, CTA, and disclaimer visible, including every animation stage and maximum CTA pulse. Resolve clipping within the appropriate composition; never shrink the entire creative merely to reveal every artboard edge.
- MUST keep fullscreen `h-dvh w-full`, `viewport-fit=cover`, matching html/body fallback colors, and overscroll suppression. Use actual available viewport or host dimensions for frame sizing, orientation, and scaling. Avoid `100vh`/`100vw` sizing and blanket compositor hints that introduce seams or soft text.

### 3.2 Short and ordinary devices — full viewport

- When the available viewport's longer side divided by its shorter side is **≤ 1.8**, the creative frame MUST fill the full available viewport.
- MUST NOT impose a capped aspect-ratio frame, outer padding, outer margins, or letterboxing at these ratios. Intentional spacing inside the approved reference composition remains valid.
- At **exactly 1.8**, the cap MUST remain inactive in both orientations. Do not round the ratio before deciding whether the cap applies.

### 3.3 Long devices — capped frame only above 1.8

- The cap MUST activate only when the longer/shorter ratio is **> 1.8**. **The activation threshold is 1.8; the capped frame ratio is 16/9. These are different values and MUST NOT be substituted for each other.**
- **Tall portrait:** use the strict CSS condition `(aspect-ratio < 5/9)`. Center a full-width **9:16** creative frame vertically. Frame height = available viewport width × 16/9; divide the remaining height equally between top and bottom margins.
- **Wide landscape:** use the strict CSS condition `(aspect-ratio > 9/5)`. Center a full-height **16:9** creative frame horizontally. Frame width = available viewport height × 16/9; divide the remaining width equally between left and right margins.
- MUST continue cover scaling inside the capped frame. Frame measurements and aspect-ratio conditions must describe the same available viewport or host area; do not derive one from a desktop preview and the other from the actual host.

### 3.4 Background and outer margin colors

- MUST keep the background outside the scaled foreground root. Fill the creative frame proportionally with `object-fit: cover`; keep supplied artwork at its natural proportions.
- MUST fill extra space outside the frame with solid colors matching the adjacent edges of the actual current-project background. For portrait, match the top margin to the top edge and the bottom margin to the bottom edge. For landscape, match the left margin to the left edge and the right margin to the right edge.
- MUST inspect the actual asset and its rendered crop, then sample representative background areas near each exposed edge. Avoid text, objects, highlights, and decorative patterns. When an edge varies, choose the closest representative solid color. Use separate colors when opposite edges differ, and recalculate the appropriate colors for every implemented appearance, including campaigns and variations.
- A hard-stop gradient may create two solid regions. MUST NOT introduce a blended gradient or default to black or white unless it matches the artwork. Do not inherit colors from another brand, project, or campaign.
- MUST NOT stretch, repeat, mirror, or blur artwork to fill margins. Check rendered source and export for obvious color mismatches, white hairlines, unintended seams, and mismatched opposite-edge colors.

### 3.5 Assets and preserved behavior

- MUST preserve the language system, translations, fonts, dynamic dates, and CTA/navigation behavior. Rotation, resizing, language switching, and date refreshes MUST NOT remount the creative or restart its animations. Preserve animation timing and sequencing; see Section 5.
- Keep foreground assets independently imported and positioned with natural aspect ratio, meaningful alt text, and drag/selection protection. Preserve supplied composites unless splitting is authorized. Do not generate replacement composites, animation wrappers, or stretched crops.
- Use authorized local fonts and semantic live text; register fonts in `src/index.css`. Do not copy typography from another SIP by assumption. Preserve approved wording/capitalization and check after fonts load.
- Rename/migrate assets only within scope, use descriptive collision-free names, update all references, and verify loads. Convert to WebP when requested and inspect quality/transparency before deleting originals. Remove only proven-unused or authorized duplicate files. Do not add `asset-audit.json` or unsolicited audit files to SIP folders.

## 4. Dynamic dates and spacing

- Reuse the shared `calendarClock.js` and approved calendar utilities; no duplicate clock or global `Date`/`Date.now` override. Confirm utility compatibility with the configured timezone, recurrence, boundaries, and priority before using it.
- Preserve strict `?date=YYYY-MM-DD` validation, rollover rejection, preview precedence, and clock isolation. A valid preview freezes until reload; live dates update at midnight and resume with listener/timer cleanup. Do not UTC-shift a configured calendar date or affect animation clocks.
- Retain supported localhost/file and AppLovin preview behavior. Explicit creative dates take precedence; preserve query/hash/history values. Auto-insert today's configured-calendar date only in the existing approved preview environments—not live ads or unrelated hosts. Blocked parent access must not break the creative.
- Preserve approved label/date wording, font weights, locale, capitalization, year inclusion, and formatting. Do not add a date consumer to a static creative.
- **Inside ticket:** center the combined visible text/date block horizontally and vertically with equal visible top/bottom padding. Keep the line gap close and readable; account for transparent image padding and shadows.
- **Outside ticket:** balance the gap above and below between the preceding visible headline/subtitle or product/card and the CTA, according to the composition. Measure each orientation separately; CSS box equality alone is not proof. Preserve approved internal line height during outside-spacing fixes.
- Check the CTA's entire pulse for collision. Explicit approved spacing exceptions remain valid; do not change unrelated layout to manufacture symmetry.

### 4.1 EC-FIX-IT parameter compatibility — strict and conditional

- **MUST apply during authorized implementation without a separate reminder** whenever dynamic calendar dates, holiday/promo schedules, or multiple languages are introduced, changed, or audited under this guide. Inspect the actual SIP, custom/minified logic, and any requested embedded use; preserve its working architecture, artwork, copy, motion, silence, and MRAID. Documentation-only requests change no runtime. Do not modify EC-FIX-IT or disable validators.
- **Dynamic dates:** preserve Section 4's validated `?date=YYYY-MM-DD`, configured timezone, preview precedence, normal device-date behavior, invalid-date fallback, and live boundary/resume updates. A date display alone supplies no holiday ranges. If a next-local-midnight countdown exists, recompute each update from finite `performance.timeOrigin + performance.now()` (otherwise `Date.now()`), construct `new Date(timestamp)`, and compare with a separate date set to local midnight via `setHours(24, 0, 0, 0)`. Keep it independent of calendar previews; preserve its appearance and verify a simulated noon Date override. Other approved deadline/timezone semantics remain unchanged. Add no countdown when absent.
- **Holiday/promo ranges:** preserve Section 2's real campaigns, timezone, inclusive/exclusive boundaries, recurrence, overlap priority, and evergreen restoration. Prefer literal `{ startDate: "YYYY-MM-DD", endDate: "YYYY-MM-DD", text: "..." }` rows only for new fixed inclusive date ranges. Existing supported formats may remain; inspect the available detector for custom/computed, annual, cross-year, or time-specific schedules. Never alter campaign semantics or invent ranges for detection; a detected date range does not prove exact timestamp boundaries.
- **One authoritative schedule:** runtime selection and inspection data MUST derive from the same source. Verify EC-FIX-IT can read actual ranges from localhost HTML/accessibly loaded frames and the production HTML; imported React/JS modules alone may be invisible. When needed, expose safely serialized, non-executable inline JSON derived from the schedule through existing preparation/rendering, escaping HTML-sensitive content. Do not maintain a second manual schedule, add fake/sample entries, or require external data. Follow authorized source/export-only scope and retain all validators.
- **Dynamic languages:** preserve the actual translation system and device-language selection; support `?language=` for implemented languages and verify its delivery before rendering. Keep one accurate `acs-languages` declaration per delivered HTML under Section 7. Use existing dictionary discovery where supported; review custom formats and configure only verified language codes. Never silently label an unresolved multilingual implementation English-only or invent translations. Test every declared language, regional-code handling, and the implemented unsupported-language fallback.
- **Understand the tool:** EC-FIX-IT's language dropdown contains fixed preview choices, not discovered supported languages. Its reader heuristic, browser-locale overrides, and metadata alone prove neither translations nor correct selection. Custom readers can work without recognition. Do not insert dummy readers or refactor working selection merely to produce a detection message.
- **Standalone versus embedded:** verify standalone SIP behavior. Only when embedding is requested, additionally verify date/language transport, the actual rendered iframe, and range discovery inside the prepared Base64 HTML; packaging success alone is insufficient. A parent with no calendar must not prevent end-scene-only dates/ranges. Obey the target MIP's scene-language consistency policy: English-only gameplay plus a multilingual SIP requires the target's explicit fallback approval/implementation or resolved language sets, not a silent exception. Preserve the original supplied HTML and existing in-memory adapter rules in Section 6.
- **MUST verify in EC-FIX-IT** on localhost and the actual authorized production export: detected ranges versus the real schedule; before/at/inside/at-end/after boundaries, priority, applicable year rollover, evergreen restoration, and Section 8's timezone checks. Verify date-only previews independently, every declared language, and combined date/language selections. First test native URL parameters with extension overrides OFF; then test overrides ON and confirm countdown/motion isolation. Do not let preview spoofing hide missing native support. Preserve title/build gates and report unavailable extension/host/export checks as UNTESTED; static checks and fixtures alone do not prove acceptance.
- **Absent features stay inactive:** no dynamic calendar means no calendar initialization, preview timers/listeners, schedules, or date URL mutation. No ranges means no inspection schedule; English-only means `en` metadata and no added translations/switcher. Language-only content does not activate calendar code. Do not introduce demo UI or optional consumers to an empty/static SIP.

## 5. Animation and lifecycle

- Use only current reference instructions or explicit approval. Confirm unclear sequences such as “Pop — 2 Images”: order, alternate versus stacked, hold, transition, and loop. Do not inherit timings or add movement to static products by assumption.
- Put all authored motion in `src/index.css`; JSX controls named states/lifecycle only. No motion libraries, inline animation definitions, WAAPI, or JS visual frame loops. Authorized export-only edits may narrowly change the copy's bundled CSS.
- Preload/decode real images with bounded failure handling. Mount paused initial states, then start once after preparation and two nested animation frames. Keep backgrounds/scaling layers steady; guard StrictMode/re-entry and cancel stale callbacks, listeners, frames, and timers.
- Rotation, resizing, language switching, and date refreshes MUST NOT remount the creative, replay one-time entrances, or restart ongoing carousels. Keep animation timing and sequencing unchanged during layout fixes. Preserve approved campaign entry behavior, hidden/MRAID visibility pauses, and entrance-to-idle handoffs without transform conflicts.
- Match approved carousel order, direction, holds, transitions, and looping. Check multiple cycles for flicker, blank frames, overlapping states, or jumps. Preserve intended neighboring-card visibility.
- Floating bubbles require separate layers or approved splitting. Respect approved strength; avoid collisions, unintended clipping, cutout seams, and remnants. Do not invent absent bubbles.
- Prefer transform/opacity; avoid layout animation and expensive animated filters. Preserve centering/base transforms and smooth loop endpoints. Keep existing approved motion identical across reduced-motion settings; do not add preference-driven effects or suppression under this template's rules.
- **CTA default:** `scale-pulse`, 1.6s ease-in-out infinite, scale 1 → 1.2 → 1, unless explicitly overridden for this creative. Keep a static accessible hit area covering maximum pulse bounds and the approved origin. Tapping must not restart/change the pulse or add effects.
- Promotions remain silent. Do not initialize audio, sound unlocks, or CTA sound. Unused sound helpers remain inactive.

## 6. Architecture, MRAID, and navigation — mandatory

- Reuse existing architecture/utilities; no unrelated dependencies, hooks, or restructuring. In the established React/JavaScript Vite/Tailwind template: `App.jsx` owns composition/state/root scaling; `main.jsx` owns registration/lifecycle; `cta.jsx` owns CTA layout, hit area, and handler; `index.css` owns fonts/motion. Preserve the four existing helpers (`base64Packaging`, `calendarClock`, `useScaleUI`, inactive `useSound`); packaging stays Node-only.
- **MRAID stays mandatory.** Preserve exactly one relative `<script src="mraid.js"></script>` first in `<head>`, followed by the existing raw non-module readiness, destination, and viewability scripts in their validated order. Keep the navigation engine literal, unencoded, and validator-compatible.
- Retain `trackMraidReadiness`, `isMraidUsable`, `__mip.ready`, `handleMraidOpen`, and `setupMediaViewability`. Read `window.mraid` live on every activation; require callable `open` and successful same-instance readiness inside try/catch. Preserve loading/unknown/throwing/replaced-bridge handling; stale readiness must never authorize a replacement.
- Shared `openDestination()` logs exactly one synchronous `console.log("CTA clicked")`, then calls `__mip.openDestination()`. Resolve only injected `window.clickTag`: trimmed string, otherwise `""`. A usable bridge receives one explicit `window.mraid.open(destinationUrl)`, including `""` when empty. No deferred navigation, duplicate activation, tag assignment, cached bridge forwarding, or alternate destination globals.
- **No `window.open`, location navigation, hardcoded destination, fake production bridge, or fallback navigation.** Preserve reserved-name and raw-script validators, including rejection of `clickTag1` and `click[-_]?through` in shipped/decoded content. Documentation explanations must not enter exports.
- Fullscreen offer taps and dedicated CTA use the same handler; stop propagation to prevent duplicates. Retain semantic keyboard/touch controls. Fullscreen means the supported viewport integration—not invented browser Fullscreen API calls or forced MRAID expansion.
- Remove listeners from their original registering bridge using bound cleanup. Preserve media/calendar viewability handling, HMR/unmount cleanup, and standalone operation.
- Only when embedding is requested, retain the existing validated `standaloneMraidRuntime` / `prepareStandaloneSip` adapter. Preparation delegates to the parent's shared readiness/activation in memory; it must not rewrite the supplied original or bypass validators. Verify standalone and embedded modes separately.

## 7. Build and delivery — hard acceptance limit

**Each final single HTML MUST be ≤ 3,400,000 bytes (3.4 MB decimal), uncompressed, after all assets are embedded. A stricter project limit also applies. Oversized output FAILS.** ZIP/gzip size, rounded displays, screenshots, and total folder size are not this measurement.

- Use the project's actual package manager, lockfiles, and scripts. Before building, inspect the title: reuse an existing approved title; ask and wait if missing/blank without prior approval. Do not guess.
- Preserve single-file packaging, asset inlining, raw shell/MRAID, and all existing final-output validators. Embed required images/fonts/media as valid nonempty Base64; no separate JS/CSS/media or runtime external resources except host `mraid.js`. Reject empty data assets and unsupported URL/navigation tokens, including in decoded content. Preserve safe `Reflect.construct(URL, [value])` handling where required by the validator.
- Keep exactly one `acs-languages` meta in `<head>`, always including `en`, with only implemented lowercase codes and no duplicates/spaces. Preserve existing dictionary discovery/validation; verify actual language switching when multilingual. Legacy packaging keys do not authorize gameplay.
- Validate before/after packaging and inspect the actual written file. Automatically enforce the byte limit; never disable checks, increase limits, suppress failures, remove required content, or deliver an old export as current. Optimize authorized assets without damaging approved quality; stop if further changes need approval.
- Before delivery, MUST review all modified files and remove temporary implementation artifacts created for the task. Run the project's available lint, validation, and authorized build commands. When an updated build is requested, generate it after the final implementation, inspect the actual written output, and verify its exact uncompressed byte size. Report modified files, output path, exact bytes, checks passed, and untested coverage. A successful build alone is not layout acceptance.
- Preserve source/HMR at `/`, `/index.html`, and `/dev.html`. `/creative.html` serves the exact latest internal build with no development injection and no caching; do not silently fall back to source. Use the actual server URL/configured output, preserve query parameters, relative MRAID, and preview validation. A development-only request does not authorize a build.
- **Export-only scope:** copy the existing HTML to the requested folder and edit only that copy. Leave SIP source, assets, dist, documentation, and screenshots untouched. Validate the changed copy and confirm original hashes remain unchanged. A future rebuild from unchanged source can restore the old behavior; disclose this.
- Preserve delivery names unless requested otherwise; no mandatory suffix. Account for every requested SIP. Do not commit/push without instruction.

## 8. Verification and completion

**For layout implementation, validation MUST start with the first implementation and be repeated after the final change. Inspect both the running source and the actual exported HTML after assets and fonts load. A desktop screenshot or successful build alone MUST NOT be treated as completion.**

### 8.1 Required layout viewport matrix

All sizes below are CSS pixels. MUST check every listed viewport, including every specified rotation, in both running source and exported HTML. Do not substitute one representative desktop size for this matrix.

| Group | Required viewports (width × height) |
| --- | --- |
| Short phones | 320 × 480, 320 × 568, 375 × 667 |
| Short phone rotations | 480 × 320, 568 × 320, 667 × 375 |
| Long phones | 390 × 844, 412 × 924 |
| Long phone rotations | 844 × 390, 924 × 412 |
| Tablets | 768 × 1024, 1024 × 768 |
| Threshold boundaries | 400 × 719, 400 × 720, 400 × 721 |
| Threshold rotations | 719 × 400, 720 × 400, 721 × 400 |

Under the reusable setup in Section 3, these expected measurements are mandatory. **Allow at most 1 CSS pixel of rounding difference in frame dimensions and centering.** An explicitly approved different project layout must be checked against its approved measurements and reported as such.

| Viewport | Expected creative frame | Expected outer margins |
| --- | --- | --- |
| 320 × 568 | 320 × 568; cap inactive | None |
| 390 × 844 | Approximately 390 × 693.33 | Approximately 75.33 top and bottom |
| 844 × 390 | Approximately 693.33 × 390 | Approximately 75.33 left and right |
| 412 × 924 | Approximately 412 × 732.44 | Approximately 95.78 top and bottom |
| 924 × 412 | Approximately 732.44 × 412 | Approximately 95.78 left and right |
| 400 × 719 | 400 × 719; cap inactive | None |
| 719 × 400 | 719 × 400; cap inactive | None |
| 400 × 720 | 400 × 720; cap inactive | None |
| 720 × 400 | 720 × 400; cap inactive | None |
| 400 × 721 | Approximately 400 × 711.11 | Approximately 4.94 top and bottom |
| 721 × 400 | Approximately 711.11 × 400 | Approximately 4.94 left and right |

### 8.2 Required rendered checks

- MUST verify correct frame size, centering, and equal opposite margins; proportional foreground and background rendering; no unintended short-screen margins; and no excessive long-screen margins.
- MUST verify background edge colors for every implemented appearance, and no unintended clipping, overflow, overlap, distortion, or visible hairlines. Intentional cover cropping of nonessential artboard edges is permitted; essential branding, text, CTA, and disclaimer must remain visible.
- MUST check the default language and the longest/widest and tallest supported translations. Do not invent language variants for a monolingual creative.
- MUST inspect every animation stage, maximum CTA pulse bounds, and animation continuity across rotation, resizing, language switching, and date refreshes. Verify content updates without remounts or entrance/carousel restarts. Inactive features may be marked not applicable with a scope reason; do not add them solely for testing.

### 8.3 Functional checks and completion

For each affected SIP, verify applicable requirements after the final change:

1. Actual delivered HTML: every required state/orientation, correct assets/fonts/copy, no evergreen discount, no broken paths or unexpected overlaps.
2. Campaigns: immediately before/at/after activation and expiry, plus an active interior point; test complete restoration and configured timezone/year semantics. Verify live midnight/resume separately from frozen previews.
3. Layout: the complete viewport matrix and rendered checks in Sections 8.1–8.2; equal ticket padding/outside gaps and full pulse clearance. Explicitly approved layout exceptions do not waive viewport coverage.
4. Motion: approved sequence, multiple loop wraps, rotation/resizing/content updates without remounts or animation restarts, readiness, hide/resume, failed decode, and cleanup.
5. MRAID: absent/loading/throwing/replaced bridges, empty/non-string/trimmed destinations, one synchronous log and at most one open per activation, fullscreen and dedicated controls.
6. Packaging: applicable lint/checks and authorized build, final validators, exact HTML bytes, correct outputs. Recheck anything invalidated by later changes.

Record PASS / FAIL / UNTESTED; NOT APPLICABLE needs a scope reason. MUST use Chromium and WebKit where available and disclose unavailable coverage. Report actual-device and ad-host/AppLovin testing separately; browser emulation or a mock does not prove host acceptance. Explicitly required acceptance testing remains outstanding until performed. Generate screenshots only when requested, following Section 9.

**Do not call work complete with unresolved required decisions/assets, evergreen discounts, incorrect campaign behavior, in-scope layout defects, broken MRAID/interactions, failed validation, or oversized HTML.** Report concrete changes, exact bytes and paths when delivering HTML, verification, and remaining limitations. Documentation-only edits must not claim runtime enforcement was installed.

## 9. Screenshots — only when requested

- Capture the real current creative with fonts/assets ready, entrances finished, and fully visible animation phases. Do not fake UI, force hidden states, disable motion to stage frames, or substitute references.
- Cover required portrait/landscape and every implemented campaign. Full creative requests include every approved card/variation; narrow revisions may use clearly identified representative captures.
- One descriptive PNG sheet per SIP: dark background, white headings outside captures, full viewports at original aspect ratio, equal portrait sizes, landscape vertically centered beside portrait, narrow gaps. **Wrap long sheets into rows.**
- Save to `src/screenshot` unless another destination is requested. Export-only screenshots belong beside delivery copies, not inside protected SIP folders. Inspect the final PNG and link it; disclose missing coverage. No unsolicited screenshots or stale captures.
