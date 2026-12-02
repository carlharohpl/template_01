import { useCallback, useEffect, useRef, useState } from 'react'
import endSceneHtml from '../assets/endscene/endscene.html?endcard'
import { openDestination } from './cta'



const endSceneHtmlWithBridge = endSceneHtml

export default function EndScene({ onReady }) {
  const [visible, setVisible] = useState(false)
  const active = useRef(false)
  const scheduled = useRef(false)
  const revealed = useRef(false)
  const frames = useRef([])
  const fallback = useRef(0)
  const iframeRef = useRef(null)
  const readyCallback = useRef(onReady)
  useEffect(() => { readyCallback.current = onReady }, [onReady])
  const reveal = useCallback(() => {
    if (!active.current || scheduled.current || revealed.current) return
    scheduled.current = true
    clearTimeout(fallback.current)
    frames.current.push(requestAnimationFrame(() => {
      frames.current.push(requestAnimationFrame(() => {
        if (!active.current || revealed.current) return
        revealed.current = true
        setVisible(true)
        readyCallback.current?.()
      }))
    }))
  }, [])
  useEffect(() => {
    active.current = true
    scheduled.current = false
    fallback.current = setTimeout(reveal, 1200)
    const pending = frames.current
    const iframe = iframeRef.current
    return () => {
      active.current = false
      clearTimeout(fallback.current)
      pending.forEach(cancelAnimationFrame)
      try { iframe?.contentWindow?.__mip?.disposeCalendar?.() } catch { /* Already disposed. */ }
    }
  }, [reveal])
  return (
    <main className={`html-end-wrapper end-scene-fade${visible ? ' is-visible' : ''}`}>
      <PreparedEndCard
        ref={iframeRef}
        title="Jones Road offer"
        className="pointer-events-none html-end-scene"
        tabIndex={-1}
        srcDoc={endSceneHtmlWithBridge}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        onLoad={reveal}
      />
      <button data-sfx-exclude=""
        type="button"
        className="end-click-layer absolute inset-0 z-30 h-full w-full"
        data-cta=""
        onPointerDown={event => event.stopPropagation()}
        aria-label="Open offer"
        disabled={!visible}
        onClick={(event) => {
          event.stopPropagation()
          openDestination()
        }}
      />
    </main>
  )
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
