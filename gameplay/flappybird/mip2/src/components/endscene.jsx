import { useCallback, useEffect, useRef, useState } from "react";
import endSceneHtml from "../assets/endscene/spotminders_acslanot_sip_20261022_05_ecomm_product_infographic_human_none_none.html?endcard";
import { openDestination } from "./cta";

export default function EndScene({ onReady }) {
  const [visible, setVisible] = useState(false);
  const frameRef = useRef(null);
  const prepareRef = useRef(null);
  const notifiedRef = useRef(false);
  const handleLoad = useCallback(() => prepareRef.current?.(), []);

  useEffect(() => {
    let active = true;
    let scheduled = false;
    let firstFrame;
    let secondFrame;
    let video;
    let unregister;
    const reveal = () => {
      if (!active || scheduled) return;
      scheduled = true;
      clearTimeout(fallback);
      firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => { if (active) setVisible(true); });
      });
    };
    const prepare = () => {
      try {
        const doc = frameRef.current?.contentDocument;
        unregister?.();
        unregister = doc && window.__mip.registerMediaDocument?.(doc);
        video = doc?.querySelector("video");
        if (!video || video.readyState >= 2) reveal();
        else {
          video.addEventListener("loadeddata", reveal, { once: true });
          video.addEventListener("error", reveal, { once: true });
        }
      } catch { reveal(); }
    };
    const fallback = setTimeout(reveal, 1200);
    prepareRef.current = prepare;
    if (frameRef.current?.contentDocument?.readyState === "complete" && frameRef.current.contentDocument.body?.children.length) prepare();
    return () => {
      active = false;
      prepareRef.current = null;
      clearTimeout(fallback);
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      video?.removeEventListener("loadeddata", reveal);
      video?.removeEventListener("error", reveal);
      unregister?.();
    };
  }, []);

  useEffect(() => {
    if (visible && !notifiedRef.current) { notifiedRef.current = true; onReady?.(); }
  }, [visible, onReady]);

  return (
    <section
      className={`end-scene-fade absolute inset-0 z-[60] overflow-hidden ${visible ? "is-visible" : "pointer-events-none"}`}
      aria-label="Spotminders offer"
      aria-hidden={!visible}
    >
      <PreparedEndCard waitForMedia={false}
        ref={frameRef}
        srcDoc={endSceneHtml}
        title="Spotminders end scene"
        className="pointer-events-none absolute inset-0 h-full w-full border-0"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        allow="autoplay"
        tabIndex={-1}
        onLoad={handleLoad}
      />
      <button
        type="button"
        aria-label="Open offer"
        data-sfx-exclude=""
        disabled={!visible}
        className="absolute inset-0 z-30 h-full w-full cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-4 focus-visible:-outline-offset-4"
        onClick={event => { event.stopPropagation(); openDestination(); }}
      />
    </section>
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
