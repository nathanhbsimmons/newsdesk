import { useState, useEffect } from "react";

export default function LoadingDots() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep(s => (s + 1) % 3), 400);
    return () => clearInterval(id);
  }, []);
  return (
    <span style={{ display: "inline-flex", gap: 1 }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{ opacity: i <= step ? 1 : 0.2 }}>·</span>
      ))}
    </span>
  );
}
