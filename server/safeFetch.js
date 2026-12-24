import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const MAX_REDIRECTS = 5;

const blockedV4 = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blockedV4.addSubnet(net, bits, "ipv4");

// Only 2000::/3 is public IPv6. Within it, 6to4 and Teredo can embed private IPv4.
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const tunnelV6 = new BlockList();
tunnelV6.addSubnet("2002::", 16, "ipv6");
tunnelV6.addSubnet("2001::", 32, "ipv6");

const isPublic = ({ address, family }) => family === 4
  ? !blockedV4.check(address, "ipv4")
  : publicV6.check(address, "ipv6") && !tunnelV6.check(address, "ipv6");

async function assertPublic(url) {
  const parsed = URL.canParse(url) ? new URL(url) : null;
  if (!parsed || !["http:", "https:"].includes(parsed.protocol)) throw new Error("URL not allowed");
  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  const family = isIP(host);
  const addresses = family ? [{ address: host, family }] : await lookup(host, { all: true });
  if (!addresses.every(isPublic)) throw new Error("URL not allowed");
}

// fetch() for URLs that come from users or feeds: public http(s) hosts only,
// rechecked at every redirect. DNS is resolved again by fetch itself, so a host
// that changes its answer in between (DNS rebinding) is not caught.
export async function safeFetch(url, options) {
  let target = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublic(target);
    const res = await fetch(target, { ...options, redirect: "manual" });
    const location = res.status >= 300 && res.status < 400 && res.headers.get("location");
    if (!location) return res;
    target = new URL(location, target).href;
  }
  throw new Error("Too many redirects");
}
