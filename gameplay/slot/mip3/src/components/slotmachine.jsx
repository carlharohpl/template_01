import hand from "../assets/img/hand-guide.webp";
import bitcoin from "../assets/img/crypto-btc.webp";
import tether from "../assets/img/crypto-usdt.webp";
import bnb from "../assets/img/crypto-bnb.webp";
import xrp from "../assets/img/crypto-xrp.webp";
import machine from "../assets/img/slot-machine.webp";
import enStop from "../assets/img/en/stop-button.webp";
import viStop from "../assets/img/vi/stop-button.webp";
import arStop from "../assets/img/ar/stop-button.webp";
import cnStop from "../assets/img/zh-cn/stop-button.webp";
import twStop from "../assets/img/zh-tw/stop-button.webp";
import ukStop from "../assets/img/uk/stop-button.webp";
import ruStop from "../assets/img/ru/stop-button.webp";

const CONTROLS = {
  en: { image: enStop, stop: "Stop reels", start: "Spin reels" },
  vi: { image: viStop, stop: "DỪNG", start: "QUAY ĐỂ THẮNG" },
  ar: { image: arStop, stop: "إيقاف", start: "أدر لتربح" },
  "zh-cn": { image: cnStop, stop: "停止", start: "旋转赢奖" },
  "zh-tw": { image: twStop, stop: "停止", start: "旋轉贏獎" },
  uk: { image: ukStop, stop: "СТОП", start: "КРУТИ, ЩОБ ВИГРАТИ" },
  ru: { image: ruStop, stop: "СТОП", start: "КРУТИ, ЧТОБЫ ВЫИГРАТЬ" },
};

const SYMBOLS = [
  { image: bitcoin, name: "BTC" }, { image: tether, name: "USDT" },
  { image: bnb, name: "BNB" }, { image: xrp, name: "XRP" },
];
const STRIP = Array.from({ length: 24 }, (_, position) => position);
const LEFTS = [353, 541, 729];

// App owns input, the once-per-spin outcome, stopping offsets, and cue lifecycle.
export function SlotMachine({ language = "en", phase, startOffsets, stopped, stops, interactive, guidance, onInteract, onStopped }) {
  const won = phase === "win-feedback" || phase === "complete";
  const control = CONTROLS[language] || CONTROLS.en;
  return (
    <>
      <img
        src={machine}
        alt="Neon green OKX slot machine"
        className="pointer-events-none absolute left-[calc(50%+16.5px)] top-[640px] z-20 w-[807px] -translate-x-1/2 select-none entrance-asset machine-body"
        draggable="false"
      />
      <img
        src={machine}
        alt="Illuminated machine frame"
        className="pointer-events-none absolute left-[calc(50%+16.5px)] top-[640px] z-30 w-[807px] -translate-x-1/2 select-none entrance-asset machine-light"
        draggable="false"
        aria-hidden="true"
      />
      {[0, 1, 2].map(index => {
        const settled = stopped.includes(index) || won;
        return (
          <div
            key={index}
            className={`pointer-events-none absolute inset-0 z-30 reel-window reel-window-${index} ${settled ? "reel-settled" : phase === "spinning" ? "reel-spinning" : phase === "stopping" ? "reel-stopping" : ""}`}
            aria-hidden="true"
            data-reel={index}
            data-winner={won ? SYMBOLS[(stops[index].winner + startOffsets[index]) % 4].name : undefined}
          >
            {STRIP.map(position => {
              const symbol = SYMBOLS[(position + startOffsets[index]) % 4];
              return (
              <img
                src={symbol.image}
                alt={symbol.name}
                className={`pointer-events-none absolute left-[var(--symbol-left)] top-[var(--symbol-top)] z-30 w-[146px] -translate-x-1/2 select-none reel-symbol ${phase === "entrance" || phase === "ready" ? `entrance-asset reel-entrance-${index}` : ""} ${won && position === stops[index].winner ? "symbol-winning" : ""}`}
                draggable="false"
                key={position}
                style={{ "--symbol-left": `${LEFTS[index]}px`, "--symbol-top": `${846 + (position - 20) * 129}px`, "--stop-from": `${stops[index].from}px`, "--stop-to": `${stops[index].to}px`, "--brake-y": stops[index].brakeY ?? 0.5 }}
                data-reel-marker={position === 0 ? index : undefined}
                onAnimationEnd={position === 0 ? event => { if (event.animationName === "reel-brake") onStopped(index); } : undefined}
              />
              );
            })}
          </div>
        );
      })}
      <img
        src={control.image}
        alt={control.stop}
        className="pointer-events-none absolute left-1/2 top-[1307px] z-30 w-[340px] -translate-x-1/2 select-none entrance-asset control-entrance"
        draggable="false"
      />
      <button
        type="button"
        aria-label={control.start}
        data-spin=""
        data-action="start"
        data-sfx-exclude={phase === "ready" ? undefined : ""}
        disabled={!interactive || phase !== "ready"}
        onPointerDown={onInteract}
        onTouchStart={event => { if (!window.PointerEvent) onInteract(event); }}
        onKeyDown={onInteract}
        onClick={event => { if (event.detail === 0) onInteract(event); }}
        className="pointer-events-auto absolute left-[175px] top-[726px] z-40 h-[755px] w-[730px] cursor-pointer touch-manipulation rounded-[60px] bg-transparent focus-visible:outline-4 focus-visible:outline-[#b8ff28] disabled:pointer-events-none"
      />
      <button
        type="button"
        aria-label={control.stop}
        data-action="stop"
        data-sfx-exclude={phase === "spinning" ? undefined : ""}
        disabled={!interactive || phase !== "spinning"}
        onPointerDown={onInteract}
        onTouchStart={event => { if (!window.PointerEvent) onInteract(event); }}
        onKeyDown={onInteract}
        onClick={event => { if (event.detail === 0) onInteract(event); }}
        className="pointer-events-auto absolute left-1/2 top-[1297px] z-[45] h-[126px] w-[360px] -translate-x-1/2 cursor-pointer touch-manipulation rounded-[30px] bg-transparent focus-visible:outline-4 focus-visible:outline-[#b8ff28] disabled:cursor-default"
      />
      <img
        src={hand}
        alt={phase === "spinning" ? "Hand demonstrating a tap on Stop" : "Hand demonstrating a tap on the slot machine"}
        className={`pointer-events-none absolute ${phase === "spinning" ? "left-[548px] top-[1342px]" : "left-[606px] top-[1080px]"} z-40 w-[140px] select-none hand-guidance ${guidance ? "" : "hand-hidden"}`}
        draggable="false"
        aria-hidden="true"
      />
    </>
  );
}
