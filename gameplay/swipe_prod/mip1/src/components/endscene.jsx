import { useCallback, useEffect, useRef, useState } from "react";
import { openDestination } from "./cta";

import endSceneHtml from "../assets/endscene/factorfoodsus_acslanot_sip_20261124_04_lingyun_product_carousel_aiassisted_dt_unique.html?endcard";

const EndScene = ({ onReady }) => {
  const [visible, setVisible] = useState(false);
  const iframeRef = useRef(null);
  const frameRef = useRef(null);
  const fallbackRef = useRef(null);
  const revealedRef = useRef(false);
  const notifiedRef = useRef(false);
  const syncMediaRef = useRef(null);
  const removeReadinessRef = useRef(() => {});

  const reveal = useCallback(() => {
    syncMediaRef.current?.();
    if (!endSceneHtml || revealedRef.current || frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        if (revealedRef.current) return;
        revealedRef.current = true;
        clearTimeout(fallbackRef.current);
        setVisible(true);
      });
    });
  }, []);

  const handleLoad = useCallback(() => {
    removeReadinessRef.current();
    syncMediaRef.current?.();
    const videos = [...(iframeRef.current?.contentDocument?.querySelectorAll("video") || [])];
    const check = () => {
      if (videos.every(video => video.readyState >= 2 || video.error)) reveal();
    };
    for (const video of videos) {
      video.addEventListener("loadeddata", check);
      video.addEventListener("error", check);
    }
    removeReadinessRef.current = () => {
      for (const video of videos) {
        video.removeEventListener("loadeddata", check);
        video.removeEventListener("error", check);
      }
    };
    check();
  }, [reveal]);

  useEffect(() => {
    if (!endSceneHtml) return;
    fallbackRef.current = setTimeout(reveal, 1200);
    return () => {
      clearTimeout(fallbackRef.current);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      removeReadinessRef.current();
    };
  }, [reveal]);

  useEffect(() => {
    if (!visible || notifiedRef.current) return;
    notifiedRef.current = true;
    onReady?.();
  }, [visible, onReady]);

  useEffect(() => {
    if (!endSceneHtml) return;
    let hostVisible = true;
    let pageHidden = false;
    let active = true;
    let removeViewable = null;
    const sync = () => {
      if (!active) return;
      try {
        iframeRef.current?.contentDocument?.querySelectorAll("video, audio").forEach(media => {
          if (document.hidden || pageHidden || !hostVisible) media.pause();
          else if (media.tagName === "VIDEO" && media.autoplay) media.play()?.catch(() => {});
        });
      } catch { /* A supplied cross-origin frame may not expose its media. */ }
    };
    const hide = () => { pageHidden = true; sync(); };
    const show = () => { pageHidden = false; sync(); };
    const viewable = value => { hostVisible = Boolean(value); sync(); };
    syncMediaRef.current = sync;
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    try {
      if (typeof window.mraid?.isViewable === "function") hostVisible = Boolean(window.mraid.isViewable());
      if (typeof window.mraid?.addEventListener === "function" && typeof window.mraid?.removeEventListener === "function") {
        removeViewable = window.mraid.removeEventListener.bind(window.mraid, "viewableChange", viewable);
        window.mraid.addEventListener("viewableChange", viewable);
      }
    } catch { /* Browser without host lifecycle support. */ }
    sync();
    return () => {
      active = false;
      syncMediaRef.current = null;
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      if (removeViewable) { try { removeViewable(); } catch { /* Host disposed. */ } }
    };
  }, []);

  if (!endSceneHtml) return null;
  return (
    <section
      className={`end-scene-fade absolute inset-0 z-[60] overflow-hidden ${visible ? "is-visible" : "pointer-events-none"}`}
      aria-label="End scene"
      aria-hidden={!visible}
    >
      <PreparedEndCard waitForMedia={false}
        ref={iframeRef}
        srcDoc={endSceneHtml}
        title="Offer"
        className="pointer-events-none absolute inset-0 h-full w-full border-0"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        allow="autoplay"
        tabIndex={-1}
        onLoad={handleLoad}
      />
      <button
        type="button"
        data-sfx-exclude=""
        aria-label="Open offer"
        disabled={!visible}
        className="absolute inset-0 z-30 h-full w-full cursor-pointer bg-transparent focus-visible:outline-4 focus-visible:-outline-offset-4"
        onClick={event => {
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
