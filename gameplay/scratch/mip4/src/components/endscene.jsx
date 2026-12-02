import { useCallback, useEffect, useRef, useState } from "react";
import { openDestination } from "./cta";

import endSceneHtml from "../assets/endscene/xoravelyza_acslanot_sip_20261029_03_adsmanager_product_checkoutcart_human_dt_christmas.html?endcard";

const EndScene = ({ active = true, onReady }) => {
  const [visible, setVisible] = useState(false);
  const revealedRef = useRef(false);
  const notifiedRef = useRef(false);
  const iframeRef = useRef(null);
  const mediaCleanupRef = useRef(null);
  const frameRef = useRef(null);
  const fallbackRef = useRef(null);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    clearTimeout(fallbackRef.current);
    frameRef.current = null;
    setVisible(true);
  }, []);

  const scheduleReveal = useCallback(() => {
    if (!active || revealedRef.current || frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = requestAnimationFrame(reveal);
    });
  }, [active, reveal]);

  const handleLoad = useCallback(() => {
    mediaCleanupRef.current?.();
    const child = iframeRef.current?.contentWindow;
    const video = child?.document.querySelector("video");
    child?.__sipSetViewable?.(active && !document.hidden);
    if (video?.readyState >= 2) scheduleReveal();
    else if (!video) return;
    else {
      video.addEventListener("loadeddata", scheduleReveal, { once: true });
      mediaCleanupRef.current = () => video.removeEventListener("loadeddata", scheduleReveal);
    }
  }, [active, scheduleReveal]);

  useEffect(() => {
    const child = iframeRef.current?.contentWindow;
    child?.__sipSetViewable?.(active && !document.hidden);
    if (!active) return;
    handleLoad();
    fallbackRef.current = setTimeout(scheduleReveal, 1200);
    return () => {
      clearTimeout(fallbackRef.current);
      mediaCleanupRef.current?.();
      child?.__sipSetViewable?.(false);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [active, handleLoad, scheduleReveal]);

  useEffect(() => {
    if (!visible || !active || notifiedRef.current) return;
    notifiedRef.current = true;
    onReady?.();
  }, [visible, active, onReady]);

  return (
    <section
      className={`end-scene-fade absolute inset-0 z-[60] overflow-hidden bg-[#1c493b] ${visible ? "is-visible" : "pointer-events-none"}`}
      aria-label="Xoravelyza offer"
      aria-hidden={!visible}
    >
      {endSceneHtml && (
        <PreparedEndCard waitForMedia={false}
          ref={iframeRef}
          srcDoc={endSceneHtml}
          title="Xoravelyza offer"
          className="pointer-events-none absolute inset-0 h-full w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          allow="autoplay"
          tabIndex={-1}
          onLoad={handleLoad}
        />
      )}
      <button
        type="button"
        data-sfx-exclude=""
        aria-label="Open offer"
        disabled={!visible || !active}
        className="absolute inset-0 z-30 h-full w-full cursor-pointer bg-transparent focus-visible:outline-4 focus-visible:-outline-offset-4"
        onClick={(event) => { event.stopPropagation(); openDestination(); }}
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
