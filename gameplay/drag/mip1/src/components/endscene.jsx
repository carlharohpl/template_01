import { useCallback, useEffect, useRef, useState } from "react";
import { openDestination } from "./cta";
import useSound, { playSound, stopSound } from "../hooks/useSound";
import endSceneSfx from "../assets/sounds/endscene1.mp3?inline";
import endSceneHtml from "../assets/endscene/jobescape_acslanot_sip_20261201_04_emily_product_card_human_none_none.html?endcard";

const EndScene = ({ active = false, onReady }) => {
  // Prepare alongside gameplay so the first native gesture unlocks this cue too.
  const sound = useSound(endSceneSfx, { backend: "media", poolSize: 1, desktopPoolSize: 1, overflow: "drop-new" });
  const [visible, setVisible] = useState(false);
  const iframeRef = useRef(null);
  const frameRef = useRef(null);
  const fallbackRef = useRef(null);
  const revealedRef = useRef(false);
  const notifiedRef = useRef(false);
  const soundHandleRef = useRef(null);
  const syncMediaRef = useRef(null);
  const videoReadinessRef = useRef(null);

  const reveal = useCallback(() => {
    if (!active || revealedRef.current || frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        if (revealedRef.current) return;
        revealedRef.current = true;
        clearTimeout(fallbackRef.current);
        // Request audio in the same reveal frame, not a later passive effect.
        soundHandleRef.current = playSound(sound, { volume: 1, pendingMs: 1200 });
        setVisible(true);
      });
    });
  }, [active, sound]);

  const handleLoad = useCallback(() => {
    syncMediaRef.current?.();
    videoReadinessRef.current?.();
    const video = iframeRef.current?.contentDocument?.querySelector("video");
    if (!video || video.readyState >= 2) { reveal(); return; }
    video.addEventListener("loadeddata", reveal, { once: true });
    video.addEventListener("error", reveal, { once: true });
    videoReadinessRef.current = () => {
      video.removeEventListener("loadeddata", reveal);
      video.removeEventListener("error", reveal);
    };
  }, [reveal]);

  useEffect(() => {
    if (!active) return;
    fallbackRef.current = setTimeout(reveal, 1200);
    return () => {
      clearTimeout(fallbackRef.current);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      videoReadinessRef.current?.();
      videoReadinessRef.current = null;
      stopSound(soundHandleRef.current);
      soundHandleRef.current = null;
    };
  }, [active, reveal]);

  useEffect(() => {
    if (!active || !visible || notifiedRef.current) return;
    notifiedRef.current = true;
    onReady?.();
  }, [active, visible, onReady]);

  useEffect(() => {
    if (!active) return;
    let hostVisible = true;
    let pageHidden = false;
    let alive = true;
    let removeViewable = null;
    const sync = () => {
      if (!alive) return;
      try {
        iframeRef.current?.contentWindow?.__sipSetViewable?.(!document.hidden && !pageHidden && hostVisible);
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
      alive = false;
      syncMediaRef.current = null;
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      if (removeViewable) { try { removeViewable(); } catch { /* Host disposed. */ } }
    };
  }, [active]);

  if (!active) return null;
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
