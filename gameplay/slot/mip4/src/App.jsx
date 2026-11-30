import { useCallback, useEffect, useRef, useState } from "react";
import clickSfx from "./assets/sound/click.wav?inline";
import spinSfx from "./assets/sound/sfx4.mp3?inline";
import reelResultSfx from "./assets/sound/reveal1.mp3?inline";
import winSceneSfx from "./assets/sound/Correct 1.mp3?inline";
import endSceneSfx from "./assets/sound/Pop Prize 3.wav?inline";
import logo from "./assets/img/honeybalm-logo.webp";
import { Cta } from "./components/cta";
import Scene2 from "./components/scene2";
import EndScene from "./components/endscene";
import { SlotMachine } from "./components/slotmachine";
import useScaleUI from "./hooks/useScaleUI";
import useSoundPool, { bindSoundGestures, handleUnlockGesture, playSound, stopSound, waitForSoundCompletion } from "./hooks/useSound";
import { calendarClock, subscribeCalendarClock } from "./hooks/calendarClock";

const dateLabel = () => calendarClock.now().toLocaleDateString("en-US", { month: "long", day: "numeric" }).toUpperCase();

// Decode the actual mounted artwork before the two-frame entrance start.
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
  const preparation = sources.map(src => new Promise(resolve => {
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
  }));
  preparation.push(document.fonts?.load('bold 90px "Smile"'));
  Promise.allSettled(preparation).then(start);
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
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState("entrance");
  const [stopped, setStopped] = useState([]);
  const [outcome, setOutcome] = useState(1);
  const [guidance, setGuidance] = useState(false);
  const [date, setDate] = useState(dateLabel);
  const [hidden, setHidden] = useState(document.hidden);
  const [showEndScene, setShowEndScene] = useState(false);
  const [endSceneVisible, setEndSceneVisible] = useState(false);
  const endSceneStarted = useRef(false);
  const locked = useRef(true);
  const phaseRef = useRef("entrance");
  const generation = useRef(0);
  const stoppedReels = useRef(new Set());
  const handles = useRef(new Set());
  const timers = useRef(new Set());
  const gates = useRef(new Set());
  const spinPlayback = useRef(null);
  const clickPool = useSoundPool(clickSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });
  const spinPool = useSoundPool(spinSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });
  const resultPool = useSoundPool(reelResultSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });
  const winPool = useSoundPool(winSceneSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });
  const endPool = useSoundPool(endSceneSfx, { backend: "web", poolSize: 1, overflow: "drop-new" });

  const later = useCallback((callback, delay) => {
    const id = setTimeout(() => { timers.current.delete(id); callback(); }, delay);
    timers.current.add(id);
    return id;
  }, []);
  const enter = useCallback(value => { phaseRef.current = value; setPhase(value); }, []);
  const cue = useCallback((pool, gesture = null) => {
    const handle = playSound(pool, { volume: 0.8, gesture });
    if (handle) {
      handles.current.add(handle);
      handle.finished.then(() => handles.current.delete(handle));
    }
    return handle;
  }, []);
  const gate = useCallback((handle, minimumMs, callback) => {
    const cancel = waitForSoundCompletion(handle, { minimumMs, onComplete: () => {
      gates.current.delete(cancel);
      callback();
    } });
    gates.current.add(cancel);
  }, []);

  useEffect(() => bindSoundGestures(wrapperRef.current, { keyboard: true }), [wrapperRef]);
  useEffect(() => subscribeCalendarClock(calendarClock, () => setDate(dateLabel())), []);
  useEffect(() => {
    const entry = ++generation.current;
    const pendingTimers = timers.current;
    const pendingGates = gates.current;
    const activeHandles = handles.current;
    const cleanup = prepareArtwork(wrapperRef.current, () => {
      if (generation.current !== entry) return;
      setReady(true);
      later(() => {
        if (generation.current !== entry) return;
        locked.current = false;
        enter("ready");
      }, 1180);
    });
    return () => {
      generation.current = entry + 1;
      cleanup();
      pendingTimers.forEach(clearTimeout);
      pendingTimers.clear();
      pendingGates.forEach(cancel => cancel());
      pendingGates.clear();
      activeHandles.forEach(stopSound);
      activeHandles.clear();
    };
  }, [wrapperRef, later, enter]);

  useEffect(() => {
    let hostVisible = true;
    let pageHidden = false;
    const sync = () => setHidden(document.hidden || pageHidden || !hostVisible);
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
    if (phase !== "ready" || hidden) return;
    const timer = setTimeout(() => setGuidance(true), 2000);
    return () => clearTimeout(timer);
  }, [phase, hidden]);

  const finishSpin = useCallback(() => {
    if (phaseRef.current !== "spinning") return;
    enter("win-feedback");
    setStopped([0, 1, 2]);
    const entry = generation.current;
    const resultHandle = cue(resultPool);
    gate(resultHandle, 650, () => {
      gate(spinPlayback.current, 0, () => {
        if (generation.current !== entry || phaseRef.current !== "win-feedback") return;
        enter("transition");
        later(() => { if (generation.current === entry) enter("reward-preparing"); }, 350);
      });
    });
  }, [cue, resultPool, enter, gate, later]);

  useEffect(() => {
    if (phase !== "spinning" || hidden) return;
    const fallback = setTimeout(finishSpin, 3700);
    return () => clearTimeout(fallback);
  }, [phase, hidden, finishSpin]);

  useEffect(() => {
    if (phase !== "reward-preparing" || hidden) return;
    let frame2;
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        if (phaseRef.current !== "reward-preparing") return;
        enter("reward");
        const entry = generation.current;
        gate(cue(winPool), 2500, () => {
          if (generation.current === entry && phaseRef.current === "reward") setShowEndScene(true);
        });
      });
    });
    return () => { cancelAnimationFrame(frame1); cancelAnimationFrame(frame2); };
  }, [phase, hidden, enter, cue, winPool, gate]);

  const handleEndSceneReady = useCallback(() => {
    if (endSceneStarted.current) return;
    endSceneStarted.current = true;
    handles.current.forEach(stopSound);
    setEndSceneVisible(true);
    cue(endPool);
  }, [cue, endPool]);

  const handleStopped = index => {
    if (phaseRef.current !== "spinning" || stoppedReels.current.has(index)) return;
    stoppedReels.current.add(index);
    setStopped([...stoppedReels.current]);
    if (stoppedReels.current.size === 3) finishSpin();
  };
  const handleSpin = event => {
    event.stopPropagation();
    if (locked.current || phaseRef.current !== "ready" || hidden) return;
    if (event.type === "touchstart" && event.touches.length !== 1) return;
    if (event.type === "pointerdown" && (event.button !== 0 || event.isPrimary === false)) return;
    if (event.type === "keydown" && (event.repeat || !["Enter", " "].includes(event.key))) return;
    if (event.type === "keydown") event.preventDefault();
    locked.current = true;
    setOutcome(Math.floor(Math.random() * 5));
    setGuidance(false);
    handleUnlockGesture(event.nativeEvent);
    cue(clickPool, event.nativeEvent);
    spinPlayback.current = cue(spinPool, event.nativeEvent);
    enter("spinning");
  };
  const reward = ["reward-preparing", "reward"].includes(phase);

  return (
    <>
    <div
      ref={wrapperRef}
      className={`relative h-dvh w-full overflow-hidden overscroll-none honey-background gameplay-handoff ${ready ? "" : "scene-preparing"} ${hidden || endSceneVisible ? "scene-inactive" : ""} ${endSceneVisible ? "is-hidden" : ""}`}
      inert={endSceneVisible}
      aria-hidden={endSceneVisible || undefined}
      data-phase={phase}
      data-outcome={outcome}
      data-guide={guidance && phase === "ready" && !hidden}
    >
      <div className="absolute left-[var(--ui-left,0px)] top-[var(--ui-top,0px)] z-10 h-[var(--ui-height,1920px)] w-[var(--ui-width,1080px)]">
        <div
          ref={appRef}
          className="absolute left-0 top-0 h-[1920px] w-[1080px] origin-top-left scale-[var(--ui-scale,1)]"
        >
          <div className="pointer-events-none absolute left-1/2 top-0 z-0 h-[1920px] w-[calc((var(--viewport-width,1080px)+2px)/var(--ui-scale,1))] max-w-none -translate-x-1/2 honey-background" />
          <img
            src={logo}
            alt="Honeybalm"
            className="pointer-events-none absolute left-1/2 top-[88px] z-30 w-[286px] -translate-x-1/2 select-none entrance-asset logo-entrance"
            draggable="false"
          />
          <h1
            className="pointer-events-none absolute left-1/2 top-[220px] z-30 w-[1020px] -translate-x-1/2 select-none font-[Smile] text-[90px] font-bold leading-[1.06] text-center text-white entrance-asset ready-headline"
            aria-hidden={phase !== "ready" && phase !== "entrance"}
          >
            Your<br /><span className="text-[118px] leading-[1.1]">{date}</span><br />Spin is ready!
          </h1>
          <h2
            className="pointer-events-none absolute left-1/2 top-[300px] z-30 w-[900px] -translate-x-1/2 select-none font-[Smile] text-[90px] font-bold leading-[1.04] text-center text-white spin-headline"
            aria-hidden={!["spinning", "win-feedback"].includes(phase)}
          >
            Spin For<br />Your Offer<span
              className="inline-block offer-dot"
              aria-hidden="true"
            >
              .
            </span><span
              className="inline-block offer-dot offer-dot-two"
              aria-hidden="true"
            >
              .
            </span><span
              className="inline-block offer-dot offer-dot-three"
              aria-hidden="true"
            >
              .
            </span>
          </h2>
          {!reward && <SlotMachine outcome={outcome} phase={phase} stopped={stopped} interactive={phase === "ready" && !hidden} guidance={guidance && phase === "ready" && !hidden} onSpin={handleSpin} onStopped={handleStopped} />}
          <Scene2 outcome={outcome} visible={phase === "reward"} countdownActive={phase === "reward" && !endSceneVisible} />
          <Cta ready={ready && phase !== "entrance"} active={!endSceneVisible} />
        </div>
      </div>
    </div>
    {showEndScene && <EndScene onReady={handleEndSceneReady} />}
    </>
  );
}

export default App;
