# CLAUDE.md

## 1. Mandatory workflow and ownership

**Every applicable rule is mandatory, including demos, future updates, empty boilerplates, finished games, and copied projects. An omitted STRICT label changes nothing. User scope restrictions and the stated exceptions apply throughout.**

1. **Inspect before editing:** read this guide and current code; identify actual states, assets, input, layout/motion, ALL audio callers, CTA/end card, calendar consumers, and build/dev setup. Record the working baseline and gaps; filenames, copied docs, an empty App, and old exports prove no compliance.
2. **Implement within scope:** enforce relevant rules and dependencies automatically, without another request. “Apply this guide” requires auditing sections 2–12 and fixing every applicable gap, including helpers, callers, and configuration. Preserve compliant code, working backends/mechanics, unrelated behavior/assets/layout/audio/lifecycle/MRAID; make minimal changes, no template-driven refactors or TODO-only migrations. Recheck when gameplay/assets/audio/cards change.
3. **Respect gates:** questions, reviews, documentation-only and build-only tasks authorize no unrelated runtime migrations. Do not restore discarded work, invent content, or activate unused consumers. Follow missing-asset/text approval and title/no-build rules; continue independent work while awaiting input. Section 12 screenshot delivery stays inactive unless explicitly requested; implementation-only temporary verification captures are allowed.
4. **Verify and report:** run applicable section 11 checks against source and affected exports when builds are authorized. Fix available-check failures/regressions; never weaken validators. Report each audited area as verified compliant, fixed and verified, inactive with reason, or blocked/untested with exact remaining work. Never claim full compliance, exact matching, or device smoothness without evidence. Copying this file executes no migration and does not guarantee tools load it.

**STRICTLY REQUIRED — reuse in future projects:** when asked to apply this setup to this template or another gameplay project, perform the inspection, implementation, and verification above in the TARGET project's actual code; copying/updating its guide alone is not completion. Identify whether it is empty, new gameplay, or an existing implementation; check its architecture and project-specific instructions before adapting anything. Repair applicable helpers, callers, and configuration together, preserving working mechanics, assets, audio backends, tested activation, and scene flow. Do not overwrite a working game with the empty template or copy another creative's paths, language declarations, compatibility hashes, or adapter edits without reviewing the target's own sources. Keep unused features inactive and report verified changes and remaining gaps. An explicit guide-copy/documentation-only or scan/review request stays within that scope; report needed code changes without silently applying a migration. Never claim another project's code is updated merely because this guide is present.

**Empty projects still require infrastructure:** implement/repair shared MRAID/CTA routing, readiness/cleanup, inactive end-scene scaffold, shared audio safeguards, scaling, packaging/validation, and dev/preview routing. Section 7 applies even without visible CTAs: repair legacy handlers and callers together, preserving raw scripts and source/export/decoded validation. Keep optional CTA/card/audio/calendar/countdown/gameplay consumers inactive; examples and unused assets authorize no content. Calendar utilities remain available but uninitialized until needed.

- React + JavaScript only — no TypeScript.
- Keep gameplay scenes in `src/App.jsx`, component filenames and asset folders lowercase. `src/hooks` contains exactly `base64Packaging.js`, `calendarClock.js`, `useScaleUI.js`, and `useSound.js`; no additional helper files there. Necessary shared image-readiness helpers stay local to App.jsx. Preserve established component ownership.
- Components are for separate scenes, reusable UI, or substantial interaction; simple images/one-off markup stay in App. No per-asset components/wrappers. Components own imports, markup, layout, styling, motion classes, local interaction; parents coordinate visibility/callbacks without layout overrides. Fragments allowed.

| File | Ownership |
| --- | --- |
| `src/App.jsx` | Gameplay/state, composition, scene flow, root `useScaleUI(1080, 1920)`. |
| `src/main.jsx` | Register shared `window.__mip.activateDestination = openDestination` before readiness/mount; idempotent `window.__mip.ready(init)`, media lifecycle, React `StrictMode`, HMR cleanup. |
| `src/hooks/useScaleUI.js` | Resize, pixel rounding, five `--ui-*` properties, two-layer canvas. |
| `src/components/cta.jsx` | CTA assets/layout/hit area/interaction; shared `openDestination()`. |
| `src/components/endscene.jsx` | Supplied HTML/asset/video card, overlay, readiness, fade, cleanup. |
| `src/hooks/useSound.js` | Shared SFX service: explicit pooled media/Web Audio, bounded resources, playback handles, native gestures/retries, mute/completion/cleanup. |
| `src/hooks/calendarClock.js` | Optional shared calendar utility, not a React hook. |
| `src/hooks/base64Packaging.js` | Node-only Vite preparation/Base64/validation/size plugin; never browser-import. Validates existing MRAID, does not inject its engine. |
| `src/index.css` | Tailwind, authorized local fonts, ALL project-authored motion. |
| `index.html` | Shell/resets, viewport background, ordered raw MRAID scripts. |
| `src/assets/` | Supplied assets; unused files authorize no text/fonts/SFX/demo UI. |

## 2. Exact screenshot/reference matching

**STRICTLY REQUIRED: Target 100% of the approved layout through measurement, not guessing.** Match every state's positions, dimensions, spacing, alignment, proportions, colors, authorized typography, and layering.

1. Confirm approved target when references differ; each panel is a separate gameplay state. Mechanics come from gameplay prompts, not visual inference.
2. Identify actual panel bounds; exclude only confirmed editor chrome, borders, letterboxing. Never crop to force aspect ratio. Artboard size alone does not locate assets.
3. Map each panel uniformly onto **1080 x 1920** (substitute dimensions only when explicitly approved):

   ```text
   scale = min(panelWidth / 1080, panelHeight / 1920)
   offsetX = panelX + (panelWidth - 1080 * scale) / 2
   offsetY = panelY + (panelHeight - 1920 * scale) / 2
   canvasX = (referenceX - offsetX) / scale
   canvasY = (referenceY - offsetY) / scale
   canvasWidth = referenceWidth / scale
   canvasHeight = referenceHeight / scale
   ```

   Never copy reduced-preview pixels directly or scale axes independently. Preserve `useScaleUI`/viewport-background exceptions.
4. Measure every top-left, width/height, alignment, z-order, shared row/column, gap, banner, logo, CTA. Apply values independently in owning elements; centered X = `canvasX + canvasWidth / 2`. Inspect native sizes/transparent padding: element bounds differ from visible artwork. Preserve aspect ratios; measured height does not authorize stretching/cropping.
5. Use supplied assets and the missing-assets/text approval procedure below; no fabricated placeholders. During authorized implementation, temporary browser captures of the running game are allowed for comparison with the supplied reference, using matching viewport/state/animation phase (especially CTA pulse). Store these verification captures outside the project in a temporary directory; preserve supplied references unchanged. Compare actual rendered bounds/pixel rounding using overlays/image differences where available; correct, recapture, repeat. These checks do not authorize creating `src/screenshot`, saving captures in the project, or delivering a screenshot sheet; section 12's explicit-request gate still applies.
6. Verify portrait/landscape and required banner/overlay viewport bounds without changing scaling architecture. Preserve accepted layouts. Report unresolved differences, asset/resolution/rendering limits, unavailable comparison tools/devices. Never claim Figma node coordinates from screenshots or exact/100% match without verification.

## 3. Independent assets and authorized text

### Images

Each foreground image, including components/end scenes, keeps its own import, `<img>`, canvas position, width, centering, z-index, motion classes. No generated composites, sprites, background stacks, canvas merging, shared sizing/position/transform groups, animation wrappers. Preserve supplied composites unless asked to split. Exceptions: viewport backgrounds, intentional bleed, supplied third-party HTML.

Use exact order/multiline structure; extra attributes follow `draggable`, one per line. Keep attribute values together. Replace placeholders with measured values/meaningful imports/readable asset-name alt text without extensions; preserve existing meaningful alt text:

```jsx
<img
  src={assetName}
  alt="Asset image name"
  className="pointer-events-none absolute left-1/2 top-[] z-30 w-[] -translate-x-1/2 select-none"
  draggable="false"
/>
```

- Tailwind directly on each tag; width only/natural proportions except intentional background/bleed sizing. No fixed-height stretching/cropping, copied example coordinates/names, empty utilities. Convert offsets when removing groups without moving assets.
- Preserve semantic controls/hit areas/containing blocks; controls must not become positioning wrappers. Keep image pointer/selection/drag protections.
- No default image/text motion except required CTA pulse. Define requested CSS first, apply classes directly.

### Missing assets and text: ASK AND WAIT

- **CTA artwork is supplied-only (section 7):** no HTML/CSS/text or generated replacement, and no recreation offer. Request missing artwork; keep the visible CTA unmounted. Semantic hit areas, accessible names, transparent end-scene overlays, and existing supplied-card buttons remain allowed.
- Before implementing any reference element, check supplied assets/composites and existing authorized implementations. For missing non-CTA artwork ask **“Will you provide these assets, or authorize recreating them?”** For text ask **“Will you provide these text assets, or authorize HTML text? If HTML, confirm the wording and font.”** Group missing items; stop dependent work and WAIT for assets or specific approval. Reuse prior explicit approval; continue independent work. Never silently omit required elements or claim completion while they are pending.
- Code recreation requires the same gate, including plain backgrounds, rectangles, borders, shapes, and non-CTA button surfaces: propose the method and ask **“I can recreate [element] from the reference using [HTML/CSS/etc.]. Should I code it, or will you provide an asset?”** Simplicity is no exception. Surface approval does not authorize missing lettering/logo/art; live text needs confirmed wording AND font. After approval, match measurements and follow asset rules.
- No unsolicited hardcoded copy or font selection/import/download/registration/use. Preserve supplied lettering, authorized fonts/text, dynamic/localized expressions, accessible names, and diagnostic logs. Screenshots, readable wording, available fonts, or general build instructions are not recreation approval. No OCR/transcription, guessed/system fonts, placeholders, screenshot crops, generated art, or CSS/canvas/SVG substitutes to bypass approval.

### Authorized live text

- Semantic `h1`-`h6`/`p`/`span`, independently positioned; no per-label wrappers/components. Preserve reading order, related inline emphasis, dynamic expressions. Images only for supplied artwork; no image-only attributes on text.
- Separate lines for opening tag, each attribute, content, closing tag; keep values together. One literal `className` holds static values in order: interaction; position/size/centering; selection; font family/size/weight/line-height/spacing; alignment/color; motion. No static style objects/computed builders/shared wrappers/generic classes hiding layout.
- Width/natural height, no clipped wrapping; identifying JSX comments optional. Authorized local fonts: `@font-face` family/style/weight in index.css, selected via Tailwind; verify positions/wrapping after load. No remote fonts.
- Interactive labels retain semantic controls/accessibility/click/focus/keyboard; typography on button/existing label. Decorative utilities cannot disable controls.
- Review changed assets/text for exact markup, independent positioning, dimensions/typography, valid utilities, proportions, scaling/reference match. No sample content to demonstrate rules.

## 4. Scaling, backgrounds, WebView seams

- Tailwind layout/resets; `scale-[var(--ui-scale,1)]`. Root-only useScaleUI, not children: `wrapperRef` uses `relative h-dvh w-full overflow-hidden overscroll-none`; transform-less outer layer uses `--ui-left/top/width/height`; fixed 1080x1920 inner `appRef` uses `--ui-scale`.
- Round rendered width/height FIRST, derive scale then offsets. Never merge positioning/scaling into one percentage-centered element. Fullscreen: `h-dvh w-full`, never `h-screen`/100vh/`w-screen`/100vw. Preserve wrapper/main/html/body overscroll suppression, matching creative html/body backgrounds, `viewport-fit=cover`.
- No canvas/positioning-container `will-change: transform`, `backface-visibility: hidden`, blanket compositor hints. For softness, cap width at native resolution or accept inherent scaled rendering.
- Full-bleed image/video background: viewport wrapper OUTSIDE scaled canvas, `absolute inset-0`, lowest z-index, `w-full h-full object-cover`, no centering translate; steady background. Bleeding images/videos/color divs: explicit width, intentional height only, `max-w-none`, `left-1/2 -translate-x-1/2` (avoids Preflight clamping).
- Hairline/flicker: check whole-pixel sizing, two layers, overscroll, compositor hints. Same-color paint boundaries: one full-canvas gradient/overlay with same-position hard stops. Colors absent from project: investigate host chrome/letterboxing/safe areas/matching backgrounds; project-colored strips require layout/paint checks. Desktop/emulation cannot disprove real-host defects.

## 5. Motion and lifecycle

**ALL project-authored motion belongs ONLY in `src/index.css`:** keyframes/classes/transitions/timing/easing/delays/fill/animated/readiness/visibility states for entrances, idles, CTA, scratch/reveal, fades, confetti, feedback, demos. JSX toggles named classes/lifecycle only. No inline/component/CSS-in-JS/HTML/Tailwind-config motion declarations or built-in/arbitrary motion utilities; no motion libraries, WAAPI, JS visual frame loops. Per-instance CSS variables may feed shared definitions; layout/startup rAF allowed. Preserve supplied third-party HTML under end-card exceptions; no injected project animation styles there.

Input-driven mechanics remain JavaScript: preserve scratch coordinate/hit testing, coverage calculations, and bounded rAF batching of actual pointer-driven mask/path updates. These are not decorative animation loops. Do not replace a working scratch surface to enforce CSS-only motion; authored entrance/reveal/fade timing and easing still belong in index.css.

**Active motion stays identical under `prefers-reduced-motion: reduce` and `no-preference`, including mid-play changes:** timing/delay/easing/iterations/trajectory/transform/opacity/appearance/completion. No preference-driven suppression/replacement (`motion-safe:`/`motion-reduce:`/matchMedia included), spoofing, blanket `!important`; fix source conditions. Keep readiness/hidden pauses, gameplay/user stops, finite completion, cancellation/cleanup. This authorizes no extra motion/loops/placeholders.

### Entrances

1. Preload real sources, attempt `HTMLImageElement.decode()` where supported. Handle cached/failed/unavailable/rejected decoding/cancellation with bounded fallback; one failure cannot block others.
2. Mount SAME assets in PAUSED initial CSS states. After preparation settles, wait TWO NESTED `requestAnimationFrame` callbacks, start once. No arbitrary delay/single-frame substitute, already-finished hidden entrance, remount restart. rAF is a rendering opportunity, not proof of WebView paint.
3. Animate foregrounds separately; backgrounds/scaling containers stay steady. Sync authorized SFX/hold/completion timers to guarded start, not mount/preload; use useSound/playSound/gesture unlock. Failed audio cannot block visuals; add no SFX.
4. Guard starts/cues/timers/handoffs once per entry, including StrictMode/rapid changes; cancel frames/timers/listeners/late callbacks on exit/unmount. Reset only intended replay, allow remount, retain missing/interrupted-animation-event fallbacks.
5. When implementing authorized entrances, each new creative and participating foreground gets a distinct cinematic entrance; delay differences alone are insufficient. Choreograph main/support/CTA pacing; rebuilds preserve motion. This rule does not add unsolicited entrances to existing/static assets or change approved motion during unrelated updates. Animate images directly, no wrappers/generated pieces/new art/background/whole-scene entrance. Perspective/3D allowed; finish readable, correctly oriented/proportioned/static-tilted, without mirroring/stretching/skew.
6. Preserve Tailwind v4 standalone centering `translate` (`-translate-x-1/2`/`-translate-y-1/2`). Travel uses otherwise-unowned `transform`; finish `none` for neutral bases or preserve base transform. Entrance/idle need distinct properties OR sequential removal with matched poses; delays alone do not fix fill conflicts. Asset-specific names/`animation-fill-mode: both` where needed; verify computed centering/final bounds.
7. Ordinary entrance work preserves end-scene transition/reveal/incoming motion, timing/readiness/sound sync/crossfade/shared definitions; use separate asset classes. Leave unimplemented end scenes unwired unless requested.

### Performance and interaction

- Prefer transform/translate/scale/rotate/opacity; never animate width/height/margin/top/left. Simple clip-path sparingly after checks; avoid large animated blur/filter/shadow.
- Entrance ease-out/tuned cubic-bezier; rotation linear; sway/pulse ease-in-out. Match loop endpoint poses AND velocities. Starting guides: main 450-900ms, support 250-500ms, stagger 60-140ms; tune to artwork/travel. CTA stays 1.6s. Decoration cannot delay essential input.
- Short pointer handlers; avoid whole-scene rerenders/layout churn, separate reads/writes, capture where needed, handle release/cancel. Scope gesture/scroll suppression to play surface; preserve synchronous native audio unlock/MRAID. Invisible controls cannot intercept taps.
- Target 60fps/~16.7ms on supported 60Hz devices; profile lower-powered hardware, bound particles/effects/textures/paint. Fix stutter without losing feedback/gameplay; CSS compatibility fallbacks stay in index.css.

### STRICTLY REQUIRED: reusable fireworks-style confetti

This replaces the previous confetti recipe. When confetti is requested or its implementation is explicitly in scope, use this specification; change defaults only when explicitly requested. Documentation reuse alone does not activate a celebration. Empty/no-confetti projects create no particles, listeners, or timers for this effect.

**Project settings: replace these three fields for each project.** Use the supplied or already-established flow; clarify an unresolved trigger/completion action before wiring it.

- Trigger: `[WHEN THE CELEBRATION SHOULD START]`.
- Colors: `[BRAND HEX COLORS OR MATCH EXISTING GAMEPLAY LAYOUT]`; resolve using the mandatory palette rule below.
- On completion: `[CONTINUE THE FLOW OR REMOVE THE EFFECT]`.

**Visual contract:** five powerful outward bursts of small rectangular confetti, followed by slow descent, rotation, and gradual fading. Play ONCE per trigger: no continuous shower, looping, or automatic replay. An explicit request for this effect authorizes its plain DOM rectangles and colors selected under the palette rule; it does not authorize unrelated artwork or UI.

**STRICT palette matching:** confetti MUST visually match the current gameplay layout and branding. Use explicitly supplied confetti/brand colors first; otherwise derive the palette from the project's actual primary and accent colors in its existing styles, theme, or supplied gameplay artwork. Prefer existing colors that remain visible against the celebration's background. Store the resolved hex colors in the single configuration object and snapshot that palette once per celebration; do not recolor active particles on rerender, resize, or orientation change. This project-specific palette selection is required and needs no separate approval when the colors are already established. Never carry another project's colors into a reused setup or automatically apply the example palette just because no hex list was supplied. Use the fallback below ONLY when neither an explicit palette nor a usable existing gameplay/brand palette is available.

**One configuration object:** keep ALL adjustable values below together, including count, origins, delays, palette, variation constants, motion stops, overlap policy, and bounded fallback allowance. Keep lifecycle control separate. CSS custom properties carry configuration values; motion declarations/keyframes remain ONLY in `src/index.css` under section 5. Never scatter tunable values across handlers/components or use inline animation declarations.

| Setting | Required default |
| --- | --- |
| Particle count | `260` |
| Particles per burst | `[100, 40, 40, 40, 40]` |
| Origins, viewport percentages | `[{ x: 50, y: 42 }, { x: 18, y: 26 }, { x: 82, y: 26 }, { x: 30, y: 58 }, { x: 70, y: 58 }]` |
| Burst delays, milliseconds | `[0, 180, 340, 520, 700]` |
| Fallback palette, only when no project palette is available | `["#0d3949", "#d79a4c", "#f5dfad", "#4a9297"]` |
| Overlap | Disabled unless explicitly configured |

Validate matching burst-array lengths, positive counts, a nonempty palette, finite nonnegative delays/positive durations, and `particleCount === sum(particlesPerBurst)`. Do not silently reduce the five bursts or 260 particles to mask performance problems.

**Deterministic particles:** generate values ONCE per celebration, using zero-based global particle index `i` across all bursts and zero-based `localIndex` within each burst. No `Math.random()`, per-frame generation, or regeneration on rerender/resize/orientation change. `firstBurst` means burst index `0`.

| Value | Formula |
| --- | --- |
| Angle | `angle = localIndex / particlesInBurst * 2 * Math.PI` |
| Horizontal displacement `x` | `cos(angle) * ((firstBurst ? 36 : 24) + (i % 4) * 8)` in `vw` |
| Vertical displacement `y` | `sin(angle) * (26 + (i % 3) * 10)` in `dvh` |
| Base width | `8 + (i % 10)` px |
| Base height | `12 + (i % 13)` px |
| Rotation `r` | `((i * 83) % 1080) - 540` degrees |
| Delay | `burstDelay + (i % 4) * 15` ms |
| Duration | `3300 + (i % 5) * 180` ms |
| Color | `palette[i % palette.length]` |

Scale particle dimensions with the existing project UI scale: rendered width `max(2px, baseWidth * uiScale)` and height `max(3px, baseHeight * uiScale)`. Make that existing scale available to the effect without adding a second scaling hook or scaling its viewport container. Origins/travel stay in viewport units; never scale them again. Viewport/unit and size updates must not regenerate particles, reset animation progress, or restart the celebration.

**Exact CSS motion:** `x`/`y` below are displacements from each burst origin, and `r` is the particle rotation. Use linear timing except the outgoing easing at 0%; one iteration and `animation-fill-mode: both`. The 3% stop changes opacity only; transform continues interpolating toward 18%.

| Stop | Opacity | Transform | Outgoing easing |
| --- | --- | --- | --- |
| 0% | `0` | `translate(0, 0) rotate(0deg) scale(0.2)` | `cubic-bezier(0.12, 0.8, 0.2, 1)` |
| 3% | `1` | No transform override | Linear |
| 18% | `1` | `translate(x, y) rotate(r * 0.6)` | Linear |
| 45% | `0.95` | `translate(x * 1.04, y + 9dvh) rotate(r) scaleX(0.8)` | Linear |
| 75% | `0.5` | `translate(x * 1.08, y + 25dvh) rotate(r * 1.35)` | Linear |
| 100% | `0` | `translate(x * 1.12, y + 45dvh) rotate(r * 1.7) scaleX(0.7)` | End |

Implement the formulas as valid CSS custom properties/`calc()` expressions or precomputed CSS values; the table is mathematical notation, not literal CSS function syntax. Preserve section 5's identical motion under both reduced-motion preferences.

**Integration and lifecycle are mandatory:**

- Follow the existing architecture. Use lightweight plain DOM particles with stable celebration/particle keys and custom properties for origin, dimensions, color, displacement, rotation, delay, and duration. No particle libraries, canvas replacement, JS visual frame loops, or per-particle React components. A reusable effect component may own configuration/markup; its controller owns trigger/active/completion state separately.
- Mount across the viewport OUTSIDE transformed/scaled gameplay content. Use a viewport-sized overlay with `pointer-events: none` and `aria-hidden="true"`; no focusable particles. Clip ONLY at viewport boundaries, never at burst origins, the design canvas, or letterboxing. Keep CTA hit areas, focus, shared MRAID routing, and gameplay input uninterrupted.
- Start immediately on the configured trigger with its scheduled burst delays; add no artificial startup wait. Guard each trigger identity so rerenders, StrictMode effect replay, resize, orientation changes, and visibility changes cannot replay it. Prepare configuration ahead of time where possible. Ignore extra triggers while active unless overlap is explicitly configured; do not create a backlog or silently restart the active effect.
- Pause CSS animations INCLUDING their delays while the page or ad is inactive, using existing document/page/MRAID viewability handling. Pause the completion/fallback clock too, then resume the SAME particles and remaining active time. An initially inactive trigger starts paused. Never finish or remove an active celebration merely because wall time passed while hidden.
- Derive total lifetime from `max(particle.delay + particle.duration)` across the actual particles: **4765 ms of active time with these defaults**. Clean up after the longest particle finishes; never complete on the first particle's `animationend`. Use matching-run event guards plus a bounded fallback based on that lifetime and a configured finite allowance for missing events. Completion/cleanup must run once even when events and timers race.
- On normal completion, remove particles and perform the configured completion action once. On scene cancellation/unmount, cancel timers/listeners/pending work and invalidate stale callbacks; do not advance flow through an obsolete completion callback. Release per-run references. Preserve unrelated scene timing and authorized motion.
- Add NO sounds unless supplied AND explicitly requested. Existing gameplay/scene SFX retain their own owners, activation, timing, overlap, and cleanup; confetti never adds or duplicates a cue.

**Required verification:** check palette consistency with the gameplay layout/branding and particle visibility against its background, the real trigger and all five burst counts/origins/delays, deterministic values, outward spread, slow descent, rotation, fade, scaled size minimums, and exact motion timings. Test portrait/landscape, resize mid-effect, both motion preferences, duplicate triggers/rerenders, overlap prevention, hidden/resume during delays AND motion, initially inactive triggers, longest-particle cleanup, missing/duplicate completion events, cancellation/unmount, no stale callbacks, and uninterrupted CTA interaction. Profile on available target browsers/devices, including iOS/AppLovin when relevant; report unavailable host/device coverage. Verify source and authorized exports without introducing demo UI into an empty project.

## 6. Authorized audio: inspect, preserve, optimize

**Whenever implementing gameplay, SFX, or scene flow—or applying this guide—inspect and repair missing shared audio safeguards automatically.** Section 1's scope gates apply; no second audio request is needed. Verify compliant code instead of replacing it.

- **Inspect first:** read gameplay/input/scene flow, the helper, EVERY caller (including dynamic/direct media, effects/timers/native inputs), and supplied-card integration. Before wiring/replacing anything, inventory each authorized entrance/feedback/win/end cue in a table: asset, trigger, backend, native activation, volume/loop/overlap, retry/stop conditions, completion dependency; record no-SFX cases, baseline, and gaps. Reconcile every cue afterward.
- **Inactive when unused:** retain/repair shared safeguards in empty/no-SFX projects, but no players/context/decoding/listeners/gesture bindings/playback; helper imports and no-source hooks initialize nothing. Keep App free of audio imports/owners/bindings until needed. Repeat inspection when SFX/gameplay are added; wire every authorized cue before delivery. No invented sounds, demos, or debug UI.
- **Shared service only:** use `src/hooks/useSound.js`; no component-local engines or player/context/decoding per tap. Repair preparation, bounded reuse, native activation/retry, ownership/completion, CTA exclusion, and cleanup together with callers. Preserve every asset/cue, timing, overlap, immediate feedback, mechanic, scaling/motion/flow/MRAID, and working scratch activation. Music/narration/video retain their separate lifecycle; do not blindly decode long tracks fully.
- **Backend choice:** prefer cached Web Audio for NEW frequent short SFX without an established backend; preserve device-tested media OR Web Audio. Never migrate just to match this guide or force all cues onto one backend. Select explicitly; no silent fallback or parallel playback of one cue. Before migration keep recoverable originals.
- **Diagnose and verify:** compare identical flows with SFX enabled/disabled; inspect frame/input/audio timing and optimize reuse/lifecycle first. For missing/delayed cues or extra unlock taps trace activation/readiness/cancellation/host behavior; compare explicitly selected prepared media if Web Audio remains unreliable. Neither bypasses autoplay. If lag persists, profile handlers/layout/rendering/image decode/memory. Never mask stalls with delays, missing/replaced feedback, duplicate triggers, or clipped cues. Verify reliability AND responsiveness for all scenes; repair/revert regressions. Desktop tests do not justify replacing device-verified playback. Follow section 11 and report unavailable devices/host coverage, not universal iOS smoothness.
- **CTA silence:** promotional links, `[data-sfx-exclude]`, `[data-cta]`, and end-card `Open offer` controls never activate/prime/retry/play audio. Preserve exclusion attributes and synchronous destination logging/navigation.

### Preparation and public API

- Import short effects with `?inline` so development and production use the existing Base64 asset pipeline. No runtime fetch, manual conversion, or decoding in input handlers. Invalid/missing assets or unavailable APIs must not freeze gameplay.
- Prepare `useSound(src, { backend, poolSize, desktopPoolSize, overflow, channel })` before relevant interactions. `backend: "media"` is the compatibility DEFAULT; choose `"web"` explicitly for buffered SFX. Do not infer backend from the gameplay name or user agent. No `lowLatency` option is implemented here; inspect/adapt callers when porting another project.
- `createSoundPool(src, options)` supports non-React owners, which MUST call `.dispose()`. React cleanup disposes on unmount/source/options changes; keep `channel` identities stable. `pool.ready` resolves true/false and `pool.error` reports preparation errors. For web, readiness includes decoding; for media, it confirms player construction, not audible playback permission or complete media loading. Check actual playback results too. Do not block input awaiting readiness.
- Shared limit: 32 allocated media players plus Web Audio voice slots. Web Audio also bounds cached assets at 32 and retained decoded buffers at 32 MiB, evicting unused settled entries as needed. Use small explicit voice counts; `desktopPoolSize` defaults to `poolSize`. Mobile detection includes touch-capable MacIntel iPadOS, not all touchscreen computers.
- Web: one shared interactive-latency context, cached concurrent decode promises/buffers, reusable gain slots, fresh single-use source nodes per cue. Media: bounded reusable players prepared once per owner and primed on eligible native gestures; no automatic switch when a play fails. A priming attempt is not proof that audible playback is allowed.
- `playSound(poolRef, { volume = 1, loop = false, pendingMs, replace = false, gesture = null })` is synchronous. It returns a playback handle or null; callers must tolerate null. Handle states: `pending`, `playing`, `ended`, `cancelled`, `failed`. Use `stopSound(handle)` / `.stop()`, `.muted`, `.paused`, `.duration`, `.currentTime`, `.ended`, `.finished`, and `ended`/`error`/`cancelled` events. Finished resolves status/reason/error; ONLY natural completion emits `ended`. Handles are not raw HTMLAudioElements: no `.play()`, `.pause()`, or assigning `.currentTime`. Inspect/adapt old callers that relied on those methods.
- One cue owner per action/state. `overflow: "replace-oldest"` replaces an occupied voice only when needed; `"drop-new"` protects active cues. Preserve intentional overlap. Optional `channel` groups pending/replacement ownership within the selected backend; do not use a channel to coordinate different backends. `replace: true` cancels active cues on that channel; newer requests supersede pending feedback, never queue a backlog.
- Web tap requests default to 250ms pending expiry; explicit `pendingMs` clamps to 0-2000ms. A loop with no explicit expiry remains owned until activation/cancellation; callers MUST cancel it on exit. Media retries use the same player with a 250ms throttle; optional `pendingMs` expires pending short feedback. Non-loop media has a 4s no-progress fallback by default. Preserve an owned scratch loop across idle mute/unmute; do not give it an arbitrary short tap expiry or rewind it during movement/retry.

### Native gestures, scratch/swipe integration, and lifecycle

- Bind `bindSoundGestures(gameplayRef.current, options)` once in an effect on a stable gameplay container; return cleanup. Native capture handles starts and tracked window releases, including iOS touchend when a control disappears. Duplicate bindings share listeners; cancellation/blur/hide clears tracking. Unrelated releases and synthetic events cannot unlock. Keyboard binding defaults off; enable only for already-authorized keyboard controls.
- Explicit callers use `handleUnlockGesture(nativeEvent)` synchronously in eligible native input, before requesting playback. It primes mounted media pools and resumes Web Audio; fresh gestures retry pending activation with identity guards so stale promises cannot overwrite newer attempts. Preserve the prepared iOS Web Audio activation source where applicable. No activation after timers/await/effects, no global tap-to-play listener, no per-frame resume or context recreation. Gesture helpers never execute gameplay actions.
- `playSound(..., { gesture: nativeEvent })` supports direct native-start playback. It does not replace the stable gesture binding/release path. Media first-start playback primes all mounted media voices. Do not rely on movement for initial activation.
- **STRICTLY REQUIRED — scratch integration:** inspect both helper and native scratch handlers; apply the shared safeguards without replacing the working scratch mechanic or activation path. Preserve tested coordinate/pointer ownership and first-touch behavior. Prepare scratch AND later win/end-scene pools before the first gameplay touch, retaining the proven pooled-media path where used and selecting it explicitly. Bind native gameplay gestures once; prime all prepared media pools on the first eligible contact and request the scratch loop synchronously at the existing valid interaction point. Never defer initial playback until `click`, release, a timer, or a second tap. Movement reuses the owned loop, with existing idle mute/unmute and no reallocation/decoding/seeking/restart. `retrySound(handle, nativeEvent)` is only for the still-active tracked scratch finger after its valid start; it retries paused, unmuted media at most once per 250ms. Callers enforce finger ownership and release/cancel behavior. Stop/cancel on completion, scene exit, hide, or disposal; muted pending playback must not become audibly stale. Verify first-contact scratch sound, sustained strokes, idle/release/cancel, win completion, and end-scene sound together; passing the scratch loop alone is insufficient. Preserve an established working Web Audio path too; the word "scratch" alone never authorizes a backend migration.
- **STRICTLY REQUIRED — one-shot swipe SFX:** when the authorized interaction calls for one full sound per swipe, use exactly FOUR preloaded, reusable media players through the shared helper (`backend: "media", poolSize: 4, desktopPoolSize: 4, overflow: "drop-new"`). Prepare them before interaction; create no players during input. Preserve the existing valid-swipe detection, gameplay, native iOS activation, and ownership-safe retry path. Request ONE non-looping cue per recognized swipe, not per movement event; retries belong to that same request and must not duplicate playback. Allow all four cues to overlap and finish naturally: never stop, rewind, replace, or restart an occupied player to serve another swipe; reuse only free players. If all four are busy (including pending activation), DROP the new request without queuing it. Do not mute or stop cues on idle or finger release; do not use `replace: true`. Selection, document/host hiding, scene exit, or disposal MUST stop ALL owned swipe cues and cancel pending retries so no stale sound starts later. Verify first and repeated swipes, four overlapping cues, a skipped fifth request, reuse after completion, full playback after release, and cleanup together. This rule applies specifically to one-shot swipe feedback; retain the preceding continuous scratch-loop behavior where that is the authorized mechanic. Empty/no-SFX projects initialize nothing.
- `setSoundMuted(true)` cancels active/pending sounds; unmute never replays them. Document visibility/pagehide/MRAID viewability loss cancels obsolete playback and suspends Web Audio. Return to view does not assume activation survived; retain fresh-gesture retries. Hidden/mounted scenes must explicitly stop their handles. Preserve host listener cleanup and stop sounds before reusing/discarding their owners.
- Release players, active sources, gains, retries, listeners, and watchdogs on completion/disposal as appropriate. Guard late play/decode/resume callbacks and StrictMode remounts. The final Web Audio owner closes the shared context after synchronous remount reuse. Web watchdog: 2s stalled context progress or missing end after duration + 1s context time; media non-loop watchdog: 4s without playback progress. Progressing media gets its full duration, including late starts. Loops remain scene-owned and require explicit cancellation.
- Do not set `navigator.audioSession.type` automatically. Only an explicitly approved mute/interruption/host policy may opt in with feature detection, error handling, and ownership-safe restoration. Add no debug UI or diagnostics unless requested. Backend choice alone does not guarantee iOS smoothness.

### Prevent SFX cutoff during scene transitions

**STRICTLY REQUIRED: Inspect the cue lifecycle and measure its duration before changing scene timing.** Preserve assets, pools, native activation, retries, and authorized cue timing.

- Use `waitForSoundCompletion(handle, { minimumMs, onComplete })` to wait for BOTH the scene's minimum display duration and the actual instance's completion. A nominal duration or fixed delay from the play request cannot account for late starts. Handle failure/cancellation/unavailable playback via the bounded failure path; never label them natural completion.
- Keep one guarded handoff per entry. Return/call the helper's cleanup on exit/unmount; it cancels the old handle and minimum timer and suppresses stale completion. Backend watchdogs settle stalled playback and stop the old cue before handoff. Do not replay a cue to satisfy the gate or let late retries overlap the next scene.
- Stop unrelated sounds before the final cue. For scratch, stop the loop before win playback; start the end-scene cue only after win completion/failure fallback and existing end-scene readiness. Preserve other timeouts, 500ms end-scene fade, and CTA behavior; destination opening never waits for audio.

## 7. Shared MRAID and CTA

**Zero `window.open` references in shipped source, comments, strings, dead code, headers, supplied cards, generated/decoded HTML.** No aliases/bracket notation/other globals/obfuscation, location navigation, hardcoded URLs, fake bridge, preview/error navigation fallback. This unbundled guide's explanations must not enter creative comments.

### Raw engine in index.html

Preserve FIRST `<script src="mraid.js"></script>` in head, then raw non-module inline scripts in order:

1. `trackMraidReadiness()` / `window.isMraidUsable(bridge)`, with WeakMap readiness records per bridge instance.
2. `window.__mip.ready(fn)` and literal `window.__mip.openDestination = function handleMraidOpen() { ... }`.
3. `window.__mip.setupMediaViewability()`.

Keep the approved raw navigation function literal/unminified here; validation compares its parsed executable structure, not comment text. Read `window.mraid` live on EVERY activation; require callable `window.mraid.open`, callable `window.isMraidUsable`, and `window.isMraidUsable(window.mraid)` inside try/catch before `window.mraid.open(destinationUrl)`. No cached bridge/open-method aliases, bare/local `mraid`, or bridge forwarding. Retain live `window.mraid.getState() === "loading"` initialization gating and idempotence. Missing bridges do not navigate. Unknown/throwing readiness requires a ready event from THAT SAME bridge; an old instance must never authorize its replacement. Readiness callbacks ignore stale/cancelled initialization.

Preserve raw `window.mraid.isViewable()`/`viewableChange` media handling and supplied-card media visibility. Lifecycle cleanup MUST remove listeners from the registering instance: retain a bound removal callback, e.g. `window.mraid.removeEventListener.bind(window.mraid, "viewableChange", listener)`, not a cached bridge variable or a cleanup lookup on a replacement bridge. Apply this to audio, calendars, video, readiness, repeat setup, and HMR/unmount. Do not change working playback backends to satisfy alias validation.

### Reserved tracking names: zero occurrences

**STRICTLY REQUIRED: In the MIP, only the parent playable reads the platform-injected `window.clickTag`. Never declare a bare/local `clickTag`, write/initialize/overwrite that property, or copy `parent.clickTag` into a child. This applies to source, supplied/decoded cards, and exports, with ONLY section 8's exact validated standalone-runtime exception before import preparation.** No alternate URL globals or fallback chains, including on minified window aliases. Use neutral helpers/locals such as `openDestination` and `destinationUrl`; update all definitions, callers, exports, object properties, string lookups, iframe snippets, and patch markers together.

Reject case-insensitive substrings matching `clickTag1|click[-_]?through` anywhere in delivered HTML/JS, including helper names, comments, strings, dead/generated code, evaluated HTML templates, and recursively decoded HTML (Base64 data URLs AND plain encoded constants). This forbids the former `openClickthrough` name too. Documentation and Node-only validation patterns are exempt but MUST NOT enter exports. Preserve encoded binary media; fix maintained HTML/templates, then repackage. No blind whole-document replacements; when only an export exists, edit a copy and preserve its original.

### One synchronous destination handler

- Gameplay CTAs and the full-screen end-card overlay call exported `openDestination()` from cta.jsx. main.jsx registers that SAME function as `window.__mip.activateDestination` before any card mounts. Internal supplied-card offer buttons call only `parent.__mip.activateDestination()` synchronously, directly or through section 8's validated `window.__sipActivate()` adapter; do not copy tags/bridges, resolve destinations, call MRAID directly, or log in the embedded child. The shared function logs exactly one unconditional `console.log("CTA clicked")` immediately before `window.__mip.openDestination()`, including missing/loading/throwing cases. No duplicate/bypass/conditional log or deferred navigation; log means activation, not success.
- Resolve `var injectedUrl = window.clickTag; var destinationUrl = typeof injectedUrl === "string" ? injectedUrl.trim() : "";`. Trim strings; missing/non-string/empty/whitespace values resolve to `""`. No other property lookup or invented destination. A usable bridge MUST receive explicit `window.mraid.open("")` for an empty destination; never argument-free calls or `about:blank`. Runtime host URLs need no local destination and do not block builds.
- Require the live-bridge guards above. This readiness helper is project-specific, not a standard MRAID API. Preserve try/catch/error logging; missing/loading/unusable returns silently, no "CTA blocked" warning. Final parent calls require explicit arguments, including an empty string. Child direct MRAID navigation is rejected even with an explicit argument.
- Controls stop propagation: one activation/log, at most one MRAID call. Preserve event bindings, touch handling, and existing deduplication; no timer/effect/animation deferral. Dedicated CTAs render Cta; overlays use shared helper. Scene-only Continue buttons never click out.

### CTA layout, pulse, silence

- `cta.jsx` exclusively owns supplied asset/imports, markup, position/size/centering/z-order, appearance, hit area, motion classes, local handling. Parents only render `<Cta />`/coordinate visibility/callbacks: no layout props/className/style overrides or positioning/sizing/motion wrappers. Empty button stays unmounted without supplied CTA art.
- **Supplied artwork ONLY:** use the user's CTA asset, including its visible lettering. Never recreate its appearance or label using HTML/CSS/text, generate replacement CTA art, or offer recreation as a missing-asset alternative. Request missing artwork and wait for it. Retain the semantic button/accessibility, shared MRAID routing, one activation/log, required pulse/hit area, and CTA silence.
- Independent image + accessible semantic button/static focus indication. Centered hit area covers full **1.2x width AND height**; update together without changing containing block.
- Image `.animate-scale-pulse`: scale 1 at 0%/100%, 1.2 at 50%; `animation: scale-pulse 1.6s ease-in-out infinite` ONLY index.css. Never restore 1.12/change timing/easing. Start on appearance or after optional entrance; retain readiness/hidden pauses and identical reduced-motion behavior.
- Optional entrance uses distinct properties/sequential handoff. Activation adds no press/bounce/ripple/shake/fade/exit effect; never restart/pause/accelerate/replace pulse. Keep mounted/classes stable; click-out immediate, visible pulse continues.
- **No CTA SFX:** no attach/preload/unlock/play on appearance/pulse/hover/focus/pointer/touch/click/keyboard; no useSound/playSound/Audio/media calls or indirect scene-cue workaround. Promotional/full-screen controls only stop propagation, shared-log, synchronous MRAID. Preserve separately authorized gameplay/BGM/end-scene media; only explicit later CTA-audio authorization changes this prohibition.

## 8. End scenes and HTML compatibility

Use `endscene.jsx`: App owns flow; the component owns content/interaction. Every supplied type needs the full-screen overlay and readiness-gated 500ms fade below. **Without a supplied card, keep `endSceneHtml = null`: no placeholder/import/iframe/media/listeners/decoding.** Temporary fixtures stay outside the shipped app/export.

- **HTML SIP:** import editable `.html?endcard`; use the generated decoded HTML directly in iframe `srcDoc`, never `src` or a second decode. Keep `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"`. Cards are trusted same-origin content; isolated/cross-origin use requires explicit review. Preserve parent-owned media visibility and supplied orientation/media/readiness/layout/motion. Internal offer buttons delegate under section 7; no tracking/bridge forwarding. An overlay does not sanitize forbidden code/comments.
- Preserve supplied internals except scoped tracking/MRAID integration repairs and the narrow preparation exceptions below. Inspect EVERY replacement and validate imports/decoded content; same-path cards update through Vite on save and repackage on rebuild, moved/renamed imports must retain `?endcard`. Same filename proves no compatibility. No blanket tracking/readiness repair; incompatible code fails. Keep old cards/assets unless deletion is requested; do not alter binary media. Packaging does not wire components or update old exports.
- **Assets:** root useScaleUI/two-layer layout, no child hooks. **Video:** no useScaleUI; `w-full h-full object-cover`.
- **Overlay, every type:** transparent semantic button OUTSIDE the scaled canvas on the viewport wrapper; `type="button"`, `aria-label="Open offer"`, `data-sfx-exclude=""`, `absolute inset-0 z-30 h-full w-full`. Stop propagation; shared activation once. Retain focus/keyboard/dedicated CTA without duplicate activation; hidden overlays cannot intercept gameplay.

### Base64 packaging and decoder

Encode the ENTIRE prepared HTML as UTF-8 Base64 at BUILD TIME via `.html?endcard`, embedding images/fonts/audio/video. Keep outer shell and raw MRAID unencoded. Fix the playable, NEVER the checker extension or validation. For the build-generated `data:text/html;base64,...` string `packaged`, generate exactly this decoding structure:

```js
const endSceneHtml = new TextDecoder().decode(
  Uint8Array.from(
    atob(packaged.split(",")[1]),
    c => c.charCodeAt(0)
  )
);
```

Export for existing iframe `srcDoc`; no alternative payload extraction, `.slice(...indexOf(",") + 1)`, raw-HTML replacement, or second decode. Preserve content, countdown, gameplay/motion/SFX/MRAID/readiness/cleanup.

Verify exact intended-prepared-HTML UTF-8 round-trip (including non-ASCII) and unchanged source bytes during preparation. With a supplied card, run the Base64 checker on the ACTUAL current export under section 10 gates; fixtures/source/old exports/cardless exports do not prove acceptance. Report unavailable checks. **Never suppress/downgrade/misrepresent the separate embedded-document coverage warning:** Base64 acceptance does not prove full embedded-document inspection.

### Import preparation and standalone compatibility

**STRICTLY REQUIRED — preserve supplied HTML:** fix embedded end-scene compatibility in Vite preparation at the ORIGINAL `.html?endcard` path. Never rewrite the original HTML, create a patched HTML copy, or switch imports to a duplicate. Apply only reviewed startup/readiness, CTA delegation, and visibility/lifecycle adjustments IN MEMORY in dev AND production before validation/Base64. Preserve visuals, videos/media bytes, orientation, animations, text, gameplay, SFX, and scene flow. No broad script stripping, guessed engine conversion, checker changes, validator bypass, or suppressed coverage warnings.

Use `base64Packaging({ endSceneCompatibility: { [existingRelativeHtmlPath]: { sourceSha256, replacements: [{ kind, find, replace }] } } })` only when a supplied card needs a reviewed adapter. Hash the original UTF-8 source with SHA-256; `kind` is `startup`, `cta`, or `visibility`. Each exact `find` must match ONE complete inline JavaScript statement/declaration; replacements must preserve embedded media references/payloads. Changed source, ambiguous/missing matches, overlapping edits, or invalid prepared output MUST fail for review; never just refresh the hash to silence a failure. Adapt the known startup to shared parent readiness, CTA to shared parent activation, and visibility to the existing parent/host lifecycle with cleanup; preserve working supplied behavior. All existing navigation/media/language/Base64/decoded-output/size checks still run. Empty boilerplate keeps `endSceneCompatibility: {}` and `endSceneHtml = null`; no demo/card/import/listeners/timers are activated.

Other narrow in-memory exceptions remain: remove exactly empty `src=""` on source directly inside runtime-filled video; exact standalone adapter below; recognized calendar preparation (section 9); language metadata (section 10). All embedded navigation delegates to the parent; reject incompatible calls, never revive blanket argument-free-call correction or override the parent's injected destination. Verify original source bytes and import path remain unchanged, expected decoded prepared content, and real startup/CTA/visibility/media behavior in live preview AND the current production export when builds are authorized. Explicit no-build scope keeps exports untouched; report production verification as not run.

In `id="sip-builder-config" type="application/json"`, ONLY `videos.portrait.name`, `videos.landscape.name`, and `dynamicTexts.<index>.font.fileName` may retain original-upload basenames without `/`, `\`, `:`; require no duplicate file or metadata removal. Actual src/URL/path/remote/arbitrary JSON/Base64/raw HTML/navigation remain validated. Distinguish JSON parsing from validation errors.

Only when separately authorized to modify a SIP's STANDALONE delivery, back up its original before scoped manual integration edits and preserve its media/fonts/layout/motion/orientation/lifecycle. Embedded compatibility alone never authorizes these source edits; use the in-memory path above. Do not delete its engine merely to pass embedded validation:

1. `standaloneMraidRuntime(shell)` supplies the validated first two raw index.html scripts plus synchronous `window.__sipActivate()` and `window.__sipReady(callback)`. Put EXACT runtime in ONE inline `<script data-mip-standalone-runtime="v1">` with no other attributes; one relative mraid.js declaration first. Route taps/readiness through those entries; no second destination handler/tag write/bridge forwarding/fallback/CTA audio.
2. `prepareStandaloneSip` validates against the CURRENT engine, then replaces the marker IN MEMORY with `parent.__mip.activateDestination()` / `parent.__mip.ready(callback)` wrappers, before calendar preparation/validation/Base64. Embedded: only parent resolves/logs/opens. Standalone: its own guarded live bridge, one log.
3. Reject changed/duplicate/external markers, extra runtime code, unadapted engines, and invalid content outside markers. No arbitrary-code discard or validation bypass; synchronize affected runtimes when the parent engine changes. Already-delegating cards need no marker.
4. Verify standalone AND actual embedded readiness, missing/loading/throwing/replaced bridges, trimmed/empty/non-string targets, one log/call, media/orientation/cleanup, and parent-only decoded navigation. Check each complete document appropriately; standalone acceptance does not prove MIP acceptance. Report missing checker/device coverage.

### Mandatory fade

- Same mounted wrapper, initially `visible = false`: index.css `.end-scene-fade { opacity: 0; transition: opacity 500ms ease-out; }` and `.end-scene-fade.is-visible { opacity: 1; }`. No hard cut, alternate entrance, inline transition, remount, reduced-motion shortcut.
- Wait iframe onLoad, settled image preload/decode (failure handled), or available video-frame data/existing ready poster; THEN two nested rAF. Keep ~1200ms missing-readiness fallback sharing the SAME guarded two-frame scheduler/reveal. No single-frame/timer replacement for normal readiness or repeated fade/sound/callback on late events. Retain previous scene/background/poster behind loading/reveal to prevent white flashes.
- Reveal starts authorized useSound/playSound with gesture unlock (failure cannot block; no new SFX), parent onReady once if used. Preserve crossfade/completion/focus/overlay/MRAID. Cancel frames/fallback/listeners/late callbacks on exit; reset only intentional replay/entry, allow remount, preserve readiness/hidden pauses.

## 9. Conditional calendar and preview URLs

**Activate only for dynamic calendar dates, weekdays/months, or holidays in gameplay OR end cards.** Static artwork/ordinary elapsed/countdown timers do not qualify. Neither view needs it: no calendar import/init/exposure/listeners/bundle/date UI/URL mutation. End-card-only calendars authorize no gameplay date labels.

**Inspect actual rendered content, not names such as "dynamic date".** Time-only tokens such as `{HH}:{mm}:{s}` and countdown/count-up displays stay on real time, even with `?date=` present; remove unused preview wiring when no calendar consumer exists. For custom holiday/date overlays, explicitly read the shared `window.__mip.calendarClock` before rendering; preserve supplied ranges, priority, annual recurrence, format, and typography. Standalone fallback may retain its validated parser with the search captured once, but embedded rendering MUST prefer the shared clock. Preserve real-time midnight/lifecycle scheduling and verify delayed mounting plus two timezones.

### STRICTLY REQUIRED: EC-FIX-IT parameter compatibility

- **Conditional and automatic within authorized implementation:** whenever dynamic calendar dates, holiday/promo schedules, or multiple languages are introduced, changed, or audited under this guide, inspect and implement the applicable compatibility below without a separate reminder. Inspect BOTH gameplay and supplied end scenes by content, including custom/minified code and decoded HTML. Documentation-only work installs no runtime behavior. Preserve working architecture, visuals, copy, media, SFX, MRAID, and scene flow; do not modify the extension or weaken validators.
- **Dates:** use the shared clock and validated `?date=YYYY-MM-DD` behavior below. Verify actual rendered dates, normal device-date behavior, invalid-date fallback, and preview isolation. An end-scene-only calendar activates only necessary shared infrastructure, never gameplay date UI. A date display alone does not imply a holiday schedule or dropdown entry. Keep countdowns on the independent real-time source below.
- **Holiday/promo discovery:** preserve the actual schedule, timezone, boundaries, recurrence, overlap priority, and default content. Prefer literal `{ startDate: "YYYY-MM-DD", endDate: "YYYY-MM-DD", text: "..." }` rows for new fixed inclusive ranges. Existing supported implementations may retain their format; inspect the available detector before adapting custom/computed or annual schedules. Never flatten recurrence, change campaign behavior, or invent ranges just to obtain detection.
- **One schedule, visible to inspection:** runtime selection and any inspection data MUST derive from the same authoritative schedule. Verify readable data in localhost HTML/accessibly loaded frames AND the final export; data only in imported React/JS modules may be invisible to EC-FIX-IT. When necessary, expose safely serialized, non-executable inline JSON derived from that schedule through existing preparation/rendering, escaping HTML-sensitive content. No separately maintained detection list, fake globals, unused sample ranges, or external data dependency. Supplied HTML remains immutable; any preparation must obey section 8's authorized in-memory paths, never create a copy or bypass adapter review.
- **End scenes:** verify supported date/range discovery in the actual packaged Base64 document and the rendered iframe, including when gameplay has neither feature. Successful Base64 packaging alone proves neither range detection nor parameter propagation. Review inaccessible frames, computed content, and unsupported encodings; report detection gaps instead of claiming universal coverage.
- **Languages:** preserve existing translations and device-language selection, support `?language=` for implemented languages, and verify parameter delivery before each consuming scene renders. Follow section 10's discovery, accurate `acs-languages`, custom-format review, and gameplay/end-scene equality requirements. English-only gameplay plus a multilingual card remains a mismatch unless an explicit fallback policy is approved and implemented; this section grants no exception or invented translations.
- **Detection is not language support:** EC-FIX-IT's language dropdown is a fixed preview list, not discovered creative languages. A detected `.get("language")` reader, locale override, or metadata tag does not prove translated content; a custom reader may work without being recognized. Test actual selection and text/assets for every declared language. Do not add dummy readers or rewrite working selectors merely to satisfy a heuristic.
- **Acceptance:** test localhost AND the actual authorized production export with EC-FIX-IT. For ranges, compare detected dates with the real schedule and test before/at/inside/at-end/after each range, overlaps, and applicable year rollover; verify date-only previews separately. Test language/device selection, unsupported-language fallback, and date/language combinations in every consuming scene. Test URL parameters with extension overrides OFF, then with overrides ON, so the extension cannot mask missing native readers; confirm countdown independence. Preserve title/no-build gates. If the extension, host, or build is unavailable, report precisely what is unverified; fixtures/build passes alone are not acceptance.
- **No consumers:** if neither scene uses these features, add no calendar imports/listeners/timers, schedules, inspection data, translations, switchers, or parameter mutation. Retain inactive helpers and required English-only `acs-languages="en"` metadata. Apply each feature independently; language-only content does not activate a calendar.

### Countdown clock: mandatory real-time source

Apply to next-local-midnight countdowns when introduced/modified or when applying this guide, including supplied cards. Preview tools can freeze zero-argument Date/Date.now at noon; the countdown must remain independent.

- EVERY update: use finite `performance.timeOrigin + performance.now()` when available, otherwise `Date.now()`. Construct current time as `new Date(timestamp)`.
- Construct a separate `new Date(timestamp)`, call `setHours(24, 0, 0, 0)`, then compute `Math.max(0, midnight.getTime() - timestamp)`. Recalculate timestamp AND next midnight every update; never decrement a starting duration or assume a 24-hour local day. Preserve local timezone/DST and daily rollover.
- No dependency on `?date=`, `calendarClock`, or `window.__mip.calendarClock`; no calendar imports/init/exposure/subscriptions solely for timers. Never override global Date/Date.now in shipped code or change unrelated clocks, visuals/formatting, motion, cadence, cleanup, or scene flow.
- **No countdown means documentation only:** add no countdown UI/helpers/imports/listeners/timers. Documentation work authorizes no runtime edits.
- **Verify runtime changes** on localhost AND actual production exports/affected cards, subject to title/no-build gates. Temporarily freeze zero-argument Date and Date.now at local noon, preserving explicit-timestamp construction and performance timing. Check performance-derived time instead of false 12 hours, `?date=` independence, recalculation, midnight rollover, and >=2 timezones including DST. Separately test Date.now fallback with performance unavailable and Date unmodified. Remove overrides; report deferred/unavailable checks. Docs/fixtures/old exports alone do not verify the actual runtime.

### Shared clock

- Reuse calendarClock.js singleton BEFORE render/mount; expose `window.__mip.calendarClock` for trusted cards. Recognized `.html?endcard` calendar imports automatically import/expose SAME singleton, including card-only cases. No copied parsers/new clocks on entry.
- `parsePreviewDate`/`createCalendarClock`: FIRST `URLSearchParams.get("date")`, exact YYYY-MM-DD, numeric `setFullYear()` (years 00-99 included), local `setHours(12, 0, 0, 0)`, compare year/month/day to reject rollover. No UTC keys or `new Date("YYYY-MM-DD")` parsing. Valid preview freezes until reload; now() returns fresh Date objects. Invalid/empty/absent uses device date except missing-date auto previews below; not time-of-day simulation.
- All calendar displays/lookups use shared clock; preserve requested format/locale independently of URL format, no unauthorized copy/fonts. Apply offsets/recurrence AFTER base: `resolveSipEffectiveDate(calendarClock.now().getTime(), dateRecurrence, dateOffsetDays)`. Viewing-date holidays use unoffset clock.
- Reuse `localDateKey`, `validateHolidayRanges`, `holidayText(clock,ranges,defaultText)`: valid inclusive local dates, start<=end, string text, FIRST configured match then default. Fixed-year ranges do not recur automatically; no invented ranges/changed recurrence.
- Never replace Date/Date.now or affect animation/elapsed/debounce/click/analytics/video/lifecycle/countdown/count-up clocks; timer preview needs separate authorization. Normal views use `subscribeCalendarClock` with cleanup: refresh midnight/focus/pageshow/visibility/resume/supported MRAID viewability; schedule midnight using REAL device time/DST. No preview midnight timer/duplicate subscriptions.

### Automatic previews (only when calendar active)

- `readAppLovinPreviewSearch`: accessible immediate HTTPS parent exactly `playable.applovindemo.com`, case-insensitive `/Preview/`, `/Preview/index.html`, `/Preview/mobilePreview.html`; same-origin child path starts `/phaser/`.
- Explicit creative date wins/prevents insertion. Otherwise use parent date (including invalid/empty/duplicates); unrelated child parameters cannot hide it. If absent in BOTH, set today's LOCAL key via `url.searchParams.set("date", localDateKey(new Date()))`, `parent.history.replaceState(parent.history.state, "", url.href)`; initialize from resulting search.
- `readLocalPreviewSearch()`: top-level `window.parent === window`, `file:` OR HTTP(S) hostname exactly `localhost`, `127.0.0.1`, `[::1]`, any port. If date absent, add today's LOCAL value with own `history.replaceState(history.state, "", url.href)`. Applies dev/exported HTML at runtime, never baked into build.
- Construct URLs with `Reflect.construct(URL, [value])`. Preserve existing dates (even invalid/empty/duplicates), all query values including AppLovin thm/h/h2/h3/n/n2/n3, hash/history state. Standard serialization may normalize encoding/empty separators. No hardcoded/UTC date, reload/navigation/new history entry.
- Catch blocked parent/history access without blocking creative. Never expand mutation to LAN/lookalikes/ordinary remote sites/embedded local previews/unrelated protocols/cross-origin parents/live ads. Auto-added today freezes until reload; edit `?date=YYYY-MM-DD` (or `&date=` with existing query), then Enter/reload. URL edits alone do not recreate clock.

### End-card detection/transport

- Keep `calendarEdits`/`prepareEndCardCalendar`: recognized import preparation in memory, dev+production BEFORE validation/Base64. No disk rewrites, runtime decoded-string patches, copied helpers, blanket timestamp replacement.
- Recognized: zero-arg new Date receivers of toLocaleDateString/toDateString/getFullYear/getMonth/getDate/getDay; direct Date.now or new Date().getTime as FIRST resolveSipEffectiveDate argument; direct Intl.DateTimeFormat(...).format(new Date()) with supported calendar-only options. Preserve formatting/offset/recurrence/other args. Existing `window.__mip.calendarClock` references activate too; timestamp/countdown-only code must not.
- Generated import exposes clock before mount; prepared HTML bridges exact `parent.__mip.calendarClock` before inline date scripts. Trusted same-origin access; bundled helper reuses accessible parent clock. Search fallback: own nonempty query, parent query, empty (srcdoc does not inherit query).
- Isolated frames/separate URLs require explicit validated-date URL/message transport, sender/expected-origin/schema/date checks, initialization BEFORE display. Preserve params using safe URL/searchParams.set; transport not automatic, no-override production uses real date.
- Detection is NOT data-flow analysis: review variable dates, custom/minified formatters, computed options, time-of-day mixes, inline handlers/unrecognized logic; wire explicitly. Correct ambiguous rejected SIP bases, never silence errors/rewrite unrelated timers. `validateHtml` scans executable scripts in whole export and recursively decoded HTML/SVG; recognized unconverted expressions fail. Gameplay uses shared clock directly, no export-only patch. Passing packaging alone does not prove arbitrary-card compatibility.

## 10. Single-file builds and validation

### Mandatory declared-language metadata

**Every delivered HTML needs exactly ONE `<meta name="acs-languages" content="..." />` directly in head.** Declare only working device-language/`?language=` support: lowercase comma-separated codes, no spaces/duplicates, ALWAYS `en`. English-only creatives, ordinary SIPs, and empty templates use `en`.

- Configure ONLY existing `base64Packaging({ gameplay, endScenes })` in vite.config.js; no separate language file. Default `gameplay: "auto"` inspects main inline scripts and reachable local JS/JSX via Vite-resolved imports, re-exports, aliases, and literal dynamic imports. Skip node_modules, unrelated/unimported files, and separately packaged cards. Never infer languages from prose/filenames/browser locale/arbitrary objects/example lists. Default to en ONLY with no recognized dictionary AND no unresolved signal.
- Recognize literal `translations`/`TRANSLATIONS` objects (optionally `Object.freeze`), corresponding window assignments, and default JS/JSON imports bound to those names. Default JS exports must be literal objects or recognized named dictionaries. Also recognize JSON scripts with `type="application/json"` and those IDs; `export { default as translations }`/TRANSLATIONS and chained `export { default }` must work identically. Unrelated JSON is not automatically a dictionary.
- Dictionaries require en, valid lowercase codes, and identical nonempty literal-string message keys across locales; nested objects allowed. Reject partial sets/missing messages/spreads/computed or duplicate keys/unsupported dynamic shapes. All recognized gameplay dictionaries must agree; never union partial sets.
- Generate dev/output metadata; maintained source shell keeps en. Reload development when the language set changes; otherwise preserve HMR. Use the recognized dictionary as runtime selection source; remove unused dictionaries. Discovery does not prove selection, dead-code elimination, or translation quality; unimported translations do not count.
- **Unresolved signals fail auto mode with a language-review-required error, NEVER silently en.** Inspect device-language reads, language/lang/locale lookups, language-related HTML attributes/inline handlers, unfamiliar language-key objects, independent language arrays, and recognizable custom i18n imports/calls, including imported/embedded JSON. Ordinary selectors are allowed with a recognized dictionary in the same scene graph; unfamiliar dictionaries/lists/custom i18n still require review beside one. Signals are bounded clues, not evidence of supported codes.
- Unsupported formats—custom i18n, dynamic dictionaries/exports, arbitrary renamed bindings, computed dynamic imports, or sources outside the graph—require verified explicit arrays: e.g. `gameplay: ["en", "vi"]`; `endScenes` maps project-relative HTML paths to arrays or `"auto"`. Never add unimplemented codes or set `["en"]` just to silence errors. Explicit mode bypasses discovery ONLY; metadata/consistency/Base64/coverage checks remain.
- **Review every supplied SIP before delivery even after an automatic pass:** inspect custom/minified logic and text in artwork; test each declared language through actual device-language/`?language=` selection in BOTH scenes. Record verified lists for unsupported formats; report unavailable/unverified paths. Static checks cannot detect every implementation.
- Unlisted `.html?endcard` entries independently inspect their own inline JS/JSON; generate metadata in memory BEFORE Base64. Recognized dictionaries update stale lists while retaining structural/syntax validation. Without a recognized dictionary, existing multilingual declarations require explicit review, not silent removal. Explicit declarations must match configuration. Reject duplicate/misplaced tags, invalid codes, missing en, and mismatches; preserve supplied source/content/media/calendar/countdown and section 8 decoder.
- **Every imported card's language set MUST equal gameplay's.** Fail mismatches with actionable errors; no union/dropped languages/invented translations. Fix actual selection/translations/configuration. Unused card entries contribute no languages. Any future English fallback needs an explicitly approved exception, verified per-scene selection, accurate metadata, and separately scoped implementation/validator change; a declaration alone never bypasses equality. Standalone deliveries need their own accurate metadata; embedded preparation does not update their source.
- Keep shell/raw MRAID unencoded and unchanged except metadata; validate final, written, and decoded HTML. SVG/images need no HTML language tag. Retain size/packaging/coverage checks.
- Verify en defaults, reachable dictionaries/re-exports, ignored unrelated inputs, unresolved-signal errors with/without dictionaries, explicit lists, message completeness, multilingual generation/formatting, missing/duplicate/invalid tags, mismatches, unchanged source/raw MRAID, dev aliases, and actual exports under build gates. Exercise real language switching separately.
- **Empty:** `gameplay: "auto"`, `endScenes: {}`, `endSceneHtml = null`; no dictionaries/signals yields en. Metadata authorizes no translations/switcher/gameplay/card/timer activation.

Prefer Yarn: `yarn dev`, `yarn build`, `yarn preview`, `yarn lint` (both lockfiles exist). No permanent test suite or `test:build` command configured.

- **Before every build**, check the `<title>` in `index.html`. If the tag is missing, empty, or contains only whitespace, **ask the user what title to use and wait for their answer before building**. Insert their supplied title, then continue the build. Never guess a title or build with a missing/blank title. This applies to all builds, including template, validation, temporary-output, and production builds. If a nonblank title already exists, preserve it and build without asking again.

**Every production build MUST retain final validation. Never disable checks, raise limits, suppress failures, or deliver invalid output as successful.**

- vite.config.js retains React, Tailwind, vite-plugin-singlefile, `base64Packaging()`, `assetsInlineLimit: () => true`, `modulePreload: false`. Exactly ONE `dist/index.html`: no separate JS/CSS/media/copied public assets or 1MB asset cutoff.
- All used gameplay/end-scene images/audio/video/fonts/SVG: Vite asset flow/supported local CSS, valid nonempty Base64. Unused assets need not ship. No multimedia `?raw`/`?noinline`/`?no-inline`; Base122 not implemented.
- `.html?endcard` inlines supported local media and Base64-encodes ENTIRE prepared document at BUILD TIME; generated module UTF-8-decodes for iframe. Source stays editable; no manual source blobs, `.html?raw`, complete raw HTML strings in JS, runtime btoa on raw imports. Source scripts/styles already inline except mraid.js; fix unsupported references. Same-path replacements repackage; moved/renamed imports retain suffix. Plugin does not wire React components.
- Outer HTML shell, gameplay JS/CSS, validator-visible MRAID stay UNENCODED. Single-file does not mean encoding outer document.
- **No empty assets:** reject `<link rel="icon" href="data:," />`/equivalent in source/cards/exports, even favicon suppression. Requested favicon needs nonempty valid Base64 image/correct MIME, not a changed prefix.
- **Safe URLs:** `Reflect.construct(URL, [value])`; no shipped JS call/constructor-shaped `URL(...)` tokens, including case/whitespace variants/comments/strings (host falsely reads CSS assets). Keep `validateUrlTokens` on outer/decoded HTML/SVG WITH or WITHOUT calendars. CSS needs valid Base64/supported fragments.
- Before EVERY build scan source/supplied HTML for empty data/forbidden navigation. AFTER bundling/inlining validate AND verify written output: canonical nonempty Base64, UTF-8/document round-trip against intended prepared content, decoded HTML/SVG, src/href/poster/srcset/etc., CSS URLs, raw HTML/calendar/navigation checks, preserved raw MRAID. Inspect EVERY generated creative. Encoding hides no violations; fix source/rebuild affected exports, not export-only patches.
- mraid.js stays FIRST and sole host-provided external resource exception. No runtime external-resource loading/inlined fake bridge.
- Actual final HTML max **5,000,000 bytes**, not gzip/5MiB; fail above with size+limit. Target **<=4,900,000 bytes**, retain warning above target, report delivered bytes (decimal MB optional).
- Compression is NOT automatic: keep recoverable originals outside output, optimize largest working-copy media, rebuild/revalidate to target. Preserve quality/transparency/proportions/display dimensions, audio content/timing, required assets/SFX/gameplay/end scene. Never remove required content/recompress the only original repeatedly; review lossy quality, report constraints if target cannot be met acceptably.

### Local development and production preview

- **Source:** `/`, `/index.html`, and alias `/dev.html` MUST serve Vite source with HMR/React Refresh and preserved queries. Saved edits update automatically (Vite reload allowed when HMR cannot replace); never serve dist here, disable HMR, or require a build/manual refresh.
- **Export:** `localCreativePreview()` intercepts GET/HEAD `/creative.html` ONLY, before Vite transforms. Serve exact last-built index.html from this project's configured output (default dist), with HTML type, byte length, `Cache-Control: no-store`, no dev imports. Missing output: 503 with build instructions; other read errors: 500. No source fallback or automatic build; updated exports need authorized rebuild and reload. Never present old output as current.
- Dev imports (`/@vite/client`, React Refresh, source modules) are expected. Run self-contained checks against export/creative.html; never suppress results or strip dev dependencies to fake compliance.
- **Explicit dev-only/no-build scope overrides routine rebuild rules:** run dev, verify updates, do not build/rewrite exports. Retain all future packaging checks.
- Route by pathname on any Vite-reported port, not hardcoded host/port; preserve queries/calendar previews. Every project serves its own output and needs this configuration.
- Keep local-only empty `/mraid.js` response for dev/preview; no fake bridge or production inclusion. On ALL source aliases preserve exactly one `<script src="mraid.js"></script>` in head. Keep `localMraidFallback` post-HTML transform restoring the relative value via parsed script-attribute locations when Vite rewrites it to `/mraid.js`; no arbitrary-string rewrite, duplicate hiding, HMR removal, or production-script changes.
- Verify aliases/HMR/saved edits/query preservation/local bridge, export byte equality/GET/HEAD/no-store/no dev imports, missing-output behavior, and another available port. Export preview stays byte-for-byte unchanged; no weakening tracking/Base64/size/other validation. Retain this infrastructure through resets.

## 11. Required verification and resets

Run applicable checks for changed behavior, including section-specific tests above. Fix available failures; lint runtime changes and rebuild affected exports under title/no-build gates. Report unresolved differences and unavailable device/browser/host coverage; lack of devices does not waive implementation. Desktop/emulation/fixtures/screenshots prove neither physical audibility/smoothness nor full supplied-card/platform acceptance; distinguish local substitution from actual AppLovin upload.

| Area | Required verification |
| --- | --- |
| Completion SFX | Normal/delayed/blocked/error/stalled playback; duplicate events; exit/unmount cleanup; both minimum-duration/cue-completion orders. Active cue ends before normal handoff, failure settles/stops before next cue; no replay/cutoff/overlap/stuck state, handoff once. |
| Audio | EVERY cue: first native touch/drag without extra click; sustained movement/idle/release/cancel, rapid actions/overlap/replacement/replay/delayed win/end. Web: shared context/cache, bounded voices/memory, slow/rejected decode, missing APIs, pending/rejected resume/fresh-gesture retry, stale settlements/expiry. Media: bounded reuse, all-pool priming, no per-movement allocation/restart, throttled same-request retries/protected cues/no stale playback. Both: immediate input, completion, source changes/StrictMode, mute/CTA exclusion/hide/resume/MRAID viewability/disposal/listener/timer cleanup; no-source stays inactive. Compare SFX on/off frame/input/audio timing in dev + authorized exports. Test physical iPhone Safari/uploaded ad WebView and available Android/desktop, silent mode/headphones/Bluetooth as relevant; report measured coverage. Preserve device-tested backends; lost sounds/feedback, extra unlock taps, or clipped cues never count as improvements. |
| Motion/layout | Available Chromium/WebKit/iOS Safari/WKWebView/Android Chrome/WebView/desktop/real devices/hosts. Intermediate/final bounds/poses, entrance-idle handoff/audio sync/full flow/transitions/replay; portrait/landscape/resize/orientation, rapid input/interrupted drag, hide/resume, delayed/failed decode, repeat entry/unmount during preparation. Both motion preferences and mid-play changes; once-only starts/cues/timers, cleanup/pauses/missing animation events; no flash/clipping/distortion/transform conflicts. Profile stutter/long tasks/input lag. |
| CTA/end card | Source/supplied/decoded/evaluated templates/ALL affected exports: forbidden names/navigation/tag writes/cached bridges/direct child calls, first script/raw parsed guards/renamed callers, recursive decoding; parse classic/module scripts appropriately and JSON as JSON. Test pointer/keyboard/touch, ready/missing/loading/throwing/replaced bridges/stale events/bound removal; injected trimmed/empty/absent/non-string values, ignored alternate properties, unchanged tag, explicit empty argument, one log/call, no fallback. Exercise actual internal-card delegation AND overlay/gameplay activation, iframe/media/SFX/shared CTA. Fade: intermediate/final opacity, normal/delayed/missing readiness/fallback, late/repeated loads/unmount/replay/remount; one fade/cue/callback, no white flash/hidden interception, preserved scaling/MRAID. Check delivery filenames/count/no stale variants; requested ZIP must match validated files. Test target-platform uploads/taps when available; mocks are not acceptance. |
| Calendar | Dev AND actual exports/cards, >=2 timezones. Valid 2026-10-29/2027-01-01/2028-02-29; invalid 2026-02-29/2026-02-30/2026-13-01/2026-00-01/2026-10-00/2026-1-1/hello/empty; absent/unrelated/duplicate params including invalid-first. Holidays: boundaries/neighbors/default/overlap/nonrecurrence; offsets/mutation resistance/delayed mount/freeze/reload/midnight/resume/DST/cleanup. AppLovin/localhost/loopback/top-level file insertion, child priority/iteration params/hash/history, no repeated/out-of-scope mutation, blocked access. Gameplay-only/card-only/both/neither/timer-only: clock before iframe, card-only preview without gameplay UI, native timestamps intact, unused module absent. Preserve gameplay/motion/input/audio/MRAID; no dev-only flag; inaccessible outer query alone is insufficient. |
| Packaging | Dev+production: preparation leaves source bytes unchanged after reviewed integration edits; intended decoded content/exact standalone replacement/empty video-source correction/parent delegation. Reject marker mismatch/duplicates/extra code/invalid surrounding content, missing/external media, malformed/empty Base64/raw HTML/forbidden navigation/argument-free MRAID/oversize. Check allowed metadata and path/invalid filename labels. Never weaken validators for tests. |

**Resets preserve ALL permanent infrastructure in sections 4–10:** shared MRAID engine/CTA routing and validation; CTA ownership/pulse/silence; inactive audio backends/resources/native activation/retries/completion/cleanup; end-scene overlay/readiness/fade/media; Base64/compatibility/calendar/language/safe-URL/outer-decoded-written validation/size; dev/preview routing and relative-MRAID post-transform. Explicitly retain `standaloneMraidRuntime`, `prepareStandaloneSip`, calendar helpers and `readLocalPreviewSearch()` loopback/AppLovin/file support.

Remove only requested test controls/imports/state and authorized test files; supplied assets only when explicitly requested. Without a supplied card keep `endSceneHtml = null`, no iframe/media/listeners/demo; retain inactive scaffold with full-screen accessible overlay, srcDoc sandbox, two-frame readiness, 1200ms fallback, 500ms fade. Replace null with a real `.html?endcard` import only when supplied.

Before removing calendar wiring, check BOTH scenes: retain clock if either consumes it; otherwise verify unbundled/uninitialized/no URL insertion. Empty reset initializes no audio/card/calendar. Zero card imports means zero packaged cards, not disabled checks. Exercise retained helpers/packaging/routing through temporary fixtures, rebuild affected exports under gates, never ship test runtime/fabricated cards or claim removed UI was tested. Resets never weaken this guide.

## 12. Screenshot sheet: explicit request only

**Deliver screenshots/create project screenshot folders ONLY on explicit request** (“give me screenshots”, “capture game scenes”, equivalent). References, image inspection, normal gameplay work, saving files, or editing/discussing this guide do not trigger delivery. A narrower screenshot request overrides the default sheet below; folder-only requests authorize no capture.

**Temporary verification exception:** during authorized implementation, capture the running game to compare references/check affected behavior; store in a temporary directory OUTSIDE the project, Git, and exports. Leave references unchanged. This permits no project screenshot folder, sheet, or delivery. Documentation-only work/receiving a reference authorizes no capture; explicit user restrictions prevail.

1. **Destination:** reuse project-relative `src/screenshot`; create only when explicitly requested or needed for requested screenshots. Here: `D:/template_01/mip2/src/screenshot`; copied projects use their own src. Deliver ONE descriptively named combined PNG directly there; no competing `screenshots`, nested folder, or separate state PNGs unless requested. Keep temporary captures outside project; preserve references/unrelated existing images.
2. **Real flow:** inspect actual browser gameplay/results/end scene; no assumed mechanic/state count, fabricated states, or reference-image substitution. Report empty/missing/unreachable states.
3. **Capture:** use current dev source unless production requested (title/no-build gates still apply; old export is not current proof). Reach states through normal interactions. No game-code/DOM hidden-state changes, replacement UI/art, translation, device frames, or branding/language/content/viewport/flow changes.
4. **Readiness:** every capture waits for artwork/fonts/text, completed finite entrances/reveals/fades, and settled orientation/media. Observe rendered output, not just fixed delay; capture fully visible idle phases without disabling motion. Report capture limits.
5. **Viewports:** gameplay/results portrait ONLY, equal portrait dimensions; end scene portrait AND landscape. Preserve complete viewports/safe areas/proportions; no cropping/stretching.
6. **Sheet:** actual gameplay order LEFT TO RIGHT, end scene last with portrait then landscape side by side. Portraits equally sized/TOP-ALIGNED; landscape vertically CENTERED against end portrait's image area, not heading. Resize uniformly only.
7. **Style:** DARK background, narrow consistent gaps, WHITE descriptive headings outside screenshots. Gameplay/results end in `PORTRAIT`; end-pair heading in `PORTRAIT + LANDSCAPE`. Preserve game branding/language; no unrelated copy/decorations.
8. **Verify:** deterministic composition of real captures; inspect saved PNG for order/sizing/alignment/centering/proportions/full viewports/readiness/legible headings. Confirm destination, provide link, disclose missing states/coverage; never call incomplete capture complete.
