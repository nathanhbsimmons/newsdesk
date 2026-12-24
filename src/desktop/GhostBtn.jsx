import { useState } from "react";
import { btnBase } from "./styles.js";

export default function GhostBtn({ onClick, label }) {
  const [hov, setHov] = useState(false);
  return (
    <button onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ ...btnBase, width:"100%", textAlign:"left", color: hov ? "#e8874b" : "#4a5268", borderColor: hov ? "#e8874b" : "#1e2230", transition:"all 0.15s" }}>
      {label}
    </button>
  );
}
