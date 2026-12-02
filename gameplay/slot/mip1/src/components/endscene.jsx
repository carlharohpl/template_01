import { useCallback, useEffect, useRef, useState } from "react";
import { openDestination } from "./cta";
import defaultHtml from "../assets/endscene/endscenedefault.html?endcard";
import dhHtml from "../assets/endscene/endscene_dh.html?endcard";


const documents = {
  default: defaultHtml,
  dh: dhHtml,
};

export default function EndScene({ variant = "default", onReady }) {
  const buttonRef = useRef(null);
  const loaded = useRef(false);
  const revealed = useRef(false);
  const scheduleReveal = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let scheduled = false;
    let frame1;
    let frame2;
    const reveal = () => {
      if (cancelled || scheduled || revealed.current) return;
      scheduled = true;
      clearTimeout(fallback);
      frame1 = requestAnimationFrame(() => {
        frame2 = requestAnimationFrame(() => {
          if (cancelled) return;
          revealed.current = true;
          setVisible(true);
          onReady?.();
        });
      });
    };
    const fallback = window.setTimeout(reveal, 1200);
    scheduleReveal.current = reveal;
    if (loaded.current) reveal();
    return () => {
      cancelled = true;
      clearTimeout(fallback);
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
      scheduleReveal.current = null;
    };
  }, [onReady]);

  useEffect(() => {
    if (visible) buttonRef.current?.focus({ preventScroll: true });
  }, [visible]);

  const handleLoad = useCallback(() => {
    loaded.current = true;
    scheduleReveal.current?.();
  }, []);

  const handleClick = useCallback(event => {
    event.stopPropagation();
    openDestination();
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[100] h-dvh w-full end-scene-fade ${visible ? "is-visible" : ""}`}
      data-end-card={variant}
      aria-hidden={!visible}
    >
      <PreparedEndCard
        title="Jones Road offer"
        srcDoc={documents[variant]}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-transparent"
        tabIndex={-1}
        onLoad={handleLoad}
      />
      <button data-sfx-exclude=""
        ref={buttonRef}
        type="button"
        aria-label="Open offer"
        disabled={!visible}
        className="pointer-events-auto absolute inset-0 z-30 h-full w-full cursor-pointer bg-transparent focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-white disabled:pointer-events-none"
        onClick={handleClick}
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
