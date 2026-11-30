import { useCallback, useEffect, useRef, useState } from "react";
import clickSfx from "./assets/sound/click.mp3?inline";
import spinSfx from "./assets/sound/sfx4.mp3?inline";
import reelResultSfx from "./assets/sound/reveal1.mp3?inline";
import endSceneSfx from "./assets/sound/end-scene.mp3?inline";
import background from "./assets/img/background.webp";
import logo from "./assets/img/okx-logo.webp";
import enHeadline from "./assets/img/en/headline.webp";
import enSupport from "./assets/img/en/subtext.webp";
import enTagline from "./assets/img/en/tagline.webp";
import viHeadline from "./assets/img/vi/headline.webp";
import viSupport from "./assets/img/vi/subtext.webp";
import viTagline from "./assets/img/vi/tagline.webp";
import arHeadline from "./assets/img/ar/headline.webp";
import arSupport from "./assets/img/ar/subtext.webp";
import arTagline from "./assets/img/ar/tagline.webp";
import cnHeadline from "./assets/img/zh-cn/headline.webp";
import cnSupport from "./assets/img/zh-cn/subtext.webp";
import cnTagline from "./assets/img/zh-cn/tagline.webp";
import twHeadline from "./assets/img/zh-tw/headline.webp";
import twSupport from "./assets/img/zh-tw/subtext.webp";
import twTagline from "./assets/img/zh-tw/tagline.webp";
import ukHeadline from "./assets/img/uk/headline.webp";
import ukSupport from "./assets/img/uk/subtext.webp";
import ukTagline from "./assets/img/uk/tagline.webp";
import ruHeadline from "./assets/img/ru/headline.webp";
import ruSupport from "./assets/img/ru/subtext.webp";
import ruTagline from "./assets/img/ru/tagline.webp";
import { Cta } from "./components/cta";
import { SlotMachine } from "./components/slotmachine";
import EndScene from "./components/endscene";
import useScaleUI from "./hooks/useScaleUI";
import useSoundPool, { bindSoundGestures, handleUnlockGesture, playSound, stopSound, waitForSoundCompletion } from "./hooks/useSound";

const milliseconds = value => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000);

const LANGUAGE_ART = {
  en: { headline: enHeadline, support: enSupport, tagline: enTagline, headingSize: [796, 100], supportWidth: 830, supportTop: 463, taglineWidth: 511 },
  vi: { headline: viHeadline, support: viSupport, tagline: viTagline, headingSize: [1007, 164], supportWidth: 1074.4, supportTop: 448, taglineWidth: 418.46 },
  ar: { headline: arHeadline, support: arSupport, tagline: arTagline, headingSize: [536, 198], supportWidth: 789, supportTop: 463, taglineWidth: 443.6 },
  "zh-cn": { headline: cnHeadline, support: cnSupport, tagline: cnTagline, headingSize: [551, 137], supportWidth: 1074.4, supportTop: 463, taglineWidth: 422.48 },
  "zh-tw": { headline: twHeadline, support: twSupport, tagline: twTagline, headingSize: [551, 136], supportWidth: 1074.4, supportTop: 463, taglineWidth: 422.48 },
  uk: { headline: ukHeadline, support: ukSupport, tagline: ukTagline, headingSize: [1435, 132], supportWidth: 1074.4, supportTop: 448, taglineWidth: 477.8 },
  ru: { headline: ruHeadline, support: ruSupport, tagline: ruTagline, headingSize: [1674, 122], supportWidth: 1074.4, supportTop: 448, taglineWidth: 482.83 },
};

function normalizeLanguage(value) {
  if (typeof value !== "string") return null;
  const locale = value.trim().toLowerCase().replace(/_/g, "-");
  const parts = locale.split("-");
  if (parts[0] === "zh") {
    if (parts.includes("hant")) return "zh-tw";
    if (parts.includes("hans")) return "zh-cn";
    return parts.some(part => ["tw", "hk", "mo"].includes(part)) ? "zh-tw" : "zh-cn";
  }
  return Object.prototype.hasOwnProperty.call(LANGUAGE_ART, parts[0]) ? parts[0] : null;
}

function resolveLanguage() {
  const override = new URLSearchParams(window.location.search).get("language");
  if (override !== null) return normalizeLanguage(override) || "en";
  for (const preference of navigator.languages || [navigator.language]) {
    const supported = normalizeLanguage(preference);
    if (supported) return supported;
  }
  return "en";
}

function prepareArtwork(element, onReady) {
  let cancelled = false;
  let scheduled = false;
  let frame1;
  let frame2;
  const images = [];
  const start = () => {
    if (cancelled || scheduled) return;
    scheduled = true;
    clearTimeout(fallback);
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => { if (!cancelled) onReady(); });
    });
  };
  const fallback = setTimeout(start, 1500);
  const sources = [...new Set([...element.querySelectorAll("img")].map(image => image.src))];
  Promise.allSettled(sources.map(src => new Promise(resolve => {
    const image = new Image();
    images.push(image);
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      image.onload = image.onerror = null;
      if (image.decode && image.naturalWidth) image.decode().catch(() => {}).then(resolve);
      else resolve();
    };
    image.onload = image.onerror = settle;
    image.src = src;
    if (image.complete) settle();
  }))).then(start);
  return () => {
    cancelled = true;
    clearTimeout(fallback);
    cancelAnimationFrame(frame1);
    cancelAnimationFrame(frame2);
    images.forEach(image => { image.onload = image.onerror = null; });
  };
}

function App() {
  const { appRef, wrapperRef } = useScaleUI(1080, 1920);
  const [language] = useState(resolveLanguage);
  const artwork = LANGUAGE_ART[language];
  // Fit translated headings without stretching; account for supplied image padding.
  const headingScale = Math.min(1, 980 / artwork.headingSize[0], 140 / artwork.headingSize[1]);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState("entrance");
  const [stopped, setStopped] = useState([]);
  const [startOffsets] = useState(() => [0, 1, 2].map(() => Math.floor(Math.random() * 4)));
  const [outcome, setOutcome] = useState(null);
  const [stops, setStops] = useState(() => [0, 1, 2].map(() => ({ from: 0, to: 0, winner: 21 })));
  const [guidance, setGuidance] = useState(false);
  const [endSceneVisible, setEndSceneVisible] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const hiddenRef = useRef(document.hidden);
  const phaseRef = useRef("entrance");
  const outcomeRef = useRef(null);
  const generation = useRef(0);
  const lastInput = useRef(-Infinity);
  const stoppedReels = useRef(new Set());
  const handles = useRef(new Set());
  const gates = useRef(new Set());
  const spinPlayback = useRef(null);
  const endSceneStarted = useRef(false);
  const clickPool = useSoundPool(clickSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });
  const spinPool = useSoundPool(spinSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });
  const resultPool = useSoundPool(reelResultSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });
  const endPool = useSoundPool(endSceneSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });

  const enter = useCallback(value => { phaseRef.current = value; setPhase(value); }, []);
  const cue = useCallback((pool, options = {}) => {
    const handle = playSound(pool, { volume: 0.8, ...options });
    if (handle) {
      handles.current.add(handle);
      handle.finished.then(() => handles.current.delete(handle));
    }
    return handle;
  }, []);
  const handleEndSceneReady = useCallback(() => {
    if (endSceneStarted.current) return;
    endSceneStarted.current = true;
    handles.current.forEach(stopSound);
    setEndSceneVisible(true);
    if (!hiddenRef.current) cue(endPool);
  }, [cue, endPool]);
  const gate = useCallback((handle, minimumMs, callback) => {
    const cancel = waitForSoundCompletion(handle, { minimumMs, onComplete: () => {
      gates.current.delete(cancel);
      callback();
    } });
    gates.current.add(cancel);
  }, []);
  const dismissGuide = () => setGuidance(false);

  useEffect(() => bindSoundGestures(wrapperRef.current, { keyboard: true }), [wrapperRef]);
  useEffect(() => {
    const entry = ++generation.current;
    const pendingGates = gates.current;
    const activeHandles = handles.current;
    const cleanup = prepareArtwork(wrapperRef.current, () => {
      if (generation.current === entry) setReady(true);
    });
    return () => {
      generation.current = entry + 1;
      cleanup();
      pendingGates.forEach(cancel => cancel());
      pendingGates.clear();
      activeHandles.forEach(stopSound);
      activeHandles.clear();
    };
  }, [wrapperRef]);
  useEffect(() => {
    if (!ready || hidden || phase !== "entrance") return;
    const timer = setTimeout(() => enter("ready"), 1180);
    return () => clearTimeout(timer);
  }, [ready, hidden, phase, enter]);

  useEffect(() => {
    let hostVisible = true;
    let pageHidden = false;
    const sync = () => {
      const value = document.hidden || pageHidden || !hostVisible;
      hiddenRef.current = value;
      setHidden(value);
      if (value) {
        setGuidance(false);
        handles.current.forEach(stopSound);
      }
    };
    const hide = () => { pageHidden = true; sync(); };
    const show = () => { pageHidden = false; sync(); };
    const viewable = value => { hostVisible = Boolean(value); sync(); };
    let removeViewable;
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    try {
      if (typeof window.mraid?.isViewable === "function") hostVisible = window.mraid.isViewable();
      if (typeof window.mraid?.addEventListener === "function" && typeof window.mraid?.removeEventListener === "function") {
        removeViewable = window.mraid.removeEventListener.bind(window.mraid, "viewableChange", viewable);
        window.mraid.addEventListener("viewableChange", viewable);
      }
    } catch { /* Browser visibility remains available. */ }
    sync();
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      try { removeViewable?.(); } catch { /* Host disposed. */ }
    };
  }, []);

  useEffect(() => {
    if (!["ready", "spinning"].includes(phase) || hidden) return;
    const timer = setTimeout(() => setGuidance(true), phase === "ready" ? 0 : 350);
    return () => clearTimeout(timer);
  }, [phase, hidden]);

  const finishSpin = useCallback(() => {
    if (phaseRef.current !== "stopping") return;
    enter("win-feedback");
    setGuidance(false);
    stopSound(spinPlayback.current);
    const entry = generation.current;
    gate(hiddenRef.current ? null : cue(resultPool), 1450, () => {
      if (generation.current === entry && phaseRef.current === "win-feedback") enter("complete");
    });
  }, [enter, gate, cue, resultPool]);
  const handleStopped = useCallback(index => {
    if (phaseRef.current !== "stopping" || stoppedReels.current.has(index)) return;
    stoppedReels.current.add(index);
    setStopped([...stoppedReels.current]);
    if (stoppedReels.current.size === 3) finishSpin();
  }, [finishSpin]);

  useEffect(() => {
    if (phase !== "stopping" || hidden) return;
    // CSS owns timing. Lost animation events get one bounded, host-aware fallback.
    const timers = [...appRef.current.querySelectorAll("[data-reel]")].map((reel, index) => {
      const cssTime = getComputedStyle(reel).getPropertyValue("--brake-duration").trim();
      const duration = milliseconds(cssTime);
      return setTimeout(() => handleStopped(index), duration + 180);
    });
    return () => timers.forEach(clearTimeout);
  }, [phase, hidden, appRef, handleStopped]);

  const handleInteract = event => {
    event.stopPropagation();
    if (hiddenRef.current || !["ready", "spinning"].includes(phaseRef.current)) return;
    const action = event.currentTarget.dataset.action;
    if (action === "start" && phaseRef.current !== "ready") return;
    if (action === "stop" && phaseRef.current !== "spinning") return;
    if (event.type === "touchstart" && event.touches.length !== 1) return;
    if (event.type === "pointerdown" && (event.button !== 0 || event.isPrimary === false)) return;
    if (event.type === "keydown") {
      if (event.repeat || !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
    }
    const now = performance.now();
    if (now - lastInput.current < 180) return;
    lastInput.current = now;
    dismissGuide();
    handleUnlockGesture(event.nativeEvent);
    cue(clickPool, { gesture: event.nativeEvent });
    if (phaseRef.current === "ready") {
      const winner = Math.floor(Math.random() * 4);
      outcomeRef.current = winner;
      setOutcome(winner);
      stoppedReels.current.clear();
      spinPlayback.current = cue(spinPool, { gesture: event.nativeEvent, loop: true });
      enter("spinning");
    } else {
      // One transform read per reel, once on input; CSS performs all visual motion.
      const offsets = [...appRef.current.querySelectorAll("[data-reel-marker]")].map((image, index) => {
        const style = getComputedStyle(image);
        const transform = style.transform;
        const from = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
        const acceleration = milliseconds(style.getPropertyValue("--acceleration"));
        const cycle = milliseconds(style.getPropertyValue("--cycle"));
        const duration = milliseconds(style.getPropertyValue("--brake-duration"));
        const elapsed = image.getAnimations?.().find(animation => animation.animationName === "reel-accelerate")?.currentTime ?? acceleration;
        const velocity = 516 / cycle * Math.min(1, elapsed / acceleration);
        const desiredDistance = velocity * duration * 0.46;
        const targetSymbol = (outcomeRef.current - startOffsets[index] + 4) % 4;
        let winner = targetSymbol + 4 * Math.round((21 - (from + desiredDistance) / 129 - targetSymbol) / 4);
        if ((21 - winner) * 129 <= from) winner -= 4;
        const to = (21 - winner) * 129;
        const brakeY = Math.min(0.95, Math.max(0.02, velocity * duration / (to - from) * 0.18));
        return { from, to, winner, brakeY };
      });
      setStops(offsets);
      enter("stopping");
    }
  };
  const showGuide = guidance && ["ready", "spinning"].includes(phase) && !hidden;

  return (
    <>
    <div
      ref={wrapperRef}
      className={`relative h-dvh w-full overflow-hidden overscroll-none gameplay-handoff ${endSceneVisible ? "is-hidden" : ""} ${ready ? "" : "scene-preparing"} ${hidden ? "scene-inactive" : ""}`}
      aria-hidden={endSceneVisible}
      data-phase={phase}
      data-outcome={outcome}
      data-guide={showGuide}
      data-language={language}
      lang={language}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <img
        src={background}
        alt="Black and neon green circuit background"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover"
        draggable="false"
      />
      <div className="absolute left-[var(--ui-left,0px)] top-[var(--ui-top,0px)] z-10 h-[var(--ui-height,1920px)] w-[var(--ui-width,1080px)]">
        <div
          ref={appRef}
          className="absolute left-0 top-0 h-[1920px] w-[1080px] origin-top-left scale-[var(--ui-scale,1)]"
        >
          <img
            src={logo}
            alt="OKX"
            className="pointer-events-none absolute left-1/2 top-[111px] z-30 w-[210px] -translate-x-1/2 select-none entrance-asset logo-entrance"
            draggable="false"
          />
          <img
            src={artwork.headline}
            alt="Spin to Win"
            className="pointer-events-none absolute left-1/2 top-[var(--heading-top)] z-30 w-[var(--heading-width)] -translate-x-1/2 select-none entrance-asset headline-entrance"
            draggable="false"
            style={{ "--heading-width": `${artwork.headingSize[0] * headingScale}px`, "--heading-top": `${366 - artwork.headingSize[1] * headingScale / 2}px` }}
          />
          <img
            src={artwork.support}
            alt="Tap to stop and match crypto rewards."
            className="pointer-events-none absolute left-1/2 top-[var(--support-top)] z-30 w-[var(--support-width)] -translate-x-1/2 select-none entrance-asset support-entrance"
            draggable="false"
            style={{ "--support-width": `${artwork.supportWidth}px`, "--support-top": `${artwork.supportTop}px` }}
          />
          <img
            src={artwork.tagline}
            alt="OKX: The New Money App"
            className="pointer-events-none absolute left-1/2 top-[544px] z-30 w-[var(--tagline-width)] -translate-x-1/2 select-none entrance-asset tagline-entrance"
            draggable="false"
            style={{ "--tagline-width": `${artwork.taglineWidth}px` }}
          />
          <SlotMachine language={language} phase={phase} startOffsets={startOffsets} stopped={stopped} stops={stops} interactive={["ready", "spinning"].includes(phase) && !hidden} guidance={showGuide} onInteract={handleInteract} onStopped={handleStopped} />
          <Cta language={language} ready={ready} active={!hidden && !endSceneVisible} />
        </div>
      </div>
    </div>
    {phase === "complete" && <EndScene language={language} active={!hidden} onReady={handleEndSceneReady} />}
    </>
  );
}

export default App;
