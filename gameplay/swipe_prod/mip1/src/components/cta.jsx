import shopNow from "../assets/img/shop-now-cta.webp";

// AppLovin MIP navigation: window.__mip.openDestination() (defined in
// index.html's raw inline script) does the actual click-target resolution,
// mraid.open(destinationUrl) guard, and try/catch — kept there so the validator-scanned
// literal text survives Vite's minifier. See CLAUDE.md before touching this.
// eslint-disable-next-line react-refresh/only-export-components -- reused outside this file (see CLAUDE.md)
export const openDestination = () => {
  console.log("CTA clicked");
  window.__mip.openDestination();
};

export const Cta = () => (
  <>
    <img
      src={shopNow}
      alt="SHOP NOW"
      className="entrance-cta animate-scale-pulse pointer-events-none absolute left-1/2 top-[1685px] z-20 w-[472px] -translate-x-1/2 select-none"
      draggable="false"
      data-entrance=""
    />
    <button
      type="button"
      data-sfx-exclude=""
      data-cta=""
      data-entrance=""
      aria-label="Shop now"
      className="cta-hit-area absolute left-1/2 top-[1764.5px] z-30 h-[190.8px] w-[566.4px] -translate-x-1/2 -translate-y-1/2 cursor-pointer bg-transparent focus-visible:outline-4 focus-visible:outline-black"
      onPointerDown={event => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        openDestination();
      }}
    />
  </>
);
