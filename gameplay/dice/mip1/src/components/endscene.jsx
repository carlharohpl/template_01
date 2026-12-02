import { useCallback, useEffect, useRef, useState } from "react";
import sipHtml from "../assets/endcard/sip-date-20260804-1511.html?endcard";
import { playSound, stopSound } from "../hooks/useSound";
import { openDestination } from "./cta";

export default function EndScene({ soundPool, onReady }) {
  const [visible, setVisible] = useState(false);
  const scheduler = useRef(null);
  const frameRef = useRef(null);
  const loadedRef = useRef(false);
  const unregisterMedia = useRef(null);
  useEffect(() => {
    let scheduled = false;
    let disposed = false;
    let first;
    let second;
    let cue;
    let fadeTimer;
    const schedule = () => {
      if (scheduled || disposed) return;
      scheduled = true;
      first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => {
          if (disposed) return;
          setVisible(true);
          cue = playSound(soundPool, { volume: 0.3 });
          fadeTimer = setTimeout(onReady, 500);
        });
      });
    };
    scheduler.current = schedule;
    if (loadedRef.current) schedule();
    const fallback = setTimeout(schedule, 1200);
    return () => {
      disposed = true;
      scheduler.current = null;
      clearTimeout(fallback);
      clearTimeout(fadeTimer);
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      stopSound(cue);
      unregisterMedia.current?.();
      unregisterMedia.current = null;
    };
  }, [soundPool, onReady]);
  const loaded = useCallback(() => {
    loadedRef.current = true;
    unregisterMedia.current?.();
    try { unregisterMedia.current = window.__mip.registerMediaDocument(frameRef.current.contentDocument); } catch { /* Isolated host. */ }
    scheduler.current?.();
  }, []);
  return (
    <div className={`absolute inset-0 z-40 h-full w-full end-scene-fade ${visible ? "is-visible" : ""}`} inert={!visible}>
      <PreparedEndCard
        ref={frameRef}
        srcDoc={sipHtml}
        title="End Scene"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        className="absolute inset-0 h-full w-full border-0 bg-transparent"
        onLoad={loaded}
      />
      <button
        type="button"
        aria-label="Open offer"
        data-sfx-exclude=""
        className="absolute inset-0 z-30 h-full w-full cursor-pointer bg-transparent focus-visible:outline-2"
        onClick={event => { event.stopPropagation(); openDestination(); }}
      />
    </div>
  );
}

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
