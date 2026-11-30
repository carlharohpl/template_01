import { useEffect, useState } from "react";
import strawberry from "../assets/img/reward-strawberry.webp";
import honey from "../assets/img/reward-honey.webp";
import popcorn from "../assets/img/reward-popcorn.webp";
import chocolate from "../assets/img/reward-chocolate.webp";
import redJar from "../assets/img/reward-red-jar.webp";
import panel from "../assets/img/countdown-panel.webp";
import timerBox from "../assets/img/countdown-box.webp";

// The same product order as the reel symbols; App selects one outcome per spin.
const REWARDS = [
  { image: popcorn, alt: "Winning Honeybalm popcorn jar" },
  { image: strawberry, alt: "Winning Honeybalm strawberry jar" },
  { image: honey, alt: "Winning Honeybalm honey swirl jar" },
  { image: chocolate, alt: "Winning Honeybalm chocolate jar" },
  { image: redJar, alt: "Winning Honeybalm red jar" },
];

// Match the supplied end card's local-midnight countdown and daily reset.
function countdownTimestamp() {
  // Preview tools can replace Date's current time independently in each frame.
  const timestamp = performance.timeOrigin + performance.now();
  return Number.isFinite(timestamp) ? Math.floor(timestamp) : Date.now();
}

function secondsUntilMidnight() {
  const now = new Date(countdownTimestamp());
  const midnight = new Date(now.getTime());
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.ceil((midnight.getTime() - now.getTime()) / 1000));
}

// Only digits rerender each second; artwork motion is independent.
function Countdown({ active }) {
  const [remaining, setRemaining] = useState(secondsUntilMidnight);
  useEffect(() => {
    if (!active) return;
    let timer;
    const tick = () => {
      setRemaining(secondsUntilMidnight());
      timer = setTimeout(tick, 1000 - (countdownTimestamp() % 1000));
    };
    const refresh = () => { clearTimeout(timer); tick(); };
    tick();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active]);
  const values = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60];
  return values.map((value, index) => (
    <span
      key={index}
      className="pointer-events-none absolute left-[var(--timer-left)] top-[773px] z-40 w-[139px] select-none font-[Smile] text-[65px] font-bold leading-none text-center text-white reward-asset countdown-digit"
      style={{ "--timer-left": `${260 + index * 197}px` }}
      data-countdown={index}
      aria-hidden={!active}
    >
      {String(value).padStart(2, "0")}
    </span>
  ));
}

export default function Scene2({ outcome, visible, countdownActive = visible }) {
  return (
    <>
      <h2
        className="pointer-events-none absolute left-1/2 top-[209px] z-30 w-[900px] -translate-x-1/2 select-none font-[Smile] text-[78px] font-bold leading-none text-center text-white reward-asset reward-heading"
        aria-hidden={!visible}
      >
        YOU'VE GOT
      </h2>
      <p
        className="pointer-events-none absolute left-1/2 top-[359px] z-30 w-[1000px] -translate-x-1/2 select-none font-[Smile] text-[118px] font-bold leading-none text-center text-white reward-asset reward-offer"
        aria-hidden={!visible}
      >
        UP TO<br /><span className="text-[192px] leading-[1.03]">50% OFF</span>
      </p>
      <img
        src={panel}
        alt="Offer countdown panel"
        className="pointer-events-none absolute left-1/2 top-[660px] z-30 w-[784px] -translate-x-1/2 select-none reward-asset countdown-panel"
        draggable="false"
        aria-hidden={!visible}
      />
      <p
        className="pointer-events-none absolute left-1/2 top-[677px] z-40 w-[740px] -translate-x-1/2 select-none font-[Smile] text-[44px] font-bold leading-none text-center text-[#ff5400] reward-asset countdown-label"
        aria-hidden={!visible}
      >
        offer expires tonight
      </p>
      {[260, 457, 654].map((left, index) => (
        <img
          src={timerBox}
          alt="Orange countdown box"
          className="pointer-events-none absolute left-[var(--timer-left)] top-[739px] z-30 w-[139px] select-none reward-asset countdown-box"
          draggable="false"
          aria-hidden={!visible}
          key={index}
          style={{ "--timer-left": `${left}px` }}
        />
      ))}
      {[412, 609].map(left => (
        <span
          key={left}
          className="pointer-events-none absolute left-[var(--timer-left)] top-[779px] z-40 w-[34px] select-none font-[Smile] text-[54px] font-bold leading-none text-center text-[#ff5400] reward-asset countdown-digit"
          style={{ "--timer-left": `${left}px` }}
          aria-hidden={!visible}
        >
          :
        </span>
      ))}
      <Countdown active={countdownActive} />
      {REWARDS.map((product, index) => <img
        src={product.image}
        alt={product.alt}
        className={`pointer-events-none absolute left-1/2 top-[986px] z-30 w-[735px] -translate-x-1/2 select-none reward-asset reward-product ${outcome === index ? "" : "reward-unselected"}`}
        draggable="false"
        aria-hidden={!visible || outcome !== index}
        data-winning-product={outcome === index}
        key={product.image}
      />)}
    </>
  );
}
