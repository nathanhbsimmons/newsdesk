// Transient UI layered over the mobile tabs.
import { useEffect, useRef } from "react";
import { MC } from "./mobileTheme.js";

const FONT = "'Noto Sans Nabataean', sans-serif";
const NOTICE_MS = 5000;

// Short message with an optional Undo, shown directly above the bottom nav.
export function NoticeBar({ notice, onClose }) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  const id = notice?.id;
  useEffect(() => {
    if (id == null) return;
    const timer = setTimeout(() => close.current(), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [id]);

  if (!notice) return null;
  return (
    <div role="status" style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      minHeight: 44, flexShrink: 0, paddingLeft: 16,
      background: MC.border, color: MC.bright, fontFamily: FONT, fontSize: 15,
    }}>
      <span>{notice.message}</span>
      {notice.onUndo && (
        <button
          onClick={() => { notice.onUndo(); onClose(); }}
          style={{
            height: 44, padding: "0 16px", background: "transparent", border: "none",
            color: MC.accent, fontFamily: FONT, fontSize: 15, cursor: "pointer",
          }}>
          Undo
        </button>
      )}
    </div>
  );
}
