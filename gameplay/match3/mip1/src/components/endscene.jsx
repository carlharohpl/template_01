import { useCallback, useEffect, useRef, useState } from "react";
import endSceneHtml from "../assets/endscene/2mprojectllcmagnesium_acslanot_sip_20261015_02_emily_product_card_human_dh_unique.html?endcard";
import { openDestination } from "./cta";
import useSound, { playSound, stopSound } from "../hooks/useSound";
import endSceneSound from "../assets/sounds/endscene1.mp3?inline";


const bridgedHtml = endSceneHtml;

export default function EndScene({ onReady, active = true, promoHeadline, dateLabel }) {
  const [visible, setVisible] = useState(false);
  const revealed = useRef(false);
  const readySent = useRef(false);
  const fallback = useRef(null);
  const frames = useRef([]);
  const mounted = useRef(false);
  const scheduled = useRef(false);
  const endSceneAudio = useSound(endSceneSound, { backend: "media" });
  const soundSource = useRef(null);
  const iframeRef = useRef(null);

  const syncText = useCallback(() => {
    const document = iframeRef.current?.contentDocument;
    const promo = document?.querySelector('[data-hirelief-promo]');
    const date = document?.querySelector('[data-hirelief-date]');
    if (promo) promo.textContent = promoHeadline ?? '';
    if (date) date.textContent = dateLabel ?? '';
    if (promo || date) iframeRef.current.contentWindow.dispatchEvent(new Event('resize'));
  }, [promoHeadline, dateLabel]);
  useEffect(() => { if (active) syncText(); }, [active, syncText]);

  const reveal = useCallback(() => {
    if (!mounted.current || revealed.current) return;
    revealed.current = true;
    window.clearTimeout(fallback.current);
    setVisible(true);
  }, []);

  const scheduleReveal = useCallback(() => {
    if (!mounted.current || revealed.current || scheduled.current) return;
    scheduled.current = true;
    window.clearTimeout(fallback.current);
    frames.current.push(requestAnimationFrame(() => {
      frames.current.push(requestAnimationFrame(reveal));
    }));
  }, [reveal]);

  useEffect(() => {
    if (!active) return;
    mounted.current = true;
    scheduled.current = false;
    fallback.current = window.setTimeout(scheduleReveal, 1200);
    const pendingFrames = frames.current;
    const iframe = iframeRef.current;
    return () => {
      mounted.current = false;
      window.clearTimeout(fallback.current);
      pendingFrames.forEach(cancelAnimationFrame);
      stopSound(soundSource.current);
      try { iframe?.contentWindow?.__mip?.disposeCalendar?.(); } catch { /* The frame may already be disposed. */ }
    };
  }, [active, scheduleReveal]);

  useEffect(() => {
    if (!active || !visible || readySent.current) return;
    readySent.current = true;
    soundSource.current = playSound(endSceneAudio);
    onReady?.();
  }, [active, visible, onReady, endSceneAudio]);

  if (!active) return null;

  return (
    <section
      aria-label="End scene"
      data-end-scene="provided"
      className={`end-scene-fade absolute inset-0 z-[100] overflow-hidden ${visible ? "is-visible" : "pointer-events-none"}`}
    >
      <PreparedEndCard
        tabIndex={-1}
        ref={iframeRef}
        title="HiRelief promotional end scene"
        srcDoc={bridgedHtml}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        className="pointer-events-none absolute inset-0 h-full w-full border-0"
        onLoad={() => { syncText(); scheduleReveal(); }}
      />
      <button data-sfx-exclude=""
        type="button"
        aria-label="Open offer"
        data-cta=""
        onPointerDown={event => event.stopPropagation()}
        disabled={!visible}
        className="absolute inset-0 z-30 h-full w-full touch-manipulation cursor-pointer border-0 bg-transparent p-0"
        onClick={(event) => {
          event.stopPropagation();
          openDestination();
        }}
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
