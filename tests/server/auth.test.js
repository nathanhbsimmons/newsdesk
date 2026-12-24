import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@vercel/blob", () => ({ get: vi.fn(), put: vi.fn() }));

import { get, put } from "@vercel/blob";
import login from "../../api/login.js";
import feed from "../../api/feed.js";
import digest from "../../api/digest.js";
import summarize from "../../api/summarize.js";
import prefs from "../../api/prefs.js";

const PASSWORD = "correct horse battery staple";

function makeRes() {
  const res = { headers: {} };
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  res.end = vi.fn(() => res);
  res.setHeader = vi.fn((k, v) => { res.headers[k] = v; });
  return res;
}

async function signIn(password = PASSWORD) {
  const res = makeRes();
  await login({ method: "POST", body: { password } }, res);
  return res;
}

// What the browser would send back: the name=value part of Set-Cookie.
function cookiesFrom(res) {
  const [name, value] = res.headers["Set-Cookie"].split(";")[0].split("=");
  return { [name]: value };
}

async function check(cookies) {
  const res = makeRes();
  await login({ method: "GET", cookies }, res);
  return res;
}

beforeEach(() => {
  process.env.APP_PASSWORD = PASSWORD;
  process.env.ANTHROPIC_API_KEY = "sk-test";
  process.env.BLOB_READ_WRITE_TOKEN = "blob-test";
  vi.stubGlobal("fetch", vi.fn());
  vi.clearAllMocks();
});

afterEach(() => {
  delete process.env.APP_PASSWORD;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("signing in", () => {
  it("rejects a wrong password without setting a cookie", async () => {
    const res = await signIn("nope");
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.headers["Set-Cookie"]).toBeUndefined();
  });

  it.each([[undefined], [""], [{ $ne: "" }]])("rejects password %j", async (password) => {
    const res = makeRes();
    await login({ method: "POST", body: { password } }, res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("issues a cookie that scripts and other sites cannot use", async () => {
    const res = await signIn();
    expect(res.headers["Set-Cookie"]).toMatch(/; HttpOnly/);
    expect(res.headers["Set-Cookie"]).toMatch(/; Secure/);
    expect(res.headers["Set-Cookie"]).toMatch(/; SameSite=Strict/);
    expect(res.headers["Set-Cookie"]).not.toContain(PASSWORD);
  });

  it("issues a cookie that is accepted afterwards", async () => {
    const res = await check(cookiesFrom(await signIn()));
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ status: "ok" });
  });

  it("refuses to run with a password short enough to guess", async () => {
    process.env.APP_PASSWORD = "short-password";
    const res = await signIn("short-password");
    expect(res.status).toHaveBeenCalledWith(503);
  });

  it("refuses sign-in with 503 when APP_PASSWORD is not configured", async () => {
    delete process.env.APP_PASSWORD;
    const res = await signIn("");
    expect(res.status).toHaveBeenCalledWith(503);
  });

  it("returns 405 for other methods", async () => {
    const res = makeRes();
    await login({ method: "DELETE" }, res);
    expect(res.status).toHaveBeenCalledWith(405);
  });
});

describe("session validity", () => {
  it("rejects a cookie whose expiry was extended by hand", async () => {
    const cookies = cookiesFrom(await signIn());
    const [name, value] = Object.entries(cookies)[0];
    const [exp, sig] = value.split(".");
    const res = await check({ [name]: `${Number(exp) + 1000}.${sig}` });
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects a cookie after it expires", async () => {
    const cookies = cookiesFrom(await signIn());
    vi.useFakeTimers({ now: Date.now() + 181 * 86_400_000 });
    expect((await check(cookies)).status).toHaveBeenCalledWith(401);
  });

  it("rejects old cookies once the password changes", async () => {
    const cookies = cookiesFrom(await signIn());
    process.env.APP_PASSWORD = "a brand new password";
    expect((await check(cookies)).status).toHaveBeenCalledWith(401);
  });

  it("rejects a malformed cookie", async () => {
    expect((await check({ nd_session: "garbage" })).status).toHaveBeenCalledWith(401);
  });
});

describe("protected endpoints", () => {
  const requests = [
    ["feed", feed, { method: "GET", query: { url: "https://example.com/rss" } }],
    ["digest", digest, { method: "POST", body: { articles: [{ title: "x" }] } }],
    ["summarize", summarize, { method: "POST", body: { title: "x", content: "y" } }],
    ["prefs read", prefs, { method: "GET" }],
    ["prefs write", prefs, { method: "POST", body: { sources: [] } }],
  ];

  it.each(requests)("%s returns 401 and does no work without a session", async (_n, handler, req) => {
    const res = makeRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(fetch).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });

  it.each(requests)("%s stays closed when APP_PASSWORD is not configured", async (_n, handler, req) => {
    delete process.env.APP_PASSWORD;
    const res = makeRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(503);
    expect(fetch).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });

  it("lets a signed-in request through", async () => {
    put.mockResolvedValueOnce({});
    const res = makeRes();
    const cookies = cookiesFrom(await signIn());
    await prefs({ method: "POST", body: { sources: [] }, cookies }, res);
    expect(res.json).toHaveBeenCalledWith({ status: "ok" });
  });
});
