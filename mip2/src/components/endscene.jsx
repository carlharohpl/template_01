import { useCallback, useEffect, useRef, useState } from "react";
import { openDestination } from "./cta";

// Replace this inactive value with a supplied .html?endcard import when needed.
// Review standalone compatibility and shared calendar consumers before wiring it.
const endSceneHtml = null;

const EndScene = ({ onReady }) => {
  const [visible, setVisible] = useState(false);
  const iframeRef = useRef(null);
  const frameRef = useRef(null);
  const fallbackRef = useRef(null);
  const revealedRef = useRef(false);
  const notifiedRef = useRef(false);
  const syncMediaRef = useRef(null);
  const cancelReadinessRef = useRef(null);

  const reveal = useCallback(() => {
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
    syncMediaRef.current?.();
    cancelReadinessRef.current?.();
    let cancelled = false;
    const cleanups = [];
    cancelReadinessRef.current = () => {
      cancelled = true;
      cleanups.forEach(cleanup => cleanup());
    };
    const frameDocument = iframeRef.current?.contentDocument;
    if (!frameDocument) { reveal(); return; }
    const images = [...frameDocument.images].map(image => image.decode?.().catch(() => {}));
    const videos = [...frameDocument.querySelectorAll("video")].map(video => {
      if (video.readyState >= 2 || video.error) return Promise.resolve();
      return new Promise(resolve => {
        const done = () => { cleanup(); resolve(); };
        const cleanup = () => {
          video.removeEventListener("loadeddata", done);
          video.removeEventListener("error", done);
        };
        cleanups.push(() => { cleanup(); resolve(); });
        video.addEventListener("loadeddata", done);
        video.addEventListener("error", done);
      });
    });
    Promise.allSettled([...images, ...videos]).then(() => {
      if (!cancelled) reveal();
    });
  }, [reveal]);

  useEffect(() => {
    if (!endSceneHtml) return;
    fallbackRef.current = setTimeout(reveal, 1200);
    return () => {
      clearTimeout(fallbackRef.current);
      cancelReadinessRef.current?.();
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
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
    const iframe = iframeRef.current;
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
      try { iframe?.contentWindow?.__mipDisposeEndCard?.(); } catch { /* Frame already disposed. */ }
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
      <iframe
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
