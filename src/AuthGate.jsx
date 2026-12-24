import { useState, useEffect } from "react";

const FONT = "'Noto Sans Nabataean',sans-serif";
const field = { width:"100%", boxSizing:"border-box", fontFamily:FONT, fontSize:16, padding:"11px 13px", borderRadius:8, background:"#0b0d12", border:"1px solid #1e2230", color:"#c8cdd8" };

const stateFor = (status) => status === 401 ? "signedOut" : status === 503 ? "unconfigured" : "open";

// The API enforces access; this only decides what to show. Anything other than
// a clear refusal opens the app, so saved articles stay readable offline.
export default function AuthGate({ children }) {
  const [state, setState]       = useState("checking");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");

  useEffect(() => {
    fetch("/api/login").then(r => setState(stateFor(r.status)), () => setState("open"));
  }, []);

  const signIn = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const r = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (r.ok) setState("open");
      else setError(r.status === 401 ? "Wrong password." : "Sign-in failed. Try again.");
    } catch {
      setError("Could not reach the server.");
    }
  };

  if (state === "open") return children;
  if (state === "checking") return null;

  const message = state === "unconfigured"
    ? "Set APP_PASSWORD (at least 16 characters) in the server's environment variables, then redeploy."
    : error;

  return (
    <main style={{ minHeight:"100dvh", display:"flex", alignItems:"center", justifyContent:"center", padding:20, fontFamily:FONT, color:"#c8cdd8" }}>
      <form onSubmit={signIn} style={{ width:"100%", maxWidth:320, display:"flex", flexDirection:"column", gap:12 }}>
        <h1 style={{ fontSize:21, color:"#eef0f5", fontWeight:600, margin:0 }}>NewsDesk</h1>
        {state === "signedOut" && (
          <>
            <label htmlFor="nd-password" style={{ fontSize:13 }}>Password</label>
            <input id="nd-password" type="password" autoComplete="current-password" required
              value={password} onChange={e => setPassword(e.target.value)} style={field} />
            <button type="submit" style={{ ...field, cursor:"pointer", color:"#e8874b", borderColor:"rgba(232,135,75,0.4)" }}>Sign in</button>
          </>
        )}
        {message && <p role="alert" style={{ fontSize:13, color:"#e05252", margin:0, lineHeight:1.5 }}>{message}</p>}
      </form>
    </main>
  );
}
