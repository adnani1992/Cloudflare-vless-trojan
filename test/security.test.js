import test from "node:test";
import assert from "node:assert/strict";
import { constantTimeSecretMatch, isValidUuid, parseProxyEndpoint } from "../src/security.js";

test("accepts canonical versioned UUID and rejects malformed values", () => {
  assert.equal(isValidUuid("86c50e3a-5b87-49dd-bd20-03c7f2735e40"), true);
  assert.equal(isValidUuid("86c50e3a-5b87-49dd-fd20-03c7f2735e40"), false);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid(""), false);
  assert.equal(isValidUuid(null), false);
});

test("parses DNS and IPv4 upstreams with safe default port", () => {
  assert.deepEqual(parseProxyEndpoint("proxy.example.net"), {
    host: "proxy.example.net", port: 443, isIpv6: false,
  });
  assert.deepEqual(parseProxyEndpoint("192.0.2.10:8443"), {
    host: "192.0.2.10", port: 8443, isIpv6: false,
  });
});

test("parses bracketed IPv6 and explicit port", () => {
  assert.deepEqual(parseProxyEndpoint("[2001:db8::1]:2053"), {
    host: "2001:db8::1", port: 2053, isIpv6: true,
  });
});

test("rejects malformed, ambiguous, and unsafe upstream values", () => {
  for (const value of [
    "", " proxy.example", "proxy.example/path", "user@proxy.example",
    "proxy.example:0", "proxy.example:65536", "proxy.example:abc",
    "256.1.1.1", "127.000.0.1", "https://proxy.example",
    "proxy.example?x=1", "[2001:db8::1", "bad_host.example",
  ]) assert.equal(parseProxyEndpoint(value), null, value);
  assert.equal(parseProxyEndpoint(null), null);
});

test("compares secrets and rejects different values or invalid inputs", async () => {
  assert.equal(await constantTimeSecretMatch("secret-value", "secret-value"), true);
  assert.equal(await constantTimeSecretMatch("secret-value", "other-value"), false);
  assert.equal(await constantTimeSecretMatch("", ""), false);
  assert.equal(await constantTimeSecretMatch(null, "secret-value"), false);
});
