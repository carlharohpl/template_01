import { useCallback, useEffect, useRef, useState } from "react";
import useSound, { playSound, stopSound } from "../hooks/useSound";
import { openDestination } from "./cta";
import endCardHtml from "../assets/endscene/rhoback_acslanot_sip_20261021_03_emily_product_review_aiassisted_dh_bfcm.html?endcard";
import endSound from "../assets/sounds/endscene2.mp3?inline";

const endCardDocument = endCardHtml;

const EndScene = ({ active = false, onReady }) => {
  const soundPool = useSound(endSound, { backend: "web", overflow: "drop-new", channel: "end-scene" });
  const wrapper = useRef(null);
  const loaded = useRef(false);
  const reveal = useRef(null);
  const [visible, setVisible] = useState(false);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let scheduled = false;
    let completed = false;
    let firstFrame;
    let secondFrame;
    let fadeFallback;
    let sound;
    const element = wrapper.current;
    const finish = () => {
      if (cancelled || completed) return;
      completed = true;
      clearTimeout(fadeFallback);
      setInteractive(true);
      onReady?.();
    };
    const onTransitionEnd = (event) => {
      if (event.target === element && event.propertyName === "opacity") finish();
    };
    const start = () => {
      if (cancelled || scheduled) return;
      scheduled = true;
      clearTimeout(readinessFallback);
      firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => {
          if (cancelled) return;
          setVisible(true);
          sound = playSound(soundPool);
          const duration = parseFloat(getComputedStyle(element).transitionDuration) * 1000;
          fadeFallback = setTimeout(finish, duration + 150);
        });
      });
    };
    const readinessFallback = setTimeout(start, 1200);
    element.addEventListener("transitionend", onTransitionEnd);
    reveal.current = start;
    if (loaded.current) start();
    return () => {
      cancelled = true;
      clearTimeout(readinessFallback);
      clearTimeout(fadeFallback);
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      element.removeEventListener("transitionend", onTransitionEnd);
      reveal.current = null;
      stopSound(sound);
    };
  }, [active, onReady, soundPool]);

  if (!active) return null;
  return (
    <section
      ref={wrapper}
      className={`absolute inset-0 z-60 h-full w-full end-scene-fade ${visible ? "is-visible" : ""}`}
      aria-label="Rhoback end scene"
    >
      <PreparedEndCard
        title="Rhoback offer"
        srcDoc={endCardDocument}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full border-0"
        tabIndex={-1}
        onLoad={() => {
          loaded.current = true;
          reveal.current?.();
        }}
      />
      <button
        type="button"
        aria-label="Open offer"
        data-sfx-exclude=""
        className="absolute inset-0 z-30 h-full w-full"
        disabled={!interactive}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          if (interactive) openDestination();
        }}
      />
    </section>
  );
};

export default EndScene;

// Keep the existing scene scheduler/SFX/500ms fade; only gate its load callback
// on supplied media and dispose any in-memory compatibility adapter on exit.
function PreparedEndCard({ srcDoc, onLoad, ref: externalRef, waitForMedia = true, ...props }) {
  const frameRef = useRef(null);
  const cancelRef = useRef(() => {});
  const disposeRef = useRef(() => {});
  const documentRef = useRef(null);
  const attach = useCallback(node => {
    frameRef.current = node;
    if (typeof externalRef === "function") return externalRef(node);
    if (externalRef) externalRef.current = node;
  }, [externalRef]);

  useEffect(() => () => {
    cancelRef.current();
    disposeRef.current();
    documentRef.current = null;
  }, [srcDoc]);

  const loaded = event => {
    cancelRef.current();
    const frame = event.currentTarget;
    const child = frame.contentWindow;
    const doc = frame.contentDocument;
    if (documentRef.current !== doc) disposeRef.current();
    documentRef.current = doc;
    const dispose = child?.__mipDisposeEndCard;
    disposeRef.current = () => {
      try { dispose?.call(child); } catch { /* Frame already disposed. */ }
    };
    // React clears currentTarget after dispatch; preserve it for existing callers.
    const loadedEvent = { ...event, currentTarget: frame, target: frame };
    if (!waitForMedia || !doc) { onLoad?.(loadedEvent); return; }
    let finished = false;
    const removals = [];
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(fallback);
      removals.forEach(remove => remove());
      onLoad?.(loadedEvent);
    };
    const fallback = setTimeout(finish, 1200);
    cancelRef.current = () => {
      finished = true;
      clearTimeout(fallback);
      removals.forEach(remove => remove());
    };
    const wait = (element, events) => new Promise(resolve => {
      const done = () => { cleanup(); resolve(); };
      const cleanup = () => events.forEach(name => element.removeEventListener(name, done));
      events.forEach(name => element.addEventListener(name, done));
      removals.push(done);
    });
    const images = [...doc.images].map(async image => {
      if (!image.complete) await wait(image, ["load", "error"]);
      try { await image.decode?.(); } catch { /* Failed images cannot block entry. */ }
    });
    const videos = [...doc.querySelectorAll("video")].map(video =>
      video.readyState >= 2 || video.error ? Promise.resolve() : wait(video, ["loadeddata", "error"]));
    Promise.allSettled([...images, ...videos, doc.fonts?.ready]).then(finish);
  };

  return <iframe {...props} ref={attach} srcDoc={srcDoc} onLoad={loaded} />;
}
