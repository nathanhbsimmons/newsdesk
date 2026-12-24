import { MC, TYPE } from "../mobileTheme.js";

export const mInput = {
  width: "100%", background: "#0b0d12", border: "1px solid #1e2230",
  color: "#c8cdd8", fontFamily: "'Noto Sans Nabataean', sans-serif",
  fontSize: TYPE.input, padding: "11px 13px", borderRadius: 9, outline: "none",
  boxSizing: "border-box",
};
export const mBtn = {
  width: "100%", background: "none", border: "1px solid #1e2230",
  color: MC.muted, fontFamily: "'Noto Sans Nabataean', sans-serif",
  fontSize: TYPE.body, minHeight: 44, padding: "10px 16px", borderRadius: 9, cursor: "pointer",
  textAlign: "center", boxSizing: "border-box",
};
export const iconBtn = {
  display: "flex", alignItems: "center", justifyContent: "center",
  background: "transparent", border: "1px solid transparent",
  borderRadius: 9, cursor: "pointer", flexShrink: 0,
};
