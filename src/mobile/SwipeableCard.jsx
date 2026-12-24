import { useState, useRef } from "react";
import { MC, TYPE } from "../mobileTheme.js";

const SWIPE_DISMISS_THRESHOLD = 90;

const SWIPE_CLIP_THRESHOLD = 90;

const CLICK_AFTER_DRAG_MS = 500;

export default function SwipeableCard({ articleId, onDismiss, onSwipeLeft, disabled, children }) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const axis = useRef(null);
  const draggedAt = useRef(0);

  const onTouchStart = (e) => {
    draggedAt.current = 0;
    if (disabled) return;
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY };
    axis.current = null;
    setDragging(true);
  };
  const onTouchMove = (e) => {
    if (disabled || !dragging) return;
    const t = e.touches[0];
    const dx = t.clientX - start.current.x;
    const dy = t.clientY - start.current.y;
    if (!axis.current) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      axis.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (axis.current === "x") {
      setDragX(Math.max(-140, Math.min(140, dx)));
    }
  };
  const reset = () => {
    if (axis.current === "x") draggedAt.current = Date.now();
    setDragging(false);
    setDragX(0);
    axis.current = null;
  };
  const onTouchEnd = () => {
    if (disabled) return;
    if (dragX > SWIPE_DISMISS_THRESHOLD) onDismiss();
    else if (dragX < -SWIPE_CLIP_THRESHOLD && onSwipeLeft) onSwipeLeft();
    reset();
  };
  // A swipe that starts on the headline must not also open the article.
  const onClickCapture = (e) => {
    if (Date.now() - draggedAt.current > CLICK_AFTER_DRAG_MS) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div data-article-id={articleId} style={{ position: "relative", overflow: "hidden" }}>
      <div style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center",
        padding: "0 18px", background: "rgba(240,106,106,0.14)", color: MC.red,
        fontSize: TYPE.meta, fontFamily: "'Noto Sans Nabataean', sans-serif",
        opacity: dragX > 12 ? Math.min(1, dragX / SWIPE_DISMISS_THRESHOLD) : 0,
      }}>
        ✕ Dismiss
      </div>
      <div style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "flex-end",
        padding: "0 18px", background: "rgba(155,109,255,0.14)", color: MC.obsidian,
        fontSize: TYPE.meta, fontFamily: "'Noto Sans Nabataean', sans-serif",
        opacity: dragX < -12 ? Math.min(1, -dragX / SWIPE_CLIP_THRESHOLD) : 0,
      }}>
        📤 Clip to Obsidian
      </div>
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={reset}
        onClickCapture={onClickCapture}
        style={{
          position: "relative",
          touchAction: "pan-y", // the browser scrolls vertically; sideways drags are ours
          transform: `translateX(${dragX}px)`,
          transition: dragging ? "none" : "transform 0.2s ease",
        }}>
        {children}
      </div>
    </div>
  );
}
