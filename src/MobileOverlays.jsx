// Transient UI layered over the mobile tabs.
import { useEffect, useRef } from "react";
import { getDomain } from "./utils.js";
import { MC, TYPE } from "./mobileTheme.js";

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
      background: MC.border, color: MC.bright, fontFamily: FONT, fontSize: TYPE.body,
    }}>
      <span>{notice.message}</span>
      {notice.onUndo && (
        <button
          onClick={() => { notice.onUndo(); onClose(); }}
          style={{
            height: 44, padding: "0 16px", background: "transparent", border: "none",
            color: MC.accent, fontFamily: FONT, fontSize: TYPE.body, cursor: "pointer",
          }}>
          Undo
        </button>
      )}
    </div>
  );
}

// Bottom sheet with the less common actions for one article.
export function ActionSheet({ article, onDismiss, onClip, onBlock, onClose }) {
  const firstRef = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  const open = !!article;
  useEffect(() => {
    if (!open) return;
    firstRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!article) return null;
  const domain = getDomain(article.link);
  const row = (color) => ({
    display: "block", width: "100%", minHeight: 52, padding: "0 20px", textAlign: "left",
    background: "transparent", border: "none", borderTop: `1px solid ${MC.border}`,
    color, fontFamily: FONT, fontSize: TYPE.input, cursor: "pointer",
  });
  const run = (action) => () => { action(); onClose(); };

  return (
    <div
      data-testid="sheet-backdrop"
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 20, background: "rgba(0,0,0,0.6)",
        display: "flex", flexDirection: "column", justifyContent: "flex-end",
      }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Article actions"
        onClick={e => e.stopPropagation()}
        style={{
          background: MC.surf, borderRadius: "14px 14px 0 0",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}>
        <div style={{
          padding: "16px 20px 14px", color: MC.muted, fontFamily: FONT, fontSize: TYPE.meta, lineHeight: 1.4,
        }}>
          {article.title}
        </div>
        <button ref={firstRef} onClick={run(onDismiss)} style={row(MC.text)}>Dismiss</button>
        <button onClick={run(onClip)} style={row(MC.text)}>Clip to Obsidian</button>
        {domain && <button onClick={run(onBlock)} style={row(MC.red)}>{`Block ${domain}`}</button>}
        <button onClick={onClose} style={row(MC.muted)}>Cancel</button>
      </div>
    </div>
  );
}
