import { useCallback, useEffect, useRef, useState } from "react";
import { Cta, openDestination } from "./cta";
import endCardHtml from "../assets/endscene/okx_acslanot_sip_20261119_01_charlotte_product_video_human_none_none.html?endcard";


const endCardDocument = endCardHtml;

export default function EndScene({ language = "en", active = true, onReady }) {
  const buttonRef = useRef(null);
  const loaded = useRef(false);
  const revealed = useRef(false);
  const scheduleReveal = useRef(null);
  const removeMediaReady = useRef(null);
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
      removeMediaReady.current?.();
    };
  }, [onReady]);

  useEffect(() => {
    if (visible) buttonRef.current?.focus({ preventScroll: true });
  }, [visible]);

  const handleLoad = useCallback(event => {
    removeMediaReady.current?.();
    const child = event.currentTarget.contentWindow;
    const ready = () => {
      loaded.current = true;
      scheduleReveal.current?.();
    };
    if (child?.__okxEndSceneReady) ready();
    else if (child) {
      child.addEventListener("okx-end-scene-ready", ready, { once: true });
      removeMediaReady.current = () => child.removeEventListener("okx-end-scene-ready", ready);
    }
  }, []);

  const handleClick = useCallback(event => {
    event.stopPropagation();
    openDestination();
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[100] h-dvh w-full end-scene-fade ${visible ? "is-visible" : ""} ${active ? "" : "scene-inactive"}`}
      data-end-card="okx"
      aria-hidden={!visible}
    >
      <iframe
        title="OKX offer"
        data-language={language}
        data-end-scene="okx"
        srcDoc={endCardDocument}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-transparent"
        tabIndex={-1}
        onLoad={handleLoad}
      />
      <button
        ref={buttonRef}
        type="button"
        aria-label="Open offer"
        data-sfx-exclude=""
        disabled={!visible || !active}
        className="pointer-events-auto absolute inset-0 z-30 h-full w-full cursor-pointer bg-transparent outline-none disabled:pointer-events-none"
        onClick={handleClick}
      />
      {visible && <Cta language={language} endScene active={active} />}
    </div>
  );
}
