import { useEffect, useRef, useState } from "react";
import downloadNow from "../assets/img/download-now-cta.webp";

// AppLovin MIP navigation: window.__mip.openDestination() (defined in
// index.html's raw inline script) does the actual click-target resolution,
// mraid.open(destinationUrl) guard, and try/catch — kept there so the validator-scanned
// literal text survives Vite's minifier. See CLAUDE.md before touching this.
// eslint-disable-next-line react-refresh/only-export-components -- reused outside this file (see CLAUDE.md)
export const openDestination = () => {
  console.log("CTA clicked");
  window.__mip.openDestination();
};

export const Cta = ({ active = true }) => {
  const imageRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const image = imageRef.current;
    let disposed = false;
    let settled = false;
    let readyFrame = null;
    const finish = () => {
      if (disposed || settled) return;
      settled = true;
      clearTimeout(fallback);
      readyFrame = requestAnimationFrame(() => {
        readyFrame = requestAnimationFrame(() => {
          readyFrame = null;
          if (!disposed) setReady(true);
        });
      });
    };
    const decode = () => {
      if (typeof image.decode !== "function") return finish();
      try { Promise.resolve(image.decode()).then(finish, finish); } catch { finish(); }
    };
    const fallback = setTimeout(finish, 1500);
    image.addEventListener("load", decode);
    image.addEventListener("error", finish);
    if (image.complete) decode();
    return () => {
      disposed = true;
      clearTimeout(fallback);
      if (readyFrame !== null) cancelAnimationFrame(readyFrame);
      image.removeEventListener("load", decode);
      image.removeEventListener("error", finish);
    };
  }, []);

  return (
    <>
      <img
        src={downloadNow}
        alt="Download now"
        className="pointer-events-none absolute left-1/2 top-[1620px] z-20 w-[621px] -translate-x-1/2 select-none animate-scale-pulse cta-art"
        draggable="false"
        ref={imageRef}
        data-ready={ready}
        data-active={active}
      />
      <button
        type="button"
        className="absolute left-1/2 top-[1602.5px] z-30 h-[210px] w-[746px] -translate-x-1/2 cursor-pointer touch-manipulation rounded-full bg-transparent focus-visible:outline-4 focus-visible:outline-blue-600"
        data-cta=""
        data-sfx-exclude=""
        aria-label="Download now"
        disabled={!ready || !active}
        onClick={(event) => {
          event.stopPropagation();
          openDestination();
        }}
      />
    </>
  );
};
