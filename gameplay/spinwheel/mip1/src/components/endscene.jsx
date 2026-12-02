import { useCallback, useEffect, useRef, useState } from "react";
import endSceneHtml from "../assets/endscene/endscene.html?endcard";
import { openDestination } from "./cta";
import useSound, { playSound, stopSound } from "../hooks/useSound";
import endSceneSound from "../assets/sounds/endscene1.mp3?inline";

// Preserve the supplied HTML; only bridge the parent ad host into its iframe.

const bridgedHtml = endSceneHtml;
// Start the offer cue at the requested point in the original videos.
const OFFER_REVEAL_SECONDS = 3;

const EndScene = ({ active, onReady }) => {
  // Mount the pool before the spin tap so that gesture can prime this delayed cue.
  const soundPool = useSound(endSceneSound, { backend: "media" });
  const soundRef = useRef(null);
  const viewableRef = useRef(true);
  const iframeRef = useRef(null);
  const revealedRef = useRef(false);
  const framesRef = useRef([]);
  const mediaCleanupRef = useRef(null);
  const audioCleanupRef = useRef(null);
  const offerSoundPlayedRef = useRef(false);
  const fallbackRef = useRef(null);
  const [visible, setVisible] = useState(false);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    window.clearTimeout(fallbackRef.current);
    mediaCleanupRef.current?.();
    setVisible(true);
    onReady?.();
  }, [onReady]);

  const revealAfterPaint = useCallback(() => {
    if (revealedRef.current || framesRef.current.length) return;
    framesRef.current = [requestAnimationFrame(() => {
      framesRef.current.push(requestAnimationFrame(reveal));
    })];
  }, [reveal]);

  useEffect(() => {
    if (!active) return;
    // Some ad hosts suppress iframe load/media events; keep a bounded fallback.
    fallbackRef.current = window.setTimeout(revealAfterPaint, 1200);
    return () => {
      window.clearTimeout(fallbackRef.current);
      framesRef.current.forEach(cancelAnimationFrame);
      framesRef.current = [];
      mediaCleanupRef.current?.();
      audioCleanupRef.current?.();
    };
  }, [active, revealAfterPaint]);

  const handleLoad = useCallback(() => {
    mediaCleanupRef.current?.();
    audioCleanupRef.current?.();
    const video = iframeRef.current?.contentDocument?.querySelector("video");
    if (video) {
      // Follow media time so buffering, pauses, and orientation changes stay in sync.
      const syncOfferSound = () => {
        if (
          offerSoundPlayedRef.current ||
          !revealedRef.current ||
          document.hidden ||
          !viewableRef.current ||
          video.paused ||
          video.seeking ||
          video.currentTime < OFFER_REVEAL_SECONDS
        ) return;
        offerSoundPlayedRef.current = true;
        soundRef.current = playSound(soundPool);
      };
      const events = ["timeupdate", "playing", "seeked"];
      events.forEach((event) => video.addEventListener(event, syncOfferSound));
      audioCleanupRef.current = () => {
        events.forEach((event) => video.removeEventListener(event, syncOfferSound));
      };
      syncOfferSound();
    }
    if (!video || video.readyState >= 2) {
      revealAfterPaint();
      return;
    }
    // A loaded HTML document can still be waiting for its first video frame.
    video.addEventListener("loadeddata", revealAfterPaint, { once: true });
    mediaCleanupRef.current = () => video.removeEventListener("loadeddata", revealAfterPaint);
  }, [revealAfterPaint, soundPool]);

  useEffect(() => {
    const stopAudio = () => {
      stopSound(soundRef.current);
      soundRef.current = null;
    };
    const onVisibilityChange = () => {
      if (document.hidden) stopAudio();
    };
    const onViewableChange = (viewable) => {
      viewableRef.current = Boolean(viewable);
      if (!viewable) stopAudio();
    };
    const _removeHostListener = window.mraid?.removeEventListener?.bind(window.mraid);
    try {
      viewableRef.current = window.mraid?.isViewable?.() ?? true;
    } catch {
      // Keep the default for preview bridges without viewability support.
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.mraid?.addEventListener?.("viewableChange", onViewableChange);
    return () => {
      stopAudio();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      _removeHostListener?.("viewableChange", onViewableChange);
    };
  }, []);

  if (!active) return null;

  return (
    <section
      aria-label="Prose special offer"
      aria-hidden={!visible}
      inert={!visible}
      className={`absolute inset-0 z-[100] h-dvh w-full overflow-hidden end-scene-fade ${visible ? "is-visible" : "pointer-events-none"}`}
    >
      <PreparedEndCard waitForMedia={false}
        ref={iframeRef}
        title="Prose special offer"
        srcDoc={bridgedHtml}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        allow="autoplay"
        tabIndex={-1}
        className="pointer-events-none absolute inset-0 h-full w-full border-0"
        onLoad={handleLoad}
      />
      <button data-sfx-exclude=""
        type="button"
        aria-label="Open offer"
        disabled={!visible}
        className="absolute inset-0 z-30 h-full w-full cursor-pointer border-0 bg-transparent focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-[#4D523C]"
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
