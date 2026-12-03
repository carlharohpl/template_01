import { useCallback, useEffect, useRef, useState } from "react";
import useScaleUI from "./hooks/useScaleUI";
import useSound, { bindSoundGestures, handleUnlockGesture, playSound, retrySound, stopSound, waitForSoundCompletion } from "./hooks/useSound";
import { Cta } from "./components/cta";
import EndScene from "./components/endscene";
import brand from "./assets/img/jobescape-logo.webp";
import heading from "./assets/img/task-heading.webp";
import emailCard from "./assets/img/task-email-card.webp";
import websiteCard from "./assets/img/task-website-card.webp";
import dataCard from "./assets/img/task-data-card.webp";
import emailIcon from "./assets/img/task-email-icon.webp";
import websiteIcon from "./assets/img/task-website-icon.webp";
import dataIcon from "./assets/img/task-data-icon.webp";
import chatgpt from "./assets/img/chatgpt-tool.webp";
import claude from "./assets/img/claude-tool.webp";
import gemini from "./assets/img/gemini-tool.webp";
import hand from "./assets/img/hand-guide.webp";
import dragTile from "./assets/img/drag-tile-green.webp";
import targetGlow from "./assets/img/target-glow-green.webp";
import disclaimer from "./assets/img/claude-disclaimer.webp";
import popSfx from "./assets/sounds/pop1.mp3?inline";
import correctSfx from "./assets/sounds/correct1.mp3?inline";
import wrongSfx from "./assets/sounds/wrong3.mp3?inline";
import completeSfx from "./assets/sounds/gamewin1.mp3?inline";

const tasks = [
  { title: "Write an email", description: "Write professional emails", card: emailCard, icon: emailIcon, tool: "ChatGPT" },
  { title: "Build a website", description: "Code smarter, not harder", card: websiteCard, icon: websiteIcon, tool: "Claude" },
  { title: "Analyze data", description: "Simplify complex data", card: dataCard, icon: dataIcon, tool: "Gemini" },
];
const sources = [brand, heading, ...tasks.flatMap(task => [task.card, task.icon]), chatgpt, claude, gemini, hand, dragTile, targetGlow, disclaimer];

// Each asset settles independently, including failed/hung decoding and StrictMode cleanup.
function prepareImages(onReady) {
  let cancelled = false;
  const cleanups = [];
  Promise.all(sources.map(src => new Promise(resolve => {
    const image = new Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      image.onload = image.onerror = null;
      resolve();
    };
    const timeout = setTimeout(finish, 2500);
    cleanups.push(finish);
    image.onerror = finish;
    image.onload = () => {
      if (typeof image.decode !== "function") return finish();
      try { Promise.resolve(image.decode()).then(finish, finish); } catch { finish(); }
    };
    image.src = src;
    if (image.complete) image.onload();
  }))).then(() => { if (!cancelled) onReady(); });
  return () => { cancelled = true; cleanups.forEach(cleanup => cleanup()); };
}

const initialGame = { task: 0, phase: "idle", scene: "gameplay", hover: -1, completed: [], guide: false, ready: false, entering: true, visible: true, announcement: "" };

export default function App() {
  const { appRef, wrapperRef } = useScaleUI(1080, 1920);
  const popSound = useSound(popSfx, { backend: "media", poolSize: 4, desktopPoolSize: 4, overflow: "drop-new" });
  const correctSound = useSound(correctSfx, { backend: "media", poolSize: 2, desktopPoolSize: 2, overflow: "drop-new" });
  const wrongSound = useSound(wrongSfx, { backend: "media", poolSize: 2, desktopPoolSize: 2, overflow: "drop-new" });
  const completeSound = useSound(completeSfx, { backend: "media", poolSize: 1, desktopPoolSize: 1, overflow: "drop-new" });
  const [game, setGame] = useState(initialGame);
  const gameRef = useRef(initialGame);
  const update = useCallback(patch => {
    gameRef.current = { ...gameRef.current, ...patch };
    setGame(gameRef.current);
  }, []);

  useEffect(() => {
    const surface = appRef.current;
    let active = true;
    let drag = null;
    let moveFrame = null;
    let readyFrame = null;
    let idleTimer = null;
    let feedbackTimer = null;
    let entranceTimer = null;
    let stopFeedbackWait = null;
    let latestCorrectSound = null;
    let hostVisible = true;
    let pageHidden = false;
    let lastInteraction = performance.now();
    let removeViewable = null;
    const removers = [];
    const sounds = new Set();
    const unbindSoundGestures = bindSoundGestures(surface, { keyboard: true });
    const cue = (pool, gesture = null) => {
      if (!active || !gameRef.current.visible) return null;
      if (gesture) handleUnlockGesture(gesture);
      const nativeStart = ["pointerdown", "touchstart"].includes(gesture?.type) ? gesture : null;
      const handle = playSound(pool, { gesture: nativeStart, volume: 1, pendingMs: pool === popSound ? 750 : 250 });
      if (handle) {
        sounds.add(handle);
        handle.finished.then(() => sounds.delete(handle));
      }
      return handle;
    };
    const stopOwnedSounds = (keep = null) => {
      for (const handle of sounds) {
        if (handle === keep) continue;
        stopSound(handle);
        sounds.delete(handle);
      }
    };
    const listen = (target, event, handler) => {
      target.addEventListener(event, handler);
      removers.push(() => target.removeEventListener(event, handler));
    };
    const canPlay = () => active && gameRef.current.ready && gameRef.current.visible && gameRef.current.phase !== "complete";
    const idle = () => {
      clearTimeout(idleTimer);
      if (!canPlay() || drag || !["idle", "selected"].includes(gameRef.current.phase)) return;
      idleTimer = setTimeout(() => {
        if (canPlay() && !drag && ["idle", "selected"].includes(gameRef.current.phase)) update({ guide: true });
      }, Math.max(0, 1500 - (performance.now() - lastInteraction)));
    };
    const release = () => {
      const previous = drag;
      drag = null;
      if (moveFrame !== null) cancelAnimationFrame(moveFrame);
      moveFrame = null;
      if (previous) {
        // A blocked pop belongs to this drag only; never play it after release.
        if (previous.sound?.status === "pending" && previous.sound.paused) stopSound(previous.sound);
        try { surface.releasePointerCapture(previous.id); } catch { /* Capture may already be lost. */ }
      }
    };
    const cancel = () => {
      lastInteraction = performance.now();
      stopSound(drag?.sound);
      release();
      if (["dragging", "selected"].includes(gameRef.current.phase)) update({ phase: "idle", hover: -1, guide: false });
      idle();
    };
    const readGeometry = () => ({
      bounds: surface.getBoundingClientRect(),
      targets: [...surface.querySelectorAll("[data-tool]")].map(element => element.getBoundingClientRect()),
    });
    const targetAt = (x, y, scale, targets) => {
      // Include the visible tile's half-height and a small proximity margin.
      // Choose the nearest tool when the tile is close to more than one.
      let nearest = -1;
      let nearestDistance = Infinity;
      targets.forEach((rect, index) => {
        const distance = Math.hypot(x - rect.left - rect.width / 2, y - rect.top - rect.height / 2);
        const reach = rect.width / 2 + (175 + 24) * scale;
        if (distance <= reach && distance < nearestDistance) {
          nearest = index;
          nearestDistance = distance;
        }
      });
      return nearest;
    };
    const paintDrag = (x, y) => {
      const { bounds, targets } = drag?.geometry ?? readGeometry();
      // Keep the visible tile centered on the pointer and use that same point
      // for hover and release, including scaled/letterboxed views.
      const hover = targetAt(x, y, bounds.width / 1080, targets);
      surface.style.setProperty("--drag-x", `${(x - bounds.left) * 1080 / bounds.width}px`);
      surface.style.setProperty("--drag-y", `${(y - bounds.top) * 1920 / bounds.height}px`);
      if (hover !== gameRef.current.hover) update({ hover });
      return hover;
    };
    const finishFeedback = () => {
      clearTimeout(feedbackTimer);
      stopFeedbackWait = null;
      if (!active) return;
      const current = gameRef.current;
      if (current.phase === "correct") {
        if (current.completed.length === tasks.length) {
          // Start the win with the three-tool celebration, preserving the last
          // correct cue's natural tail instead of delaying the celebration SFX.
          stopOwnedSounds(latestCorrectSound);
          const winSound = cue(completeSound);
          update({ phase: "complete", guide: false, announcement: "All three matches completed." });
          stopFeedbackWait = waitForSoundCompletion(winSound, {
            minimumMs: 2000,
            onComplete: () => {
              stopFeedbackWait = null;
              if (active) update({ scene: "end" });
            },
          });
        } else {
          update({ task: current.task + 1, phase: "idle", hover: -1, guide: false, announcement: `${tasks[current.task + 1].title}.` });
          idle();
        }
      } else if (current.phase === "wrong") {
        update({ phase: "idle", hover: -1 });
        idle();
      }
    };
    const evaluate = (target, gesture) => {
      const current = gameRef.current;
      if (!canPlay() || !["dragging", "selected"].includes(current.phase) || current.completed.includes(current.task)) return;
      lastInteraction = performance.now();
      clearTimeout(idleTimer);
      if (target < 0) {
        update({ phase: "idle", hover: -1, guide: false });
        idle();
        return;
      }
      const correct = target === current.task;
      if (correct) {
        const bounds = surface.getBoundingClientRect();
        const targetBounds = surface.querySelector(`[data-tool="${target}"]`).getBoundingClientRect();
        surface.style.setProperty("--drop-x", `${(targetBounds.left + targetBounds.width / 2 - bounds.left) * 1080 / bounds.width}px`);
        surface.style.setProperty("--drop-y", `${(targetBounds.top + targetBounds.height / 2 - bounds.top) * 1920 / bounds.height}px`);
      }
      update({ phase: correct ? "correct" : "wrong", hover: target, guide: false,
        completed: correct ? [...current.completed, current.task] : current.completed,
        announcement: correct ? `${tasks[current.task].title} matched to ${tasks[target].tool}.` : "Incorrect match. Try again." });
      const feedbackSound = cue(correct ? correctSound : wrongSound, gesture);
      if (correct) {
        latestCorrectSound = feedbackSound;
        // Keep audio owned across task changes; input resumes when the bounce finishes.
        feedbackTimer = setTimeout(finishFeedback, 650);
      } else {
        // Retry the same task after its visual return; the one-shot cue finishes naturally.
        feedbackTimer = setTimeout(finishFeedback, 700);
      }
    };
    const pointerDown = event => {
      if (!canPlay() || !event.isPrimary || event.button !== 0 || drag) return;
      lastInteraction = performance.now();
      clearTimeout(idleTimer);
      update({ guide: false, entering: false });
      if (!event.target.closest("[data-task-card]") || !["idle", "selected"].includes(gameRef.current.phase)) { idle(); return; }
      event.preventDefault();
      drag = { id: event.pointerId, type: event.pointerType, x: event.clientX, y: event.clientY,
        startX: event.clientX, startY: event.clientY, geometry: readGeometry(),
        sound: event.pointerType === "touch" ? null : cue(popSound, event), touchId: null, touchStarted: false };
      update({ phase: "dragging", hover: -1 });
      paintDrag(event.clientX, event.clientY);
      try { surface.setPointerCapture(event.pointerId); } catch { /* Window release still cancels safely. */ }
    };
    const touchStart = event => {
      // iOS needs play inside the native touch event, before release or click.
      // Pointer events still exclusively own the drag and drop coordinates.
      if (!event.isTrusted || !drag || drag.type !== "touch" || drag.touchStarted) return;
      // Native touch/pointer coordinates can differ; associate the starting
      // contact without rejecting a valid drag because of pixel rounding.
      const touch = [...event.changedTouches].sort((a, b) =>
        Math.hypot(a.clientX - drag.startX, a.clientY - drag.startY) -
        Math.hypot(b.clientX - drag.startX, b.clientY - drag.startY))[0];
      if (!touch) return;
      drag.touchId = touch.identifier;
      drag.touchStarted = true;
      drag.sound = cue(popSound, event);
    };
    const touchMove = event => {
      if (!drag || drag.sound?.status !== "pending" ||
          ![...event.changedTouches].some(touch => touch.identifier === drag.touchId)) return;
      retrySound(drag.sound, event);
    };
    const pointerMove = event => {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.type !== "touch" && drag.sound?.status === "pending") retrySound(drag.sound, event);
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (moveFrame !== null) return;
      moveFrame = requestAnimationFrame(() => {
        moveFrame = null;
        if (drag) paintDrag(drag.x, drag.y);
      });
    };
    const pointerUp = event => {
      if (!drag || drag.id !== event.pointerId) return;
      // Recompute the tile's center at release, never use a stale hover frame.
      const target = paintDrag(event.clientX, event.clientY);
      release();
      evaluate(target, event);
    };
    const pointerCancel = event => { if (drag?.id === event.pointerId) cancel(); };
    const keyboardClick = event => {
      if (event.detail !== 0 || !canPlay()) return;
      update({ entering: false });
      lastInteraction = performance.now();
      if (event.target.closest("[data-task-card]") && gameRef.current.phase === "idle") {
        cue(popSound, event);
        update({ phase: "selected", guide: false, announcement: "Task selected. Choose an AI tool." });
        idle();
      } else if (event.target.closest("[data-tool]") && gameRef.current.phase === "selected") {
        const target = Number(event.target.closest("[data-tool]").dataset.tool);
        const rect = event.target.getBoundingClientRect();
        paintDrag(rect.left + rect.width / 2, rect.top + rect.height / 2);
        evaluate(target, event);
      }
    };
    const syncVisibility = () => {
      lastInteraction = performance.now();
      const visible = !document.hidden && !pageHidden && hostVisible;
      update({ visible, guide: false });
      if (!visible) { cancel(); stopOwnedSounds(); clearTimeout(idleTimer); }
      else idle();
    };
    listen(surface, "pointerdown", pointerDown);
    listen(surface, "touchstart", touchStart);
    listen(surface, "touchmove", touchMove);
    listen(window, "pointermove", pointerMove);
    listen(window, "pointerup", pointerUp);
    listen(window, "pointercancel", pointerCancel);
    listen(surface, "lostpointercapture", pointerCancel);
    listen(surface, "click", keyboardClick);
    listen(surface, "keydown", event => {
      lastInteraction = performance.now();
      if (event.key === "Escape") cancel();
      else if (canPlay()) { update({ guide: false }); idle(); }
    });
    listen(window, "resize", cancel);
    listen(window, "blur", cancel);
    listen(window, "pagehide", () => { pageHidden = true; syncVisibility(); });
    listen(window, "pageshow", () => { pageHidden = false; syncVisibility(); });
    listen(document, "visibilitychange", syncVisibility);
    try {
      if (typeof window.mraid?.isViewable === "function") hostVisible = Boolean(window.mraid.isViewable());
      if (typeof window.mraid?.addEventListener === "function" && typeof window.mraid?.removeEventListener === "function") {
        const changed = value => { hostVisible = Boolean(value); syncVisibility(); };
        removeViewable = window.mraid.removeEventListener.bind(window.mraid, "viewableChange", changed);
        window.mraid.addEventListener("viewableChange", changed);
      }
    } catch { /* Browser without host lifecycle support. */ }
    const disposeImages = prepareImages(() => {
      readyFrame = requestAnimationFrame(() => {
        readyFrame = requestAnimationFrame(() => {
          readyFrame = null;
          if (!active) return;
          const visible = !document.hidden && !pageHidden && hostVisible;
          update({ ready: true, visible, guide: visible && gameRef.current.phase === "idle" });
          entranceTimer = setTimeout(() => { if (active) update({ entering: false }); }, 1000);
        });
      });
    });
    return () => {
      active = false;
      release();
      disposeImages();
      clearTimeout(idleTimer);
      clearTimeout(feedbackTimer);
      clearTimeout(entranceTimer);
      stopFeedbackWait?.();
      stopOwnedSounds();
      unbindSoundGestures();
      if (readyFrame !== null) cancelAnimationFrame(readyFrame);
      removers.forEach(remove => remove());
      if (removeViewable) { try { removeViewable(); } catch { /* Host disposed. */ } }
    };
  }, [appRef, update, popSound, correctSound, wrongSound, completeSound]);

  const task = tasks[game.task];
  const locked = !game.ready || !game.visible || ["correct", "wrong", "complete"].includes(game.phase);
  return (
    <main className="relative h-dvh w-full overflow-hidden overscroll-none">
      <svg
        className="pointer-events-none absolute"
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id="wrong-match-red" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0 1 0 0 0  0.5 0 0.5 0 0  0.5 0 0.5 0 0  0 0 0 1 0"
            />
          </filter>
        </defs>
      </svg>
      <div ref={wrapperRef} className="relative h-dvh w-full overflow-hidden overscroll-none">
        <div className="absolute left-[var(--ui-left,0px)] top-[var(--ui-top,0px)] h-[var(--ui-height,1920px)] w-[var(--ui-width,1080px)]">
          <div
            ref={appRef}
            className="absolute left-0 top-0 h-[1920px] w-[1080px] origin-top-left scale-[var(--ui-scale,1)] touch-none select-none"
            data-phase={game.phase}
            data-wrong-target={game.hover >= 0 && game.hover !== game.task && ["dragging", "wrong"].includes(game.phase)}
            data-task={game.task}
            data-ready={game.ready}
            data-entering={game.entering}
            data-visible={game.visible}
            data-completed={game.completed.length}
            aria-label="AI tool matching game"
          >
            <img
              src={brand}
              alt="Jobescape"
              className="pointer-events-none absolute left-1/2 top-[86px] z-10 w-[376px] -translate-x-1/2 select-none brand-art"
              draggable="false"
            />
            <img
              src={heading}
              alt="Drag a task to the right AI tool"
              className="pointer-events-none absolute left-1/2 top-[258px] z-10 w-[680px] -translate-x-1/2 select-none heading-art"
              draggable="false"
            />
            <img
              src={task.card}
              alt={`${task.title}. ${task.description}.`}
              className="pointer-events-none absolute left-1/2 top-[450px] z-10 w-[1050px] -translate-x-1/2 select-none task-art"
              draggable="false"
            />
            <button
              type="button"
              className="absolute left-[131px] top-[542px] z-20 h-[750px] w-[818px] cursor-grab touch-none rounded-[62px] bg-transparent focus-visible:outline-4 focus-visible:outline-blue-600 active:cursor-grabbing"
              data-task-card=""
              aria-label={`Drag ${task.title}. Keyboard: select task, then choose a tool.`}
              aria-pressed={game.phase === "selected"}
              disabled={locked}
            />
            <img
              src={chatgpt}
              alt="ChatGPT"
              className="pointer-events-none absolute left-[174px] top-[1338px] z-10 w-[244px] select-none"
              draggable="false"
              data-tool-art="0"
            />
            <img
              src={claude}
              alt="Claude"
              className="pointer-events-none absolute left-[418px] top-[1338px] z-10 w-[244px] select-none"
              draggable="false"
              data-tool-art="1"
            />
            <img
              src={gemini}
              alt="Gemini"
              className="pointer-events-none absolute left-[662px] top-[1338px] z-10 w-[244px] select-none"
              draggable="false"
              data-tool-art="2"
            />
            <button
              type="button"
              className="absolute left-[186px] top-[1350px] z-20 h-[220px] w-[220px] touch-none rounded-full bg-transparent focus-visible:outline-4 focus-visible:outline-blue-600 tool-target"
              data-tool="0"
              data-active={game.hover === 0}
              data-matched={game.completed.includes(0)}
              aria-label="Match with ChatGPT"
              disabled={locked}
            />
            <img
              src={targetGlow}
              alt="Green ChatGPT drop target"
              className="pointer-events-none absolute left-[174px] top-[1338px] z-[15] w-[244px] select-none mix-blend-multiply target-glow"
              draggable="false"
              data-tool-glow="0"
              data-highlight={(game.hover === 0 && game.task === 0 && game.phase !== "wrong") || game.phase === "complete"}
              aria-hidden="true"
            />
            <img
              src={targetGlow}
              alt="Green Claude drop target"
              className="pointer-events-none absolute left-[418px] top-[1338px] z-[15] w-[244px] select-none mix-blend-multiply target-glow"
              draggable="false"
              data-tool-glow="1"
              data-highlight={(game.hover === 1 && game.task === 1 && game.phase !== "wrong") || game.phase === "complete"}
              aria-hidden="true"
            />
            <img
              src={targetGlow}
              alt="Green Gemini drop target"
              className="pointer-events-none absolute left-[662px] top-[1338px] z-[15] w-[244px] select-none mix-blend-multiply target-glow"
              draggable="false"
              data-tool-glow="2"
              data-highlight={(game.hover === 2 && game.task === 2 && game.phase !== "wrong") || game.phase === "complete"}
              aria-hidden="true"
            />
            <button
              type="button"
              className="absolute left-[430px] top-[1350px] z-20 h-[220px] w-[220px] touch-none rounded-full bg-transparent focus-visible:outline-4 focus-visible:outline-blue-600 tool-target"
              data-tool="1"
              data-active={game.hover === 1}
              data-matched={game.completed.includes(1)}
              aria-label="Match with Claude"
              disabled={locked}
            />
            <button
              type="button"
              className="absolute left-[674px] top-[1350px] z-20 h-[220px] w-[220px] touch-none rounded-full bg-transparent focus-visible:outline-4 focus-visible:outline-blue-600 tool-target"
              data-tool="2"
              data-active={game.hover === 2}
              data-matched={game.completed.includes(2)}
              aria-label="Match with Gemini"
              disabled={locked}
            />
            <img
              src={dragTile}
              alt="Green task tile"
              className="pointer-events-none absolute left-0 top-0 z-30 w-[608px] select-none drag-tile"
              draggable="false"
              aria-hidden="true"
            />
            <img
              src={task.icon}
              alt={task.title}
              className="pointer-events-none absolute left-0 top-0 z-40 w-[160px] select-none drag-icon"
              draggable="false"
              aria-hidden="true"
            />
            <img
              src={hand}
              alt="Hand demonstrating the drag direction"
              className="pointer-events-none absolute left-0 top-0 z-50 w-[150px] select-none hand-guide"
              draggable="false"
              data-guiding={game.guide && game.visible && game.ready && game.phase !== "complete"}
              aria-hidden="true"
            />
            <img
              src={disclaimer}
              alt="Claude is a trademark of Anthropic. This is an independent educational product, not affiliated with or endorsed by Anthropic."
              className="pointer-events-none absolute left-1/2 top-[1847px] z-10 w-[996px] -translate-x-1/2 select-none disclaimer-art"
              draggable="false"
            />
            <Cta active={game.visible && game.scene === "gameplay"} />
            <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
              {game.announcement}
            </p>
          </div>
        </div>
      </div>
      <EndScene active={game.scene === "end"} />
    </main>
  );
}
