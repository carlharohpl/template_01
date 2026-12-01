import { useEffect, useRef, useState } from "react";
import useScaleUI from "./hooks/useScaleUI";
import { calendarClock, subscribeCalendarClock } from "./hooks/calendarClock";
import { Cta } from "./components/cta";
import EndScene from "./components/endscene";
import useSound, { bindSoundGestures, handleUnlockGesture, playSound, retrySound, stopSound, waitForSoundCompletion } from "./hooks/useSound";
import clickAudio from "./assets/sounds/click.mp3?inline";
import swipeAudio from "./assets/sounds/endscene4.mp3?inline";
import endAudio from "./assets/sounds/endscene1.mp3?inline";
import logo from "./assets/img/factor-logo.webp";
import heading from "./assets/img/simple-meals-heading.webp";
import choices from "./assets/img/plenty-to-choose-from-heading.webp";
import instruction from "./assets/img/swipe-to-explore-instruction.webp";
import datePill from "./assets/img/yellow-date-pill.webp";
import hand from "./assets/img/swipe-guide-hand.webp";
import chickenNoodles from "./assets/img/grilled-chicken-zucchini-noodles.webp";
import steakShrimp from "./assets/img/steak-shrimp-broccoli-potatoes.webp";
import chickenMash from "./assets/img/grilled-chicken-mash-green-beans.webp";
import pestoChicken from "./assets/img/pesto-chicken-grains-broccoli.webp";
import peanutVegetables from "./assets/img/peanut-vegetables-grains-broccoli.webp";
import salmonRice from "./assets/img/salmon-rice-corn-peppers.webp";
import vegetablePasta from "./assets/img/vegetable-pasta-green-beans.webp";
import salmonLentils from "./assets/img/salmon-lentils-roasted-vegetables.webp";
import shrimpRice from "./assets/img/shrimp-rice-broccoli.webp";
import slicedPork from "./assets/img/sliced-pork-cabbage-green-beans.webp";
import sesamePatty from "./assets/img/sesame-patty-edamame-green-beans.webp";

const meals = [
  [chickenNoodles, "Grilled chicken with zucchini noodles"],
  [steakShrimp, "Steak and shrimp with broccoli and potatoes"],
  [chickenMash, "Grilled chicken with mash and green beans"],
  [pestoChicken, "Pesto chicken with grains and broccoli"],
  [peanutVegetables, "Peanut vegetables with grains and broccoli"],
  [salmonRice, "Salmon with rice, corn and peppers"],
  [vegetablePasta, "Vegetable pasta with green beans"],
  [salmonLentils, "Salmon with lentils and roasted vegetables"],
  [shrimpRice, "Shrimp with rice and broccoli"],
  [slicedPork, "Sliced pork with cabbage and green beans"],
  [sesamePatty, "Sesame patty with edamame and green beans"],
];
// Fixed repeated sequences: gestures never allocate additional nodes or meals.
const slots = Array.from({ length: meals.length * 3 }, (_, index) => ({
  slot: index - meals.length,
  meal: meals[index % meals.length],
}));
const formatDate = date => `Today, ${date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`;

// Decode mounted sources independently. Disposal cancels listeners and deadlines.
function prepareImages(images, signal) {
  return Promise.allSettled(images.map(img => new Promise(resolve => {
    let finished = false;
    let decoding = false;
    let timer;
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      img.removeEventListener("load", decode);
      img.removeEventListener("error", done);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const decode = () => {
      if (finished || decoding) return;
      decoding = true;
      try { Promise.resolve(img.decode?.()).catch(() => {}).then(done); }
      catch { done(); }
    };
    timer = setTimeout(done, 3000);
    signal.addEventListener("abort", done, { once: true });
    img.addEventListener("load", decode, { once: true });
    img.addEventListener("error", done, { once: true });
    if (img.complete) decode();
    if (signal.aborted) done();
  })));
}

export default function App() {
  const { appRef, wrapperRef } = useScaleUI(1080, 1920);
  const surfaceRef = useRef(null);
  const clickSound = useSound(clickAudio, { backend: "web", poolSize: 1, channel: "meal-click" });
  const swipeSound = useSound(swipeAudio, { backend: "media", poolSize: 4, overflow: "drop-new", channel: "meal-swipe" });
  const endSound = useSound(endAudio, { backend: "web", poolSize: 1, channel: "end-scene" });
  const [endScene, setEndScene] = useState(false);
  const endCueRef = useRef(null);
  const endStartedRef = useRef(false);
  const [date, setDate] = useState(() => formatDate(calendarClock.now()));

  const revealEndScene = () => {
    if (endStartedRef.current) return;
    endStartedRef.current = true;
    endCueRef.current = playSound(endSound, { replace: true });
  };
  useEffect(() => () => stopSound(endCueRef.current), []);

  useEffect(() => subscribeCalendarClock(calendarClock, value => setDate(formatDate(value))), []);

  useEffect(() => {
    const canvas = appRef.current;
    const wrapper = wrapperRef.current;
    const surface = surfaceRef.current;
    const cards = [...surface.querySelectorAll("[data-meal]")];
    const anchor = cards[meals.length];
    const cardEntries = cards.map((card, index) => ({ card, slot: slots[index].slot, visible: true, x: null }));
    const activeCards = [];
    const guide = surface.querySelector(".guide-hand");
    const controller = new AbortController();
    const unbindSounds = bindSoundGestures(surface);
    let disposed = false;
    let ready = false;
    let hostVisible = true;
    let pageHidden = false;
    let hasInteracted = false;
    let guidePhase = "swipe";
    let step = 780;
    let position = 0;
    let renderedPosition = 0;
    let viewportHalfWidth = 540;
    let cardWidth = 651;
    let uiScale = 1;
    let settlingReference = null;
    let pointer = null;
    let idleTimer;
    let guideTimer;
    let settleTimer;
    let fontTimer;
    let startupFrame;
    let resizeFrame;
    let inputFrame;
    let removeViewable;
    let layoutMetrics;
    let selected = false;
    let selectedCard;
    let cancelHandoff;
    let swipeHandle;
    const swipeHandles = new Set();
    const stopSwipes = () => {
      for (const handle of swipeHandles) stopSound(handle);
      swipeHandles.clear();
    };

    const interactive = () => ready && !disposed && !selected && !document.hidden && !pageHidden && hostVisible;
    const normalize = value => {
      const cycle = step * meals.length;
      return ((value + cycle / 2) % cycle + cycle) % cycle - cycle / 2;
    };
    // Keep the fixed, decoded sequences. Only nearby cards need moving/painting.
    // Include the full settling route so incoming neighbors are ready beforehand.
    const updateActiveCards = (from, to = from) => {
      const margin = viewportHalfWidth + cardWidth / 2 + step;
      activeCards.length = 0;
      for (const entry of cardEntries) {
        const start = entry.slot * step + from + 20;
        const end = entry.slot * step + to + 20;
        const visible = Math.max(start, end) >= -margin && Math.min(start, end) <= margin;
        if (visible !== entry.visible) {
          entry.card.classList.toggle("is-offscreen", !visible);
          entry.visible = visible;
        }
        if (visible) activeCards.push(entry);
      }
    };
    const paintCards = () => {
      for (const entry of activeCards) {
        const x = entry.slot * step + position;
        if (x !== entry.x) {
          entry.card.style.transform = `translateX(${x}px)`;
          entry.x = x;
        }
      }
      renderedPosition = position;
    };
    const paint = () => {
      inputFrame = null;
      updateActiveCards(position);
      paintCards();
    };
    // Preserve the rendered meal position when interrupting a settling gesture.
    const freeze = () => {
      // Read an interrupted CSS transition before making any style changes.
      let visiblePosition = renderedPosition;
      if (settlingReference && surface.classList.contains("is-settling")) {
        const transform = getComputedStyle(settlingReference.card).transform;
        if (transform !== "none") visiblePosition = new DOMMatrixReadOnly(transform).m41 - settlingReference.slot * step;
      }
      clearTimeout(idleTimer);
      clearTimeout(guideTimer);
      guideTimer = null;
      if (ready) guide.classList.remove("hand-entering");
      clearTimeout(settleTimer);
      if (inputFrame != null) cancelAnimationFrame(inputFrame);
      inputFrame = null;
      surface.classList.remove("is-settling", "is-guiding");
      settlingReference = null;
      position = normalize(visiblePosition);
      paint();
    };
    const positionGuide = () => {
      const centeredCard = cards[Math.round(-position / step) + meals.length] || anchor;
      guide.style.setProperty("--guide-center", "20px");
      guide.style.setProperty("--guide-anchor", "-50%");
      guide.style.setProperty("--guide-top", `${(centeredCard.offsetHeight - guide.offsetHeight) / 2 + 40}px`);
    };
    const startGuide = () => {
      if (!interactive() || pointer) return;
      canvas.classList.remove("scene-inactive");
      if (surface.classList.contains("is-guiding") && guideTimer != null) return;
      surface.classList.remove("is-settling");
      surface.classList.toggle("guide-tap", guidePhase === "tap");
      surface.classList.toggle("guide-swipe", guidePhase === "swipe");
      surface.classList.add("is-guiding");
      positionGuide();
      const duration = Math.max(...getComputedStyle(guide).animationDuration.split(",").map(parseFloat)) * 1000;
      guideTimer = setTimeout(finishGuide, duration + 200);
    };
    const scheduleGuide = () => {
      clearTimeout(idleTimer);
      if (!interactive()) return;
      if (!pointer) idleTimer = setTimeout(startGuide, 2000);
    };
    const finishGuide = () => {
      clearTimeout(guideTimer);
      guideTimer = null;
      if (!interactive() || pointer || !surface.classList.contains("is-guiding")) return;
      surface.classList.remove("is-guiding");
      guidePhase = hasInteracted && guidePhase === "swipe" ? "tap" : "swipe";
      scheduleGuide();
    };
    const guideEnded = event => {
      if (event.target !== guide) return;
      if (event.animationName === "hand-arrive") guide.classList.remove("hand-entering");
      else if (event.animationName === "hand-swipe" || event.animationName === "hand-tap") finishGuide();
    };
    const finishSettle = () => {
      if (!surface.classList.contains("is-settling")) return;
      clearTimeout(settleTimer);
      surface.classList.remove("is-settling");
      settlingReference = null;
      position = normalize(position);
      paint();
    };
    const settle = velocity => {
      const momentum = Math.max(-step * 1.5, Math.min(step * 1.5, velocity * 170));
      const target = Math.round((position + momentum) / step) * step;
      updateActiveCards(position, target);
      paintCards();
      settlingReference = activeCards[0];
      // WebKit resolves newly revealed cards lazily: commit every active start
      // pose before enabling the shared transition, once per release.
      for (const { card } of activeCards) void getComputedStyle(card).transform;
      surface.classList.add("is-settling");
      position = target;
      paintCards();
      settleTimer = setTimeout(finishSettle, 460);
    };
    const releaseCapture = id => {
      try { if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id); }
      catch { /* The host may already have cancelled this pointer. */ }
    };
    const stopPointer = () => {
      if (!pointer) return;
      // Releasing input must not cancel a pending or playing swipe cue.
      const id = pointer.id;
      pointer = null;
      surface.classList.remove("is-dragging");
      releaseCapture(id);
    };
    const down = event => {
      if (!event.isTrusted || !interactive() || pointer || !event.isPrimary || event.button !== 0) return;
      handleUnlockGesture(event);
      freeze();
      hasInteracted = true;
      guidePhase = "tap";
      swipeHandle = null;
      pointer = {
        id: event.pointerId, x: event.clientX, time: event.timeStamp, velocity: 0, scale: uiScale,
        startX: event.clientX, startY: event.clientY, distance: 0,
        dragStarted: false,
      };
      try { surface.setPointerCapture(event.pointerId); } catch { /* Window release still handles this gesture. */ }
      event.preventDefault();
    };
    const move = event => {
      if (!pointer || pointer.id !== event.pointerId || !event.isTrusted) return;
      pointer.distance = Math.max(pointer.distance, Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY));
      // Swipe immediately, while ignoring small contact jitter on a selection tap.
      if (!pointer.dragStarted && Math.abs(event.clientX - pointer.startX) <= 12) return;
      // The prepared media player is primed by native contact, before movement.
      // Each gesture uses a free prepared voice; earlier cues finish unchanged.
      if (!pointer.dragStarted) {
        const handle = playSound(swipeSound, { pendingMs: 750 });
        swipeHandle = handle;
        if (handle) {
          swipeHandles.add(handle);
          handle.finished.then(() => swipeHandles.delete(handle));
        }
      }
      if (swipeHandle?.status === "pending") retrySound(swipeHandle, event);
      if (!pointer.dragStarted) {
        pointer.dragStarted = true;
        surface.classList.add("is-dragging");
      }
      const dx = (event.clientX - pointer.x) / pointer.scale;
      const dt = Math.max(1, event.timeStamp - pointer.time);
      pointer.velocity = dt > 100 ? 0 : pointer.velocity * 0.3 + dx / dt * 0.7;
      pointer.x = event.clientX;
      pointer.time = event.timeStamp;
      position = normalize(position + dx);
      if (inputFrame == null) inputFrame = requestAnimationFrame(paint);
      event.preventDefault();
    };
    const up = event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      if (event.type !== "pointerup") stopSound(swipeHandle);
      let selectionCue;
      if (event.isTrusted && event.type === "pointerup" && pointer.distance <= 12 &&
          Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) <= 12) {
        const mealHit = activeCards.find(({ card }) => {
          const bounds = card.getBoundingClientRect();
          return event.clientX >= bounds.left && event.clientX <= bounds.right &&
            event.clientY >= bounds.top && event.clientY <= bounds.bottom;
        })?.card;
        selected = Boolean(mealHit);
        if (selected) {
          selectedCard = mealHit;
          stopSwipes();
        }
        selectionCue = playSound(clickSound, { gesture: event, replace: true });
      }
      const velocity = event.type === "pointerup" && event.timeStamp - pointer.time < 100 ? pointer.velocity : 0;
      const didDrag = pointer.dragStarted;
      if (didDrag && event.type === "pointerup") {
        surface.style.setProperty("--guide-direction", event.clientX >= pointer.startX ? "1" : "-1");
      }
      if (inputFrame != null) cancelAnimationFrame(inputFrame);
      inputFrame = null;
      stopPointer();
      if (selected) {
        freeze();
        canvas.classList.add("scene-completing");
        selectedCard.classList.add("meal-selected");
        canvas.inert = true;
        unbindSounds();
        cancelHandoff = waitForSoundCompletion(selectionCue, {
          minimumMs: parseFloat(getComputedStyle(selectedCard).animationDuration) * 1000,
          onComplete: () => { if (!disposed) setEndScene(true); },
        });
        return;
      }
      if (didDrag) settle(velocity);
      scheduleGuide();
    };
    const layout = () => {
      resizeFrame = null;
      if (disposed) return;
      const scale = canvas.getBoundingClientRect().width / 1080;
      const bounds = wrapper.getBoundingClientRect();
      const metrics = `${bounds.width}:${bounds.height}:${scale}`;
      // The initial ResizeObserver notification must not cancel the opening guide.
      if (metrics === layoutMetrics) return;
      layoutMetrics = metrics;
      freeze();
      stopPointer();
      const oldStep = step;
      const landscape = bounds.width > bounds.height;
      step = landscape ? 840 : 780;
      uiScale = scale;
      viewportHalfWidth = bounds.width / scale / 2;
      cardWidth = landscape ? 700 : 651;
      position = normalize(Math.round(position / oldStep) * step);
      surface.style.setProperty("--card-width", `${cardWidth}px`);
      surface.style.setProperty("--step", `${step}px`);
      surface.style.setProperty("--surface-width", `${bounds.width / scale}px`);
      paint();
      if (ready) {
        if (!hasInteracted) startGuide();
        else scheduleGuide();
      }
    };
    const requestLayout = () => {
      if (resizeFrame == null) resizeFrame = requestAnimationFrame(layout);
    };
    const syncActivity = () => {
      if (selected) {
        canvas.classList.toggle("scene-inactive", document.hidden || pageHidden || !hostVisible);
        return;
      }
      if (!interactive()) {
        freeze();
        stopPointer();
        canvas.classList.add("scene-inactive");
      } else {
        canvas.classList.remove("scene-inactive");
        if (!hasInteracted) startGuide();
        else if (!surface.classList.contains("is-guiding") && !pointer) {
          settle(0);
          scheduleGuide();
        }
      }
    };
    const hide = () => { pageHidden = true; syncActivity(); };
    const show = () => { pageHidden = false; syncActivity(); };
    const blur = () => {
      // A visible embedded preview can lose focus without losing viewability.
      // Cancel an interrupted gesture, but keep its idle guidance available.
      if (!pointer) return;
      freeze();
      stopPointer();
      if (interactive()) {
        settle(0);
        scheduleGuide();
      }
    };
    const focus = () => { syncActivity(); };
    const viewable = value => { hostVisible = Boolean(value); syncActivity(); };
    const transitionEnd = event => { if (event.target === settlingReference?.card && event.propertyName === "transform") finishSettle(); };

    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    surface.addEventListener("lostpointercapture", up);
    surface.addEventListener("transitionend", transitionEnd);
    guide.addEventListener("animationend", guideEnded);
    document.addEventListener("visibilitychange", syncActivity);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    try {
      if (typeof window.mraid?.isViewable === "function") hostVisible = Boolean(window.mraid.isViewable());
      if (typeof window.mraid?.addEventListener === "function" && typeof window.mraid?.removeEventListener === "function") {
        removeViewable = window.mraid.removeEventListener.bind(window.mraid, "viewableChange", viewable);
        window.mraid.addEventListener("viewableChange", viewable);
      }
    } catch { /* Browser lifecycle remains available without an ad host. */ }
    const observer = new ResizeObserver(requestLayout);
    observer.observe(wrapper);
    layout();
    canvas.classList.add("scene-preparing");
    guide.classList.add("hand-entering");
    surface.classList.add("is-guiding", "guide-swipe");
    const fontReady = Promise.race([
      document.fonts?.load('700 48px "Source Sans Pro"').catch(() => {}),
      new Promise(resolve => { fontTimer = setTimeout(resolve, 3000); }),
    ]);
    Promise.allSettled([prepareImages([...canvas.querySelectorAll("img")], controller.signal), fontReady]).then(() => {
      clearTimeout(fontTimer);
      if (disposed) return;
      positionGuide();
      startupFrame = requestAnimationFrame(() => {
        startupFrame = requestAnimationFrame(() => {
          startupFrame = null;
          if (disposed) return;
          ready = true;
          canvas.classList.remove("scene-preparing");
          canvas.dataset.ready = "true";
          if (interactive()) startGuide();
          else syncActivity();
        });
      });
    });

    return () => {
      disposed = true;
      ready = false;
      controller.abort();
      cancelHandoff?.();
      stopSwipes();
      canvas.inert = false;
      selectedCard?.classList.remove("meal-selected");
      canvas.classList.remove("scene-completing");
      unbindSounds();
      clearTimeout(idleTimer);
      clearTimeout(guideTimer);
      clearTimeout(settleTimer);
      clearTimeout(fontTimer);
      for (const frame of [startupFrame, resizeFrame, inputFrame]) if (frame != null) cancelAnimationFrame(frame);
      stopPointer();
      observer.disconnect();
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      surface.removeEventListener("lostpointercapture", up);
      surface.removeEventListener("transitionend", transitionEnd);
      guide.removeEventListener("animationend", guideEnded);
      document.removeEventListener("visibilitychange", syncActivity);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      if (removeViewable) { try { removeViewable(); } catch { /* Host disposed. */ } }
      surface.classList.remove("is-guiding", "guide-tap", "guide-swipe", "is-settling", "is-dragging");
      for (const { card } of cardEntries) {
        card.classList.remove("is-offscreen");
        card.style.removeProperty("transform");
      }
      canvas.classList.remove("scene-inactive");
      delete canvas.dataset.ready;
    };
  }, [appRef, wrapperRef, clickSound, swipeSound]);

  return (
    <main className="relative h-dvh w-full overflow-hidden overscroll-none bg-[#f1f1ea]">
      <div
        ref={wrapperRef}
        className="relative h-dvh w-full overflow-hidden overscroll-none"
      >
        <div className="absolute left-[var(--ui-left,0px)] top-[var(--ui-top,0px)] h-[var(--ui-height,1920px)] w-[var(--ui-width,1080px)]">
          <div
            ref={appRef}
            className="scene-preparing absolute left-0 top-0 h-[1920px] w-[1080px] origin-top-left scale-[var(--ui-scale,1)]"
          >
            <img
              src={logo}
              alt="FACTOR"
              className="entrance-logo pointer-events-none absolute left-1/2 top-[97px] w-[417px] -translate-x-1/2 select-none"
              draggable="false"
              data-entrance=""
            />
            <img
              src={heading}
              alt="SIMPLE MEALS"
              className="entrance-heading pointer-events-none absolute left-1/2 top-[227px] w-[479px] -translate-x-1/2 select-none"
              draggable="false"
              data-entrance=""
            />
            <section
              ref={surfaceRef}
              className="absolute left-1/2 top-[538px] z-10 h-[550px] w-[var(--surface-width,1080px)] -translate-x-1/2 cursor-grab touch-pan-y select-none landscape:top-[510px] landscape:h-[580px]"
              aria-label="Swipe to explore meal options"
              aria-roledescription="carousel"
            >
              {slots.map(({ slot, meal: [src, alt] }) => (
                <img
                  key={slot}
                  src={src}
                  alt={alt}
                  className="meal-card entrance-meal pointer-events-none absolute left-[calc(50%+20px)] top-0 w-[var(--card-width,651px)] max-w-none -translate-x-1/2 select-none"
                  draggable="false"
                  data-entrance=""
                  data-meal={slot}
                  aria-hidden={slot < 0 || slot >= meals.length ? true : undefined}
                />
              ))}
              <img
                src={hand}
                alt=""
                className="guide-hand hand-entering pointer-events-none absolute left-[calc(50%+var(--guide-center,120px))] top-[var(--guide-top,230px)] z-20 w-[190px] translate-x-[var(--guide-anchor,0%)] select-none landscape:top-[var(--guide-top,260px)]"
                draggable="false"
                data-entrance=""
                aria-hidden="true"
              />
            </section>
            <img
              src={choices}
              alt="PLENTY TO CHOOSE FROM"
              className="entrance-choices pointer-events-none absolute left-1/2 top-[1105px] w-[823px] -translate-x-1/2 select-none"
              draggable="false"
              data-entrance=""
            />
            <img
              src={instruction}
              alt="SWIPE TO EXPLORE YOUR OPTIONS."
              className="entrance-instruction pointer-events-none absolute left-1/2 top-[1394px] w-[822px] -translate-x-1/2 select-none"
              draggable="false"
              data-entrance=""
            />
            <img
              src={datePill}
              alt="Yellow date pill"
              className="entrance-pill pointer-events-none absolute left-1/2 top-[1502px] w-[842px] -translate-x-1/2 select-none"
              draggable="false"
              data-entrance=""
              aria-hidden="true"
            />
            <p
              className="entrance-date pointer-events-none absolute left-1/2 top-[1520px] w-[810px] -translate-x-1/2 select-none font-['Source_Sans_Pro'] text-[57.05px] font-bold leading-[66px] text-center text-black"
              data-entrance=""
            >
              {date}
            </p>
            <Cta />
          </div>
        </div>
        {endScene && <EndScene onReady={revealEndScene} />}
      </div>
    </main>
  );
}
