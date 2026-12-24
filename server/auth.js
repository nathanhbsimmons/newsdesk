import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "nd_session";
const SESSION_SECONDS = 180 * 86_400;

const sign = (value) => createHmac("sha256", process.env.APP_PASSWORD).update(value).digest("hex");

// Hashing first gives timingSafeEqual the equal lengths it requires.
const safeEqual = (a, b) => {
  const digest = (v) => createHash("sha256").update(v).digest();
  return timingSafeEqual(digest(a), digest(b));
};

export const isPassword = (candidate) =>
  typeof candidate === "string" && safeEqual(candidate, process.env.APP_PASSWORD);

// The cookie is "<expiry>.<signature>", signed with the password itself, so
// there is no session store and changing the password signs every device out.
export function sessionCookie() {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${COOKIE}=${expires}.${sign(expires)}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

function hasSession(req) {
  const [expires = "", signature = ""] = (req.cookies?.[COOKIE] ?? "").split(".");
  return safeEqual(signature, sign(expires)) && Number(expires) > Date.now();
}

// Sign-in attempts are not rate limited, so the password itself has to be
// impractical to guess.
const MIN_PASSWORD_LENGTH = 16;

// Fails closed: a deployment without a usable APP_PASSWORD serves nothing.
export const withPassword = (handler) => (req, res) => {
  if ((process.env.APP_PASSWORD ?? "").length < MIN_PASSWORD_LENGTH) {
    return res.status(503).json({ status: "error", error: `APP_PASSWORD must be set, with at least ${MIN_PASSWORD_LENGTH} characters` });
  }
  return handler(req, res);
};

export const withAuth = (handler) => withPassword((req, res) => {
  if (!hasSession(req)) {
    return res.status(401).json({ status: "error", error: "Not signed in" });
  }
  return handler(req, res);
});
