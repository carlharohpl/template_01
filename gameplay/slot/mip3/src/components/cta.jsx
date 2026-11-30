import { useEffect, useState } from "react";
import enCta from "../assets/img/en/download-now.webp";
import viCta from "../assets/img/vi/download-now.webp";
import arCta from "../assets/img/ar/download-now.webp";
import cnCta from "../assets/img/zh-cn/download-now.webp";
import twCta from "../assets/img/zh-tw/download-now.webp";
import ukCta from "../assets/img/uk/download-now.webp";
import ruCta from "../assets/img/ru/download-now.webp";
function endCardLayout() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const portrait = height >= width;
  const extreme = Math.max(width, height) / Math.min(width, height) > 1.8;
  const boxWidth = !portrait && extreme ? height * 16 / 9 : width;
  const boxHeight = portrait && extreme ? width * 16 / 9 : height;
  const nativeWidth = portrait ? 854 : 1138;
  const nativeHeight = portrait ? 1138 : 854;
  const scale = Math.max(boxWidth / nativeWidth, boxHeight / nativeHeight);
  return {
    scale: scale * (portrait ? 1 : 1.138),
    center: (width - nativeWidth * scale) / 2 + (portrait ? 427 : 788) * scale,
    top: (height - nativeHeight * scale) / 2 + (portrait ? 991 : 585) * scale,
  };
}

const CTA_ART = {
  en: { image: enCta, width: 375, label: "Download Now" },
  vi: { image: viCta, width: 262, label: "TẢI NGAY" },
  ar: { image: arCta, width: 242, label: "حمّل الآن" },
  "zh-cn": { image: cnCta, width: 242, label: "立即下载" },
  "zh-tw": { image: twCta, width: 242, label: "立即下載" },
  uk: { image: ukCta, width: 458, label: "ЗАВАНТАЖИТИ ЗАРАЗ" },
  ru: { image: ruCta, width: 397, label: "СКАЧАТЬ СЕЙЧАС" },
};

// Shared by the gameplay CTA, compatibility helpers, and end-scene overlay.
// eslint-disable-next-line react-refresh/only-export-components
export function openDestination() {
  console.log("CTA clicked");
  window.__mip.openDestination();
}

export const Cta = ({ language = "en", ready = true, active = true, endScene = false }) => {
  const [endLayout, setEndLayout] = useState(endCardLayout);
  useEffect(() => {
    if (!endScene) return;
    const resize = () => setEndLayout(endCardLayout());
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);
    window.visualViewport?.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("orientationchange", resize);
      window.visualViewport?.removeEventListener("resize", resize);
    };
  }, [endScene]);
  const artwork = CTA_ART[language] || CTA_ART.en;
  // The supplied translations have equal heights and different natural widths.
  const scale = endScene ? endLayout.scale : 583 / 375;
  const width = artwork.width * scale;
  const height = 104 * scale;
  const left = endScene ? `${endLayout.center}px` : "50%";
  const top = endScene ? endLayout.top : 1656;
  return (
  <>
    <img
      src={artwork.image}
      alt={artwork.label}
      className={`pointer-events-none absolute left-[var(--cta-left)] top-[var(--cta-top)] z-50 w-[var(--cta-width)] -translate-x-1/2 select-none ${endScene ? "animate-scale-pulse" : "entrance-asset cta-entrance animate-scale-pulse"}`}
      draggable="false"
      style={{ "--cta-width": `${width}px`, "--cta-left": left, "--cta-top": `${top}px` }}
    />
    <button
      type="button"
      data-cta="true"
      data-sfx-exclude=""
      aria-label={artwork.label}
      disabled={!ready || !active}
      className="pointer-events-auto absolute left-[var(--cta-left)] top-[var(--cta-hit-top)] z-[60] h-[var(--cta-hit-height)] w-[var(--cta-hit-width)] -translate-x-1/2 cursor-pointer touch-manipulation rounded-sm bg-transparent focus-visible:outline-4 focus-visible:outline-[#b8ff28] disabled:pointer-events-none"
      style={{ "--cta-left": left, "--cta-hit-top": `${top - height * 0.1}px`, "--cta-hit-height": `${height * 1.2}px`, "--cta-hit-width": `${width * 1.2}px` }}
      onClick={event => {
        event.stopPropagation();
        openDestination();
      }}
    />
  </>
  );
};

