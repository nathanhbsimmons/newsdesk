import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("node:dns/promises", () => {
  const lookup = vi.fn();
  return { lookup, default: { lookup } };
});

import { lookup } from "node:dns/promises";
import { safeFetch } from "../../server/safeFetch.js";

const PUBLIC = [{ address: "93.184.215.14", family: 4 }];
const redirect = (location) => new Response(null, { status: 302, headers: { location } });

beforeEach(() => {
  lookup.mockReset().mockResolvedValue(PUBLIC);
  vi.stubGlobal("fetch", vi.fn(async () => new Response("body")));
});
afterEach(() => vi.unstubAllGlobals());

describe("safeFetch", () => {
  it("returns the response for a public address", async () => {
    const r = await safeFetch("https://example.com/rss");
    expect(await r.text()).toBe("body");
  });

  it.each([
    "http://127.0.0.1/", "http://2130706433/", "http://10.0.0.5/", "http://172.16.0.1/",
    "http://192.168.1.1/", "http://169.254.169.254/latest/meta-data/", "http://100.64.0.1/",
    "http://0.0.0.0/", "http://[::1]/", "http://[::]/", "http://[fd00::1]/", "http://[fe80::1]/",
    "http://[::ffff:127.0.0.1]/", "http://[64:ff9b::7f00:1]/",
  ])("refuses the non-public address %s", async (url) => {
    await expect(safeFetch(url)).rejects.toThrow(/not allowed/i);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("allows public IP literals of both families", async () => {
    await safeFetch("http://93.184.215.14/");
    await safeFetch("http://[2606:4700::1111]/");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each(["file:///etc/passwd", "ftp://example.com/", "data:text/plain,hi", "not a url"])(
    "refuses %s", async (url) => {
      await expect(safeFetch(url)).rejects.toThrow(/not allowed/i);
      expect(fetch).not.toHaveBeenCalled();
    });

  it("refuses a hostname when any of its addresses is private", async () => {
    lookup.mockResolvedValue([...PUBLIC, { address: "10.0.0.5", family: 4 }]);
    await expect(safeFetch("https://sneaky.example/")).rejects.toThrow(/not allowed/i);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("follows relative redirects", async () => {
    fetch.mockResolvedValueOnce(redirect("/new"));
    const r = await safeFetch("https://example.com/old");
    expect(await r.text()).toBe("body");
    expect(fetch.mock.calls[1][0]).toBe("https://example.com/new");
  });

  it("refuses a redirect to a private address", async () => {
    fetch.mockResolvedValueOnce(redirect("http://169.254.169.254/"));
    await expect(safeFetch("https://example.com/")).rejects.toThrow(/not allowed/i);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("gives up on a redirect loop", async () => {
    fetch.mockImplementation(async () => redirect("https://example.com/"));
    await expect(safeFetch("https://example.com/")).rejects.toThrow(/redirects/i);
  });
});
