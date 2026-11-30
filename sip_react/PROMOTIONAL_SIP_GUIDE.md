# Promotional SIP Guide — Mandatory Rules

Reusable for any brand. Applies to promotional creatives, not gameplay. **MUST** means an acceptance requirement. Read this guide and current project documentation before changes.

Priority: latest explicit user instructions → approved current-project requirements → this guide's defaults. Reuse settled approvals; ask only about unresolved decisions. References, copied code, and previous projects do not waive strict rules. Documentation alone changes no SIP or validator.

## 1. Scope and inspection — before implementation

- Identify every target SIP, required states/orientations, source versus export-only scope, and delivery location. Do not change adjacent projects or unrelated behavior.
- Inspect the project structure, relevant Markdown, actual implementation, package scripts/lockfiles, all active references, and actual asset contents. Check both `src/reference` and `src/assets/reference` when present. Watch relevant videos from beginning to end; read animation annotations.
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

## 3. Layout, assets, and long devices

- Match approved proportions, positioning, typography, layering, colors, and wrapping through measurement. Exclude only confirmed editor chrome from references. Do not stretch portrait into landscape or change the approved composition to fill extra space.
- Preserve the existing root-only scaling utility and approved artboards. In this template, retain `useScaleUI`, separate untransformed positioning/scaled inner layers, rounded rendered dimensions, and `--ui-*` variables. Do not force a portrait artboard onto a separate landscape composition.
- **Long devices:** preserve proportional content scaling in tall portrait and wide landscape. Where plain margins are approved, fill extra space with the closest approved background color. No stretched/repeated edge strips, artificial blur, white hairlines, or mismatched top/bottom/side margins. Use full-bleed artwork only where approved; keep its viewport layer outside the scaled content.
- Keep fullscreen `h-dvh w-full`, `viewport-fit=cover`, matching html/body backgrounds, and overscroll suppression. Avoid `100vh`/`100vw` sizing and blanket compositor hints that introduce seams or soft text. Inspect actual host dimensions rather than assuming desktop preview proves device behavior.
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

## 5. Animation and lifecycle

- Use only current reference instructions or explicit approval. Confirm unclear sequences such as “Pop — 2 Images”: order, alternate versus stacked, hold, transition, and loop. Do not inherit timings or add movement to static products by assumption.
- Put all authored motion in `src/index.css`; JSX controls named states/lifecycle only. No motion libraries, inline animation definitions, WAAPI, or JS visual frame loops. Authorized export-only edits may narrowly change the copy's bundled CSS.
- Preload/decode real images with bounded failure handling. Mount paused initial states, then start once after preparation and two nested animation frames. Keep backgrounds/scaling layers steady; guard StrictMode/re-entry and cancel stale callbacks, listeners, frames, and timers.
- One-time entrances must not replay on orientation changes; ongoing carousels must not restart. Preserve approved campaign entry behavior, hidden/MRAID visibility pauses, and entrance-to-idle handoffs without transform conflicts.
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
- Preserve source/HMR at `/`, `/index.html`, and `/dev.html`. `/creative.html` serves the exact latest internal build with no development injection and no caching; do not silently fall back to source. Use the actual server URL/configured output, preserve query parameters, relative MRAID, and preview validation. A development-only request does not authorize a build.
- **Export-only scope:** copy the existing HTML to the requested folder and edit only that copy. Leave SIP source, assets, dist, documentation, and screenshots untouched. Validate the changed copy and confirm original hashes remain unchanged. A future rebuild from unchanged source can restore the old behavior; disclose this.
- Preserve delivery names unless requested otherwise; no mandatory suffix. Account for every requested SIP. Do not commit/push without instruction.

## 8. Verification and completion

For each affected SIP, verify applicable requirements after the final change:

1. Actual delivered HTML: every required state/orientation, correct assets/fonts/copy, no evergreen discount, no broken paths or unexpected overlaps.
2. Campaigns: immediately before/at/after activation and expiry, plus an active interior point; test complete restoration and configured timezone/year semantics. Verify live midnight/resume separately from frozen previews.
3. Layout: portrait, landscape, tall/wide phone and tablet sizes when relevant; proportional scaling, matching margins, no seams, equal ticket padding/outside gaps, and full pulse clearance.
4. Motion: approved sequence, multiple loop wraps, rotation without entrance replay, readiness, hide/resume, failed decode, and cleanup.
5. MRAID: absent/loading/throwing/replaced bridges, empty/non-string/trimmed destinations, one synchronous log and at most one open per activation, fullscreen and dedicated controls.
6. Packaging: applicable lint/checks and authorized build, final validators, exact HTML bytes, correct outputs. Recheck anything invalidated by later changes.

Record PASS / FAIL / UNTESTED; NOT APPLICABLE needs a scope reason. Use available Chromium/WebKit coverage and report real-device/AppLovin testing separately. A mock is not host acceptance. Unavailable coverage must be disclosed; explicitly required acceptance testing remains outstanding.

**Do not call work complete with unresolved required decisions/assets, evergreen discounts, incorrect campaign behavior, in-scope layout defects, broken MRAID/interactions, failed validation, or oversized HTML.** Report concrete changes, exact bytes and paths when delivering HTML, verification, and remaining limitations. Documentation-only edits must not claim runtime enforcement was installed.

## 9. Screenshots — only when requested

- Capture the real current creative with fonts/assets ready, entrances finished, and fully visible animation phases. Do not fake UI, force hidden states, disable motion to stage frames, or substitute references.
- Cover required portrait/landscape and every implemented campaign. Full creative requests include every approved card/variation; narrow revisions may use clearly identified representative captures.
- One descriptive PNG sheet per SIP: dark background, white headings outside captures, full viewports at original aspect ratio, equal portrait sizes, landscape vertically centered beside portrait, narrow gaps. **Wrap long sheets into rows.**
- Save to `src/screenshot` unless another destination is requested. Export-only screenshots belong beside delivery copies, not inside protected SIP folders. Inspect the final PNG and link it; disclose missing coverage. No unsolicited screenshots or stale captures.
