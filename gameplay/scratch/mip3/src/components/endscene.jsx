import { useCallback, useEffect, useRef, useState } from "react";
import { openDestination } from "./cta";
import background from "../assets/img/crumpled-paper.webp";
import endCardHtml from "../assets/endscene/endscene.html?endcard";

const endCardDocument = endCardHtml;

const EndScene = ({ onReady }) => {
  const [visible, setVisible] = useState(false);
  const revealedRef = useRef(false);
  const frameRef = useRef(null);
  const fallbackRef = useRef(null);
  const cancelledRef = useRef(false);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    window.clearTimeout(fallbackRef.current);
    setVisible(true);
    onReady?.();
  }, [onReady]);

  const scheduleReveal = useCallback(() => {
    if (cancelledRef.current || revealedRef.current || frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        if (!cancelledRef.current) reveal();
      });
    });
  }, [reveal]);

  useEffect(() => {
    cancelledRef.current = false;
    fallbackRef.current = window.setTimeout(scheduleReveal, 1200);
    return () => {
      cancelledRef.current = true;
      window.clearTimeout(fallbackRef.current);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [scheduleReveal]);

  return (
    <section
      className={`end-scene-fade absolute inset-0 z-[80] overflow-hidden bg-[#dedede] ${visible ? "is-visible" : "pointer-events-none"}`}
      aria-label="Memowrite offer"
      aria-hidden={!visible}
    >
      <img
        src={background}
        alt="Crumpled paper background"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover select-none"
        draggable="false"
      />
      <PreparedEndCard
        title="Memowrite offer"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full border-0"
        srcDoc={endCardDocument}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        allow="autoplay"
        tabIndex={-1}
        onLoad={scheduleReveal}
      />
      <button data-sfx-exclude=""
        type="button"
        aria-label="Open offer"
        disabled={!visible}
        className="absolute inset-0 z-30 h-full w-full cursor-pointer touch-manipulation bg-transparent focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-black"
        onPointerDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          openDestination();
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
