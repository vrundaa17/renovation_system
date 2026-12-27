import { useEffect, useRef, useState } from "react";
import { useAuthedImage } from "../utils/useAuthedImage";

function BeforeAfter({
  beforeSrc,
  afterSrc,
  beforeLabel = "Original",
  afterLabel = "Redesigned",
  onAfterError,
}) {
  const frameRef = useRef(null);
  const [pos, setPos] = useState(50);
  const [dragging, setDragging] = useState(false);

  const before = useAuthedImage(beforeSrc);
  const after = useAuthedImage(afterSrc);

  // Tell the parent when the redesign image is missing (no preview yet)
  useEffect(() => {
    if (after.failed && onAfterError) onAfterError();
  }, [after.failed]);

  function setFromClientX(clientX) {
    const rect = frameRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(100, Math.max(0, pct)));
  }

  function onPointerDown(e) {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    setFromClientX(e.clientX);
  }

  function onPointerMove(e) {
    if (dragging) setFromClientX(e.clientX);
  }

  function onPointerUp() {
    setDragging(false);
  }

  return (
    <div className="ba">
      <div
        className="ba-frame"
        ref={frameRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {after.src && (
          <img src={after.src} alt={afterLabel} className="ba-img" draggable={false} />
        )}
        {before.src && (
          <img
            src={before.src}
            alt={beforeLabel}
            className="ba-img ba-before"
            draggable={false}
            style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          />
        )}
        {!after.src && !after.failed && afterSrc && (
          <div className="ba-loading">Preparing preview…</div>
        )}
        <div className="ba-handle" style={{ left: `${pos}%` }}>
          <span className="ba-knob">⇆</span>
        </div>

        <span className="ba-tag ba-tag-left">{beforeLabel}</span>
        <span className="ba-tag ba-tag-right">{afterLabel}</span>
      </div>

      <input
        type="range"
        min="0"
        max="100"
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="ba-range"
        aria-label="Compare original and redesign"
      />
    </div>
  );
}

export default BeforeAfter;