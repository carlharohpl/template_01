import hand from "../assets/img/hand-guide.webp";
import strawberry from "../assets/img/reel-strawberry.webp";
import honey from "../assets/img/reel-honey.webp";
import popcorn from "../assets/img/reel-popcorn.webp";
import chocolate from "../assets/img/reel-chocolate.webp";
import cherry from "../assets/img/reel-red-jar.webp";
import machine from "../assets/img/slot-machine-body.webp";
import reflection from "../assets/img/slot-machine-reflection.webp";
import bee from "../assets/img/honeybalm-bee.webp";
import lever from "../assets/img/slot-machine-lever.webp";

const SYMBOLS = [popcorn, strawberry, honey, chocolate, cherry];
const STEP = 146;
const LEFTS = [282, 509, 714];
const INITIAL = [[cherry, popcorn, strawberry], [strawberry, cherry, popcorn], [cherry, strawberry, honey]];
const STRIPS = SYMBOLS.map((winner, outcome) => INITIAL.map(initial => [
  SYMBOLS[(outcome + SYMBOLS.length - 1) % SYMBOLS.length], winner, SYMBOLS[(outcome + 1) % SYMBOLS.length],
  ...Array.from({ length: 4 }, () => SYMBOLS).flat(), ...initial,
]));
const LIGHTS = [[24,25],[38,25],[53,25],[68,25],[82,25],[92,47],[92,63],[82,75],[68,75],[53,75],[37,75],[23,75],[10,63],[10,47]];

// App owns input locks, outcome, cues, and scene changes.
export function SlotMachine({ outcome, phase, stopped, interactive, guidance, onSpin, onStopped }) {
  const spinning = phase === "spinning";
  const settled = ["win-feedback", "transition"].includes(phase);
  return (
    <>
      <img
        src={reflection}
        alt="Slot machine reflection"
        className="pointer-events-none absolute left-[85px] top-[1580px] z-10 w-[900px] select-none machine-reflection entrance-asset"
        draggable="false"
      />
      <img
        src={lever}
        alt="Pink slot machine lever"
        className="pointer-events-none absolute left-[800px] top-[592px] z-10 w-[170px] select-none machine-lever entrance-asset"
        draggable="false"
      />
      <img
        src={machine}
        alt="Gold and pink Honeybalm slot machine"
        className="pointer-events-none absolute left-[70px] top-[740px] z-20 w-[838px] select-none machine-body entrance-asset"
        draggable="false"
      />
      {STRIPS[outcome].map((strip, index) => {
        const reelSettled = stopped.includes(index) || settled;
        return (
          <div
            key={index}
            className={`pointer-events-none absolute inset-0 z-30 reel-window reel-window-${index} ${spinning && !reelSettled ? "reel-spinning" : ""} ${reelSettled ? "reel-settled" : ""}`}
            aria-hidden="true"
          >
            {strip.map((symbol, position) => (
              <img
                src={symbol}
                alt="Honeybalm reel product"
                className={`pointer-events-none absolute left-[var(--symbol-left)] top-[var(--symbol-top)] z-30 w-[145px] -translate-x-1/2 select-none reel-symbol ${phase === "entrance" || phase === "ready" ? `entrance-asset reel-entrance-${index}` : ""} ${phase === "win-feedback" && position === 1 ? "symbol-feedback" : ""}`}
                draggable="false"
                key={position}
                style={{ "--symbol-left": `${LEFTS[index]}px`, "--symbol-top": `${1013 + position * STEP}px`, "--reel-start": `${-23 * STEP}px`, "--reel-accelerate": `${-20 * STEP}px`, "--reel-brake": `${-6 * STEP}px` }}
                onAnimationEnd={position === 0 ? event => { if (event.animationName === "reel-spin") onStopped(index); } : undefined}
              />
            ))}
          </div>
        );
      })}
      <img
        src={bee}
        alt="Honeybalm bee emblem"
        className="pointer-events-none absolute left-[482px] top-[807px] z-30 w-[84px] select-none entrance-asset bee-entrance"
        draggable="false"
      />
      {LIGHTS.map(([x, y], index) => (
        <img
          src={machine}
          alt="Illuminated machine bulb"
          className="pointer-events-none absolute left-[70px] top-[740px] z-30 w-[838px] select-none entrance-asset machine-light"
          draggable="false"
          aria-hidden="true"
          key={index}
          style={{ "--light-x": `${x}%`, "--light-y": `${y}%`, "--light-delay": `${650 + index * 45}ms` }}
        />
      ))}
      <button
        type="button"
        aria-label="Spin for your Honeybalm offer"
        data-spin=""
        disabled={!interactive}
        onPointerDown={onSpin}
        onTouchStart={onSpin}
        onKeyDown={onSpin}
        className="pointer-events-auto absolute left-[110px] top-[740px] z-40 h-[900px] w-[850px] cursor-pointer touch-manipulation rounded-[100px] bg-transparent focus-visible:outline-4 focus-visible:outline-white disabled:pointer-events-none"
      />
      {(phase === "entrance" || phase === "ready") && <img
        src={hand}
        alt="Hand demonstrating a tap on the slot machine"
        className={`pointer-events-none absolute left-[580px] top-[1210px] z-40 w-[170px] select-none hand-guidance ${guidance ? "" : "hand-hidden"}`}
        draggable="false"
        aria-hidden={!guidance}
      />}
    </>
  );
}
