import { isPassword, sessionCookie, withAuth, withPassword } from "../server/auth.js";

const checkSession = withAuth((req, res) => res.json({ status: "ok" }));

// GET reports whether the caller is signed in; POST signs in.
export default withPassword((req, res) => {
  if (req.method === "GET") return checkSession(req, res);
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!isPassword(req.body?.password)) return res.status(401).json({ error: "Wrong password" });
  res.setHeader("Set-Cookie", sessionCookie());
  return res.json({ status: "ok" });
});
